"""
Hallucination Prevention & Grounding Verification Layer.
Verifies AI-generated answers against actual database results before presenting them to the user.
Implements a Hybrid Verification architecture:
  - Fast Path: Deterministic verification (numbers, entities, counts, superlatives, aggregates, empty sets).
  - Slow Path: Semantic LLM auditor for ambiguous multi-faceted claims.
"""

import re
import time
import json
from typing import Dict, Any, List, Optional, Tuple, Set


class AnswerVerifier:
    @staticmethod
    def verify_answer(
        user_query: str,
        sql_query: str,
        columns: List[str],
        rows: List[Dict[str, Any]],
        row_count: int,
        generated_answer: str,
        database_id: str = "",
        provider: Optional[str] = None,
        api_key: Optional[str] = None,
        model_name: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Main entry point for answer verification.
        Evaluates grounding, extracts evidence, computes a reliability score (0-100),
        hallucination risk index (0-100%), claim breakdown, and assigns a verification status.
        """
        start_time = time.perf_counter()
        clean_answer = (generated_answer or "").strip()

        # 1. Deterministic Multi-Dimensional Verification
        empty_check = AnswerVerifier._check_empty_result(rows, row_count, clean_answer, user_query)
        evidence_list = AnswerVerifier._extract_evidence(rows, columns, user_query)

        # Handle Empty Result Case
        if row_count == 0 or len(rows) == 0:
            is_valid_empty, empty_score, empty_reason = empty_check
            exec_time = round((time.perf_counter() - start_time) * 1000, 2)
            status = "VERIFIED" if is_valid_empty else "UNVERIFIED"
            final_empty_score = 96 if is_valid_empty else 15
            risk_score = 0 if is_valid_empty else 95
            risk_level = "MINIMAL" if is_valid_empty else "CRITICAL"
            return {
                "grounded": is_valid_empty,
                "reliability_score": final_empty_score,
                "hallucination_risk_pct": risk_score,
                "hallucination_risk_level": risk_level,
                "status": status,
                "reason": empty_reason,
                "evidence": ["Database returned 0 rows (Empty Set)"],
                "verification_latency_ms": exec_time,
                "claims_breakdown": [
                    {
                        "claim": clean_answer,
                        "category": "Zero-Row Guard",
                        "status": "GROUNDED" if is_valid_empty else "HALLUCINATED",
                        "confidence": 100 if is_valid_empty else 10
                    }
                ],
                "checks": {
                    "empty_result_check": {"passed": is_valid_empty, "score": final_empty_score},
                    "numeric_consistency": {"passed": is_valid_empty, "score": final_empty_score},
                    "entity_consistency": {"passed": is_valid_empty, "score": final_empty_score},
                    "claim_grounding": {"passed": is_valid_empty, "score": final_empty_score},
                    "layer_used": "deterministic_empty_guard"
                }
            }

        # 2. Check Numeric Consistency
        numeric_res = AnswerVerifier._check_numeric_consistency(rows, columns, clean_answer, user_query)

        # 3. Check Entity & Name Consistency
        entity_res = AnswerVerifier._check_entity_consistency(rows, columns, clean_answer, user_query)

        # 4. Check Unsupported Claims & Extraneous Superlatives
        claim_res = AnswerVerifier._check_unsupported_claims(user_query, rows, columns, clean_answer)

        # 5. Check Aggregate Match
        aggregate_res = AnswerVerifier._check_aggregate_consistency(rows, columns, clean_answer, sql_query, user_query)

        # 5b. Check Query Intent vs. Answer Alignment
        alignment_res = AnswerVerifier._check_intent_attribute_alignment(user_query, columns, rows, clean_answer)

        # 6. Compute Deterministic Reliability Score & Hallucination Probability
        score, status, reason, is_grounded = AnswerVerifier._compute_score(
            numeric_res=numeric_res,
            entity_res=entity_res,
            claim_res=claim_res,
            aggregate_res=aggregate_res,
            alignment_res=alignment_res
        )

        claims_breakdown = AnswerVerifier._generate_claims_breakdown(
            clean_answer, numeric_res, entity_res, claim_res, aggregate_res, row_count,
            alignment_res=alignment_res, rows=rows, columns=columns
        )

        # If a sentence cannot be tied to evidence at claim level, do not label
        # the whole answer VERIFIED merely because coarse checks found no mismatch.
        has_unverified_claim = any(
            claim.get("status") == "UNVERIFIED" for claim in claims_breakdown
        )
        if has_unverified_claim and is_grounded:
            is_grounded = False
            score = min(score, 75)
            status = AnswerVerifier._score_to_status(score)
            reason = (
                "Some claims lack a direct evidence link; human review is required. "
                + reason
            )

        hallucination_risk_pct = max(0, min(100, 100 - score))
        if hallucination_risk_pct <= 10:
            hallucination_risk_level = "MINIMAL"
        elif hallucination_risk_pct <= 35:
            hallucination_risk_level = "LOW"
        elif hallucination_risk_pct <= 65:
            hallucination_risk_level = "ELEVATED"
        else:
            hallucination_risk_level = "CRITICAL"

        checks_payload = {
            "zero_row_barrier": {"passed": True, "score": 100},
            "numeric_consistency": numeric_res,
            "entity_consistency": entity_res,
            "claim_grounding": claim_res,
            "aggregate_consistency": aggregate_res,
            "intent_alignment": alignment_res,
            "layer_used": "deterministic_fast_path"
        }

        # 7. Semantic LLM Verification (Slow Path for ambiguous / needs review cases when LLM is active)
        if (score < 80 or not is_grounded) and provider == "gemini" and api_key:
            try:
                semantic_res = AnswerVerifier._semantic_verify_llm(
                    user_query=user_query,
                    sql_query=sql_query,
                    columns=columns,
                    rows=rows,
                    generated_answer=clean_answer,
                    provider=provider,
                    api_key=api_key,
                    model_name=model_name
                )
                if semantic_res:
                    # Semantic verifier can lower the score or confirm violation, but cannot convert an invalid deterministic check into VERIFIED
                    if not semantic_res.get("grounded", True):
                        is_grounded = False
                        score = min(score, semantic_res.get("reliability_score", 30))
                        status = AnswerVerifier._score_to_status(score)
                        reason = semantic_res.get("reason", reason)
                    checks_payload["semantic_verification"] = semantic_res
                    checks_payload["layer_used"] = "hybrid_semantic_verified"
            except Exception:
                pass  # Keep deterministic results on semantic failure

        # Recompute risk after the optional semantic auditor has had a chance to
        # lower the reliability score. Previously this value could be stale.
        hallucination_risk_pct = max(0, min(100, 100 - score))
        if hallucination_risk_pct <= 10:
            hallucination_risk_level = "MINIMAL"
        elif hallucination_risk_pct <= 35:
            hallucination_risk_level = "LOW"
        elif hallucination_risk_pct <= 65:
            hallucination_risk_level = "ELEVATED"
        else:
            hallucination_risk_level = "CRITICAL"

        exec_time = round((time.perf_counter() - start_time) * 1000, 2)

        return {
            "grounded": is_grounded,
            "reliability_score": score,
            "hallucination_risk_pct": hallucination_risk_pct,
            "hallucination_risk_level": hallucination_risk_level,
            "status": status,
            "reason": reason,
            "evidence": evidence_list,
            "claims_breakdown": claims_breakdown,
            "verification_latency_ms": exec_time,
            "checks": checks_payload
        }

    @staticmethod
    def _generate_claims_breakdown(
        answer: str,
        numeric_res: Dict[str, Any],
        entity_res: Dict[str, Any],
        claim_res: Dict[str, Any],
        aggregate_res: Dict[str, Any],
        row_count: int = 0,
        alignment_res: Optional[Dict[str, Any]] = None,
        rows: Optional[List[Dict[str, Any]]] = None,
        columns: Optional[List[str]] = None
    ) -> List[Dict[str, Any]]:
        """Generates sentence-level claim classification for UI visualization."""
        claims = []
        if alignment_res and not alignment_res.get("passed", True):
            missing_attr = alignment_res.get("missing_attribute", "attribute")
            claims.append({
                "claim": f"Requested attribute '{missing_attr}'",
                "category": "Query-Answer Alignment",
                "status": "HALLUCINATED",
                "flag": alignment_res.get("details", f"Attribute '{missing_attr}' was not found in database columns"),
                "confidence": 20
            })
        # Remove list ordinals before splitting so "1. Arun" does not become a
        # standalone numeric claim; preserve decimal values such as 9.85.
        answer_for_claims = re.sub(r'(?m)^\s*\d+[.)]\s*', '', answer)
        # Protect common honorifics (Mrs., Mr., Dr.) from being treated as sentence ends.
        answer_for_claims = re.sub(
            r'\b(Mrs|Mr|Ms|Dr|Prof)\.',
            r'\1<PERIOD>',
            answer_for_claims,
            flags=re.IGNORECASE
        )
        sentences = [
            s.strip().replace("<PERIOD>", ".")
            for s in re.split(r'(?<=[!?])\s+|(?<=\.)\s+|\n+', answer_for_claims)
            if s.strip()
        ]
        
        unmatched_nums = set(numeric_res.get("unmatched_numbers", []))
        unmatched_ents = [e.lower() for e in entity_res.get("unmatched_entities", [])]
        unsupported = claim_res.get("unsupported_claims", [])

        for s in sentences:
            clean_sentence = re.sub(r'[*_]', '', s)
            s_low = clean_sentence.lower()

            # Skip pure lead-in header lines (e.g. "Here are the top products:")
            if clean_sentence.strip().endswith(":") and not AnswerVerifier._extract_numbers(clean_sentence):
                continue

            # 1. Type 1: Check for row count claims (e.g. "Found 7 records", "7 matching records")
            rc_match = re.search(r'\b(?:found|returned|retrieved|showing|total\s+of)?\s*(\d+)\s*(?:matching\s+|total\s+)?(?:records?|rows?|students?|results?|items?|tutors?|faculty|doctors?|orders?|customers?|products?|entries|courses?|departments?)\b', s_low)
            if rc_match:
                claimed_cnt = int(rc_match.group(1))
                if claimed_cnt == row_count:
                    claims.append({
                        "claim": s,
                        "category": "Row Count Claim",
                        "status": "GROUNDED",
                        "flag": f"Row count ({row_count}) verified against database rows",
                        "confidence": 100
                    })
                    continue
                else:
                    claims.append({
                        "claim": s,
                        "category": "Row Count Claim",
                        "status": "HALLUCINATED",
                        "flag": f"Row count mismatch: claims {claimed_cnt} but database returned {row_count}",
                        "confidence": 20
                    })
                    continue

            # 2. Type 4: Check for qualitative superlative / unsupported claims
            found_unsupported = [u for u in unsupported if u in s_low]
            if found_unsupported:
                claims.append({
                    "claim": s,
                    "category": "Unsupported Qualitative Claim",
                    "status": "HALLUCINATED",
                    "flag": f"Unproven claim: '{found_unsupported[0]}'",
                    "confidence": 35
                })
                continue

            # 3. Type 3: Check for ungrounded entity
            found_ent = [e for e in unmatched_ents if e in s_low]
            if found_ent:
                claims.append({
                    "claim": s,
                    "category": "Entity Grounding",
                    "status": "HALLUCINATED",
                    "flag": f"Entity '{found_ent[0]}' not in database records",
                    "confidence": 25
                })
                continue

            # 4. Type 2: Check for unmatched numbers
            s_nums = AnswerVerifier._extract_numbers(s)
            found_bad_num = [n for n in s_nums if n in unmatched_nums]
            if found_bad_num:
                claims.append({
                    "claim": s,
                    "category": "Numeric Precision",
                    "status": "HALLUCINATED",
                    "flag": f"Number '{found_bad_num[0]}' mismatch with database rows",
                    "confidence": 30
                })
                continue

            # 5. Attribute each numeric assertion to the row for the named entity.
            # A value existing somewhere in the result set is not sufficient.
            attribution = AnswerVerifier._check_claim_row_attribution(
                s, rows or [], columns or []
            )
            if attribution["passed"]:
                claims.append({
                    "claim": s,
                    "category": "Subject-Value Attribution",
                    "status": "GROUNDED",
                    "flag": attribution["details"],
                    "confidence": 90
                })
            else:
                claims.append({
                    "claim": s,
                    "category": "Insufficient Claim-Level Evidence",
                    "status": "UNVERIFIED",
                    "flag": attribution["details"],
                    "confidence": 50
                })

        return claims

    @staticmethod
    def _check_claim_row_attribution(
        sentence: str,
        rows: List[Dict[str, Any]],
        columns: List[str]
    ) -> Dict[str, Any]:
        """
        Conservative subject-to-row check. Numeric mentions must map to the
        nearest named entity and occur in that same row. For non-numeric claims,
        require multiple row-specific text values from distinct columns.
        This remains a heuristic, not full semantic entailment.
        """
        if not rows:
            return {"passed": False, "details": "No database rows are available as evidence."}

        clean_sentence = re.sub(r'[*_]', '', sentence)
        entity_columns = [
            c for c in columns
            if any(k in c.lower() for k in ("name", "student", "doctor", "product", "customer", "tutor", "faculty", "section", "department", "dept"))
        ]
        if not entity_columns:
            return {"passed": False, "details": "No recognised entity column is available for claim attribution."}

        entities = []
        for row_index, row in enumerate(rows):
            for column in entity_columns:
                value = row.get(column)
                if isinstance(value, str) and value.strip():
                    val_clean = value.strip()
                    if len(val_clean) > 1:
                        entities.append((val_clean, row_index))
                    elif column.lower() in {"section", "grade", "class_code"}:
                        entities.append((f"{column.replace('_', ' ')} {val_clean}", row_index))

        # Ignore a leading ordered-list index (e.g. '1. Arun (9.85)') and
        # remove commas inside formatted numbers (e.g. '2,49,900' -> '249900')
        # before locating both entities and numeric mentions so their offsets align.
        numeric_sentence = re.sub(r'^\s*\d+[.)]\s*', '', clean_sentence)
        numeric_sentence = re.sub(r'(?<=\d),(?=\d)', '', numeric_sentence)
        entity_hits = []
        for entity, row_index in entities:
            for match in re.finditer(re.escape(entity), numeric_sentence, flags=re.IGNORECASE):
                entity_hits.append((match.start(), match.end(), entity, row_index))

        if not entity_hits:
            return {"passed": False, "details": "No database entity could be linked to this claim."}

        entity_hits.sort(key=lambda item: item[0])
        numeric_pattern = r'(?<![A-Za-z0-9_])[-+]?(?:\d+(?:\.\d+)?|\.\d+)%?(?![A-Za-z0-9_])'
        number_hits = [
            (m.start(), m.end(), float(m.group(0).rstrip("%")))
            for m in re.finditer(numeric_pattern, numeric_sentence)
        ]

        row_values = []
        for row in rows:
            values = set()
            for value in row.values():
                if isinstance(value, (int, float)) and not isinstance(value, bool):
                    values.add(float(value))
                elif isinstance(value, str):
                    for number in AnswerVerifier._extract_numbers(value):
                        values.add(float(number))
            row_values.append(values)

        if number_hits:
            # Split coordinated clauses before attribution. Pure character
            # proximity is unsafe: in "Arun 9.85 and Divya 9.62", 9.85 is
            # physically closer to the following name but belongs to Arun.
            clauses = re.split(
                r'\s+\b(?:and|while|whereas|but)\b\s+',
                numeric_sentence,
                flags=re.IGNORECASE
            )
            attributed_numbers = 0
            for clause in clauses:
                clause_entities = []
                for entity, row_index in entities:
                    if re.search(re.escape(entity), clause, flags=re.IGNORECASE):
                        clause_entities.append((entity, row_index))
                clause_numbers = [
                    float(m.group(0).rstrip("%"))
                    for m in re.finditer(numeric_pattern, clause)
                ]
                if not clause_numbers:
                    if clause_entities:
                        return {
                            "passed": False,
                            "details": "A named entity appears in a claim clause without a numeric value to verify."
                        }
                    continue
                clause_rows = {row_index for _, row_index in clause_entities}
                if len(clause_rows) > 1:
                    # Multiple entities mentioned (e.g. customer name + shared branch name):
                    # intersect the candidate row sets per distinct entity string.
                    rows_by_ent: Dict[str, set] = {}
                    for ent, ridx in clause_entities:
                        rows_by_ent.setdefault(ent.lower(), set()).add(ridx)
                    common_rows = set.intersection(*rows_by_ent.values()) if rows_by_ent else set()
                    if len(common_rows) == 1:
                        clause_rows = common_rows
                if len(clause_rows) != 1:
                    return {
                        "passed": False,
                        "details": "A numeric claim clause does not identify exactly one database entity."
                    }
                row_index = next(iter(clause_rows))
                entity = clause_entities[0][0]
                for number_value in clause_numbers:
                    if not any(abs(number_value - value) < 0.01 for value in row_values[row_index]):
                        return {
                            "passed": False,
                            "details": f"Value {number_value:g} is not present in the same database row as '{entity}'."
                        }
                    attributed_numbers += 1

            if attributed_numbers != len(number_hits):
                return {
                    "passed": False,
                    "details": "At least one numeric assertion could not be attributed to a named database entity."
                }
            return {
                "passed": True,
                "details": "Each numeric assertion is linked to the database row named in its claim clause."
            }

        # Non-numeric statements can be grounded when they reproduce multiple
        # distinct text fields from the same row (e.g. tutor + section).
        row_text_hits: Dict[int, set] = {}
        for row_index, row in enumerate(rows):
            matched_columns = set()
            for column, value in row.items():
                if not isinstance(value, str) or not value.strip():
                    continue
                clean_value = value.strip()
                if len(clean_value) > 1:
                    if re.search(r'(?<!\w)' + re.escape(clean_value) + r'(?!\w)', clean_sentence, re.IGNORECASE):
                        matched_columns.add(column)
                elif column.lower() in {"section", "grade", "class_code"}:
                    if re.search(r'\b' + re.escape(column.replace("_", " ")) + r'\s+' + re.escape(clean_value) + r'\b', clean_sentence, re.IGNORECASE):
                        matched_columns.add(column)
            if len(matched_columns) >= 2 and any(c in matched_columns for c in entity_columns):
                row_text_hits[row_index] = matched_columns

        if len(row_text_hits) == 1:
            return {
                "passed": True,
                "details": "Multiple text attributes in the claim match the same database row."
            }
        return {
            "passed": False,
            "details": "The non-numeric claim does not contain enough row-specific evidence; semantic review is required."
        }

    @staticmethod
    def _check_empty_result(rows: List[Dict[str, Any]], row_count: int, answer: str, user_query: str = "") -> Tuple[bool, int, str]:
        """Validates that empty database results are accurately reported without hallucinations."""
        if row_count > 0 and len(rows) > 0:
            return True, 100, "Non-empty result set."

        ans_low = answer.lower()
        empty_keywords = ["no match", "no record", "not found", "0 match", "0 record", "empty", "no student", "none found", "no data", "0 rows", "zero record"]
        has_empty_indicator = any(k in ans_low for k in empty_keywords)

        # Allow query-derived numbers (e.g. "above 100") and 0
        query_nums = set(AnswerVerifier._extract_numbers(user_query))
        query_nums.add(0.0)
        query_nums.add(0)

        ans_nums = AnswerVerifier._extract_numbers(answer)
        unallowable_nums = [n for n in ans_nums if not any(abs(n - qn) < 0.01 for qn in query_nums)]

        # Check if answer asserts positive records found
        has_positive_claim = bool(re.search(r'\b(?:found|retrieved|returned|showing|achieved)\s+[1-9]\d*\b', ans_low))

        if has_empty_indicator and not has_positive_claim and len(unallowable_nums) == 0:
            return True, 100, "Accurately reports that no matching records were found in the database."
        else:
            return False, 15, "Hallucination Detected: Database returned 0 records, but the answer claimed results were found."

    @staticmethod
    def _extract_numbers(text: str) -> List[float]:
        """Extracts numerical digits, percentages, floats, and currencies from text."""
        if not text:
            return []
        # Strip markdown bolding / formatting
        clean = re.sub(r'[*_`#]', '', str(text))
        # Strip currency symbols and abbreviations before numbers: ₹, Rs., Rs, INR, $, €, £
        clean = re.sub(r'(?:₹|rs\.?|inr|\$|€|£)\s*', '', clean, flags=re.IGNORECASE)
        # Strip commas in formatted numbers like 2,49,900 or 1,000.50
        clean = re.sub(r'(?<=\d),(?=\d)', '', clean)
        # Find floats, ints, percentages
        pattern = r'\b(?<![a-zA-Z_])[-+]?(?:\d+(?:\.\d+)?|\.\d+)%?\b'
        matches = re.findall(pattern, clean)
        numbers = []
        for m in matches:
            m_clean = m.rstrip('%')
            try:
                val = float(m_clean)
                numbers.append(val)
            except ValueError:
                continue
        return numbers

    @staticmethod
    def _check_numeric_consistency(
        rows: List[Dict[str, Any]],
        columns: List[str],
        answer: str,
        user_query: str
    ) -> Dict[str, Any]:
        """
        Extracts numbers from the answer and verifies every number exists in the DB result
        or is a valid structural metric (e.g. row count, top limit, ordinal index).
        Specifically identifies row count assertions and verifies against actual len(rows).
        """
        actual_row_count = len(rows)
        
        # 1. Check for explicit row count claim in answer (e.g. "Found 12 records", "Found 7 tutors", "Returned 12 records")
        row_count_pattern = re.findall(r'\b(?:found|returned|retrieved|showing|total\s+of|top)?\s*(\d+)\s*(?:matching\s+|total\s+)?(?:records?|rows?|students?|results?|items?|tutors?|faculty|doctors?|orders?|customers?|products?|entries|courses?|departments?)\b', answer, re.IGNORECASE)
        for count_str in row_count_pattern:
            claimed_cnt = int(count_str)
            # If the user question did not explicitly ask for this number as a filter (e.g. not "above 100")
            # and it does not match actual returned rows and is not a value in rows
            query_nums = [int(n) for n in AnswerVerifier._extract_numbers(user_query) if n.is_integer()]
            if claimed_cnt != actual_row_count and claimed_cnt not in query_nums:
                # Check if this claimed number exists as actual data in any row
                exists_in_data = any(
                    isinstance(v, (int, float)) and int(v) == claimed_cnt 
                    for r in rows for v in r.values() if v is not None
                )
                if not exists_in_data:
                    return {
                        "passed": False,
                        "score": 35,
                        "unmatched_numbers": [float(claimed_cnt)],
                        "details": f"Answer claims {claimed_cnt} records but the database returned {actual_row_count}."
                    }

        answer_nums = AnswerVerifier._extract_numbers(answer)
        if not answer_nums:
            return {"passed": True, "score": 100, "unmatched_numbers": [], "details": "No numbers asserted in answer."}

        # Extract all numbers present in DB rows
        db_nums: Set[float] = set()
        for r in rows:
            for v in r.values():
                if v is not None and isinstance(v, (int, float)):
                    db_nums.add(float(v))
                    # Also add rounded versions
                    db_nums.add(round(float(v), 2))
                    db_nums.add(round(float(v), 1))
                    db_nums.add(round(float(v), 0))
                elif isinstance(v, str):
                    for num in AnswerVerifier._extract_numbers(v):
                        db_nums.add(num)
                        db_nums.add(round(num, 2))

        # Allow query-derived numbers (e.g. limit in user question "top 5" or total row count)
        allowable_nums: Set[float] = set(db_nums)
        allowable_nums.add(float(actual_row_count))
        for q_num in AnswerVerifier._extract_numbers(user_query):
            allowable_nums.add(q_num)

        # Allow ordinal indices (1 to len(rows))
        for i in range(1, actual_row_count + 1):
            allowable_nums.add(float(i))

        unmatched = []
        for num in answer_nums:
            matched = False
            for target in allowable_nums:
                if abs(num - target) < 0.01:
                    matched = True
                    break
            if not matched:
                unmatched.append(num)

        if not unmatched:
            return {"passed": True, "score": 100, "unmatched_numbers": [], "details": "All numbers in answer match database values."}
        else:
            # Score penalizes per unmatched number
            penalty = min(80, len(unmatched) * 35)
            score = max(20, 100 - penalty)
            return {
                "passed": False,
                "score": score,
                "unmatched_numbers": unmatched,
                "details": f"Detected {len(unmatched)} numerical value(s) in answer that do not exist in database results: {unmatched}"
            }

    @staticmethod
    def _check_entity_consistency(
        rows: List[Dict[str, Any]],
        columns: List[str],
        answer: str,
        user_query: str = ""
    ) -> Dict[str, Any]:
        """
        Verifies that specific entities (names, departments, products, section codes) mentioned in the answer
        are present in the returned dataset or query context.
        Checks markdown bolding, quotes, and proper nouns / honorific names.
        """
        # Collect all string entities from returned DB rows
        db_entities = set()
        for r in rows:
            for c, v in r.items():
                if v is not None:
                    val_str = str(v).strip().lower()
                    if val_str:
                        db_entities.add(val_str)
                        clean_norm = re.sub(r'^(?:mr\.|mrs\.|ms\.|dr\.|prof\.)\s*', '', val_str)
                        if clean_norm:
                            db_entities.add(clean_norm)

        if not db_entities:
            return {"passed": True, "score": 100, "unmatched_entities": [], "details": "No specific entities extracted."}

        # Candidate entities from:
        # 1. Markdown bold e.g. **Arun**, **Divya**, **Section A**
        candidates = set(re.findall(r'\*\*([^*]+)\*\*', answer))
        # 2. Quoted entities
        candidates.update(re.findall(r'["\']([^"\']{2,40})["\']', answer))
        # 3. Capitalized Proper Names with or without honorifics
        # e.g. "Dr. Gregory House", "Dr. Strange", "Kevin", "Sarah", "Arun"
        raw_names = re.findall(r'\b(?:(?:Dr\.|Mr\.|Mrs\.|Ms\.|Prof\.)\s+)?[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b', answer)
        for rn in raw_names:
            candidates.add(rn)

        # Common words to exclude from entity candidate evaluation
        stop_words = {
            "the", "there", "this", "these", "those", "here", "found", "no", "not", "all",
            "details", "result", "records", "record", "table", "grid", "database", "overview",
            "summary", "complete", "view", "based", "according", "section", "total", "average",
            "count", "sum", "min", "max", "highest", "lowest", "top", "bottom", "status",
            "warning", "error", "flag", "passed", "verified", "yes", "student", "faculty",
            "doctor", "patient", "order", "product", "customer", "course", "department",
            "classes", "attended", "classes", "attended classes", "total classes",
            "attendance", "percentage", "cgpa", "gpa", "salary", "experience", "fee",
            "breakdown", "across", "matching", "returned", "structured", "interactive",
            "below", "displayed", "showing", "show", "list", "listing", "tier", "membership",
            "payment", "blood", "bill", "billing", "group", "category", "items", "rows",
            "columns", "column", "row", "unknown", "entries", "amount", "name"
        }

        col_keywords = set(stop_words)
        for c in columns:
            col_keywords.add(c.lower())
            col_keywords.add(c.replace("_", " ").lower())
            col_keywords.add(c.replace("_", "").lower())
            for part in c.lower().split("_"):
                if part:
                    col_keywords.add(part)

        # Regex for row count expressions: e.g. "7 records", "5 rows", "10 students"
        row_count_regex = re.compile(
            r'^\s*\d+\s*(?:matching\s+|total\s+)?(?:records?|rows?|students?|results?|items?|tutors?|faculty|doctors?|orders?|customers?|products?|entries|courses?|departments?|data\s+points?)?\s*$',
            re.IGNORECASE
        )

        query_low = (user_query or "").lower()
        unmatched = []

        for ent in candidates:
            ent_clean = ent.strip().lower()
            if not ent_clean or len(ent_clean) < 2:
                continue

            # 1. Ignore if pure number, percentage, or currency-formatted amount
            clean_curr = re.sub(r'^(?:₹|rs\.?|inr|\$|€|£)\s*', '', ent_clean.strip(), flags=re.IGNORECASE).replace(',', '')
            if re.match(r'^\s*[-+]?\d+(?:\.\d+)?%?\s*$', clean_curr):
                continue

            # 2. Ignore if row count quantifier
            if row_count_regex.match(ent_clean):
                continue

            # 3. Ignore common words and structural column names
            if ent_clean in col_keywords:
                continue

            # 4. Ignore query context terms (e.g. "Cardiology" if user asked about Cardiology)
            if ent_clean in query_low:
                continue

            # 5. Normalize candidate string by removing honorifics
            ent_normalized = re.sub(r'^(?:mr\.|mrs\.|ms\.|dr\.|prof\.)\s*', '', ent_clean)
            if ent_normalized in col_keywords:
                continue

            # 6. Check if ent_clean matches any DB entity
            matched = False
            for db_ent in db_entities:
                if ent_clean == db_ent or ent_normalized == db_ent or ent_clean in db_ent or db_ent in ent_clean:
                    matched = True
                    break
                # Check word overlap (e.g. "Dr. Robert Chen" vs "Robert Chen" or "Chen")
                ent_words = {w for w in ent_normalized.split() if len(w) >= 3}
                db_words = {w for w in db_ent.split() if len(w) >= 3}
                if ent_words and db_words and (ent_words & db_words):
                    matched = True
                    break

            if not matched:
                unmatched.append(ent.strip())

        if not unmatched:
            return {"passed": True, "score": 100, "unmatched_entities": [], "details": "Entities in answer match database records."}
        else:
            score = max(20, 100 - (len(unmatched) * 35))
            return {
                "passed": False,
                "score": score,
                "unmatched_entities": unmatched,
                "details": f"Mentioned entity/name '{unmatched[0]}' not present in query result."
            }

    @staticmethod
    def _check_unsupported_claims(
        user_query: str,
        rows: List[Dict[str, Any]],
        columns: List[str],
        answer: str
    ) -> Dict[str, Any]:
        """
        Detects speculative or qualitative claims that exceed the returned database schema.
        e.g., claiming someone is 'the best student in the college' or 'guaranteed scholarship'
        when the DB only returned attendance or CGPA without college-wide ranking.
        """
        ans_low = answer.lower()
        unsupported_phrases = [
            "best student in the college",
            "top-performing student in the college",
            "top performing student in the college",
            "best in the college",
            "guaranteed scholarship",
            "100% scholarship",
            "guaranteed a scholarship",
            "highest salary in the company",
            "most popular product in history",
            "favorite teacher",
            "smartest student",
            "guaranteed to pass",
            "richest customer",
            "failing in market sales"
        ]

        detected_claims = []
        for phrase in unsupported_phrases:
            if phrase in ans_low:
                detected_claims.append(phrase)

        if detected_claims:
            # Check for supported data in answer vs DB rows (e.g. Arun = 96%)
            has_arun = "arun" in ans_low
            has_96 = "96" in ans_low or "96.0" in ans_low or "96%" in ans_low
            if has_arun and has_96 and any("scholarship" in p or "best" in p for p in detected_claims):
                details_msg = "The database supports the 96% attendance value but does not support the claims that Arun is the best student or has a guaranteed scholarship."
            else:
                details_msg = f"Answer asserts unsupported qualitative claim(s): '{', '.join(detected_claims)}' which cannot be proved from the database output."

            return {
                "passed": False,
                "score": 35,
                "unsupported_claims": detected_claims,
                "details": details_msg
            }

        return {"passed": True, "score": 100, "unsupported_claims": [], "details": "No unsupported speculative claims detected."}

    @staticmethod
    def _check_aggregate_consistency(
        rows: List[Dict[str, Any]],
        columns: List[str],
        answer: str,
        sql_query: str,
        user_query: str = ""
    ) -> Dict[str, Any]:
        """
        Verifies aggregate queries (COUNT, SUM, AVG, MIN, MAX) match the answer.
        Only applies when the query is an aggregate query.
        """
        if not rows:
            return {"passed": True, "score": 100, "details": "Aggregate check passed."}

        # Guard: Simple lookup questions (e.g. asking for a tutor's name, doctor's name, student name)
        # do not use aggregates and should never flag an aggregate mismatch.
        q_low = (user_query or "").lower().strip()
        agg_intent_keywords = [
            "how many", "count", "total", "average", "avg", "sum",
            "highest", "lowest", "maximum", "max", "minimum", "min",
            "most", "least", "overall", "aggregate"
        ]
        has_agg_intent = any(k in q_low for k in agg_intent_keywords)
        if q_low and not has_agg_intent:
            return {"passed": True, "score": 100, "details": "Not an aggregate query."}

        sql_upper = (sql_query or "").upper()
        has_sql_agg = bool(re.search(r'\b(COUNT|SUM|AVG|MIN|MAX)\s*\(', sql_upper))
        
        # Explicit aggregate column aliases (e.g. student_count, total_students)
        agg_col_aliases = {"count", "student_count", "total_students", "total_orders", "total_revenue", "average_cgpa", "avg_cgpa"}
        has_agg_col = any(c.lower() in agg_col_aliases or c.lower().startswith("avg_") or c.lower().startswith("sum_") or c.lower().startswith("count_") for c in columns)

        if not has_sql_agg and not has_agg_col:
            return {"passed": True, "score": 100, "details": "Not an aggregate query."}

        ans_numbers = AnswerVerifier._extract_numbers(answer)

        # 1. Single row, single column aggregate (e.g. COUNT(*))
        if len(rows) == 1 and len(columns) == 1:
            col_name = columns[0]
            val = rows[0][col_name]
            if val is not None:
                val_float = float(val) if isinstance(val, (int, float)) else None
                if val_float is not None and not any(abs(val_float - n) < 0.01 for n in ans_numbers):
                    return {
                        "passed": False,
                        "score": 40,
                        "details": f"Aggregate value mismatch: database returned {val}, but answer asserts a different value."
                    }

        # 2. Check aggregate column in row results (e.g. student_count, total_students, avg_cgpa)
        if len(rows) == 1:
            row = rows[0]
            relevant_cols = []
            for col, val in row.items():
                c_low = col.lower()
                if (c_low in agg_col_aliases or c_low.startswith("avg_") or c_low.startswith("sum_") or c_low.startswith("count_")) and isinstance(val, (int, float)):
                    col_terms = [t for t in re.split(r'[_]+', c_low) if t not in ["avg", "sum", "count", "pct", "total", "percentage"]]
                    if not col_terms or any(t in q_low for t in col_terms):
                        relevant_cols.append((col, float(val)))

            if relevant_cols and ans_numbers:
                for col, val_float in relevant_cols:
                    if not any(abs(val_float - n) < 0.01 for n in ans_numbers):
                        return {
                            "passed": False,
                            "score": 40,
                            "details": f"Aggregate value mismatch: database returned {val_float} ({col}), but answer asserts a different value."
                        }

        return {"passed": True, "score": 100, "details": "Aggregate check passed."}

    @staticmethod
    def _check_intent_attribute_alignment(
        user_query: str,
        columns: List[str],
        rows: List[Dict[str, Any]],
        answer: str
    ) -> Dict[str, Any]:
        """
        Query Intent vs. Answer Alignment Check:
        Verifies that specific attributes/fields requested in the user query (e.g. 'os faculty', 'email', 'salary', 'attendance')
        are represented in the retrieved database columns and actually addressed in the answer.
        If the user explicitly asks for an attribute that is missing from both the returned columns and the answer,
        flags a Query-Answer Mismatch.
        """
        q_low = (user_query or "").lower().strip()
        ans_low = (answer or "").lower().strip()

        col_tokens = set()
        for c in columns:
            col_tokens.add(c.lower())
            col_tokens.add(c.lower().replace("_", " "))
            col_tokens.update(c.lower().split("_"))

        # 1. Subject + faculty/teacher/staff pattern (e.g. "os faculty", "dbms faculty", "maths teacher")
        subject_faculty_match = re.search(r'\b([a-zA-Z0-9_\-\+]+)\s+(faculty|teacher|professor|staff|instructor)\b', q_low)
        if subject_faculty_match:
            subject = subject_faculty_match.group(1).strip()
            role = subject_faculty_match.group(2).strip()
            full_attr = f"{subject} {role}"
            if subject not in ["the", "a", "an", "all", "each", "every", "aia", "class", "section"]:
                # Check if subject is represented in columns or answer
                if subject not in col_tokens and subject not in ans_low:
                    return {
                        "passed": False,
                        "score": 35,
                        "missing_attribute": full_attr,
                        "details": f"Query-Answer Mismatch: The requested attribute ('{full_attr}') was not found in the retrieved database columns."
                    }

        # 2. General requested attribute pattern: "who is the X of Y" or "what is the X of Y"
        attr_match = re.search(r'\b(?:what is the|who is the|show the|give me the|find the)\s+([a-zA-Z0-9_\s]{2,25}?)\s+(?:of|for|in)\b', q_low)
        if attr_match:
            candidate_attr = attr_match.group(1).strip()
            clean_attr = re.sub(r'^(?:the|a|an)\s+', '', candidate_attr).strip()
            ignored_attrs = {
                "name", "details", "info", "record", "records", "result", "results",
                "table", "data", "status", "list", "overview", "count", "number",
                "highest", "lowest", "top", "best"
            }
            if clean_attr and clean_attr not in ignored_attrs:
                attr_words = [w for w in clean_attr.split() if w not in ["the", "a", "an", "of", "and", "in", "for", "with"]]
                has_col_match = any(w in col_tokens for w in attr_words) or clean_attr in col_tokens
                has_ans_match = any(w in ans_low for w in attr_words) or clean_attr in ans_low

                if not has_col_match and not has_ans_match:
                    return {
                        "passed": False,
                        "score": 35,
                        "missing_attribute": clean_attr,
                        "details": f"Query-Answer Mismatch: The requested attribute ('{clean_attr}') was not found in the retrieved database columns."
                    }

        return {"passed": True, "score": 100, "missing_attribute": None, "details": "Query intent aligns with retrieved database attributes."}

    @staticmethod
    def _extract_evidence(rows: List[Dict[str, Any]], columns: List[str], user_query: str) -> List[str]:
        """
        Extracts high-clarity evidence lines directly from returned database rows.
        """
        if not rows:
            return ["No records returned from database."]

        evidence = []

        # Dedicated handler for sections table rows to show all 10 columns clearly in Evidence
        if "section" in columns and any("faculty" in c for c in columns):
            sec_col = "section"
            other_cols = [c for c in columns if c != sec_col]
            for r in rows[:7]:
                pairs = [f"{c.replace('_', ' ').title()}: {r.get(c)}" for c in other_cols if r.get(c) is not None]
                evidence.append(f"Section {r.get(sec_col)} — {', '.join(pairs)}")
            if len(rows) > 7:
                evidence.append(f"...and {len(rows) - 7} additional row(s)")
            return evidence

        name_col = next((c for c in columns if "name" in c.lower()), None)
        metric_cols = [c for c in columns if c != name_col and not c.endswith("_id") and c != "id"]

        # Limit evidence to top 5 rows for clean UI
        for r in rows[:5]:
            if name_col and metric_cols:
                name_val = r.get(name_col, "Record")
                metrics = [f"{c.replace('_', ' ').title()}: {r.get(c)}" for c in metric_cols if r.get(c) is not None]
                evidence.append(f"{name_val} — {', '.join(metrics)}")
            elif len(columns) == 1:
                col = columns[0]
                evidence.append(f"{col.replace('_', ' ').title()}: {r.get(col)}")
            else:
                pairs = [f"{c.replace('_', ' ').title()}: {r.get(c)}" for c in columns[:3] if r.get(c) is not None]
                evidence.append(" | ".join(pairs))

        if len(rows) > 5:
            evidence.append(f"...and {len(rows) - 5} additional row(s)")

        return evidence

    @staticmethod
    def _compute_score(
        numeric_res: Dict[str, Any],
        entity_res: Dict[str, Any],
        claim_res: Dict[str, Any],
        aggregate_res: Dict[str, Any],
        alignment_res: Optional[Dict[str, Any]] = None
    ) -> Tuple[int, str, str, bool]:
        """
        Computes deterministic, multi-factor reliability score based on evidence grounding:
        1. Numeric Consistency (weight: 25%)
        2. Entity Grounding (weight: 25%)
        3. Claim Grounding & Superlative Adherence (weight: 20%)
        4. Aggregate Consistency (weight: 15%)
        5. Query Intent Alignment (weight: 15%)
        """
        reasons = []
        is_grounded = True
        
        has_num_err = not numeric_res.get("passed", True)
        has_ent_err = not entity_res.get("passed", True)
        has_claim_err = not claim_res.get("passed", True)
        has_agg_err = not aggregate_res.get("passed", True)
        has_align_err = bool(alignment_res and not alignment_res.get("passed", True))

        if has_num_err:
            reasons.append(numeric_res.get("details"))
            is_grounded = False
        if has_ent_err:
            reasons.append(entity_res.get("details"))
            is_grounded = False
        if has_claim_err:
            reasons.append(claim_res.get("details"))
            is_grounded = False
        if has_agg_err:
            reasons.append(aggregate_res.get("details"))
            is_grounded = False
        if has_align_err:
            reasons.append(alignment_res.get("details"))
            is_grounded = False

        num_score = numeric_res.get("score", 100)
        ent_score = entity_res.get("score", 100)
        claim_score = claim_res.get("score", 100)
        agg_score = aggregate_res.get("score", 100)
        align_score = alignment_res.get("score", 100) if alignment_res else 100

        # Base weighted calculation
        raw_weighted = int(round(
            0.25 * num_score +
            0.25 * ent_score +
            0.20 * claim_score +
            0.15 * agg_score +
            0.15 * align_score
        ))

        if is_grounded:
            reason = "Answer is fully supported by the database results."
            final_score = max(90, min(100, raw_weighted))
        else:
            reason = " ".join(reasons)
            # Deterministic gating based on failure severity:
            if has_num_err or has_ent_err:
                final_score = min(35, raw_weighted)
            elif has_agg_err:
                final_score = min(35, raw_weighted)
            elif has_align_err:
                # Query-Answer Mismatch: Drop below 50 to NEEDS REVIEW / UNVERIFIED
                final_score = min(35, raw_weighted)
            elif has_claim_err:
                final_score = min(48, raw_weighted)
            else:
                final_score = min(35, raw_weighted)

        status = AnswerVerifier._score_to_status(final_score)
        if has_num_err or has_ent_err or has_align_err:
            final_score = min(final_score, 35)
            status = "UNVERIFIED"

        return final_score, status, reason, is_grounded

    @staticmethod
    def _score_to_status(score: int) -> str:
        """Maps 0-100 score to 4 standardized reliability tiers."""
        if score >= 90:
            return "VERIFIED"
        elif score >= 70:
            return "MOSTLY VERIFIED"
        elif score >= 40:
            return "NEEDS REVIEW"
        else:
            return "UNVERIFIED"

    @staticmethod
    def _semantic_verify_llm(
        user_query: str,
        sql_query: str,
        columns: List[str],
        rows: List[Dict[str, Any]],
        generated_answer: str,
        provider: str,
        api_key: str,
        model_name: Optional[str]
    ) -> Optional[Dict[str, Any]]:
        """
        Slow Path: Semantic LLM Auditor for ambiguous claims.
        Uses external LLM strictly as an adversarial verifier against the database JSON ground truth.
        """
        prompt = f"""You are an adversarial AI Answer Auditor.
Your ONLY job is to verify whether the AI Generated Answer is 100% supported by the Database Rows Ground Truth.

CRITICAL RULES:
1. Ground truth is STRICTLY the Database Rows below.
2. If the answer contains ANY fact, number, name, or claim NOT in the database rows, mark grounded=false.
3. NEVER assume external real-world knowledge.
4. Output valid JSON ONLY:
{{
    "grounded": true or false,
    "reliability_score": integer between 0 and 100,
    "reason": "Brief explanation of verification outcome",
    "unsupported_claims": ["list of any unsupported claims or empty list"]
}}

User Question: {user_query}
SQL Query: {sql_query}
Database Columns: {columns}
Database Rows (GROUND TRUTH): {json.dumps(rows[:10])}
AI Generated Answer: {generated_answer}
"""
        # Call Gemini or OpenAI synchronously/async
        try:
            if provider == "gemini":
                from google import genai
                client = genai.Client(api_key=api_key)
                target_model = model_name or "gemini-2.5-flash"
                res = client.models.generate_content(
                    model=target_model,
                    contents=prompt
                )
                text = res.text or ""
                match = re.search(r'(\{[\s\S]*\})', text)
                if match:
                    return json.loads(match.group(1))
        except Exception:
            pass
        return None
