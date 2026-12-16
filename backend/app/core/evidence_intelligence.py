"""
Evidence Intelligence Engine.

Builds traceable, row-level evidence links for factual claims in an answer.
This first version is deterministic and intentionally conservative: it does not
claim semantic entailment when a claim cannot be tied to returned SQL evidence.
"""
import re
from typing import Any, Dict, List, Optional, Tuple

_SENTENCE_SPLIT = re.compile(r"(?<=[.!?])\s+(?=[A-Z0-9*])|\n+")
_NUMBER = re.compile(r"(?<![\w.])[-+]?\d+(?:,\d{3})*(?:\.\d+)?%?(?![\w.])")
_NAME_KEYS = ("name", "student", "customer", "product", "doctor", "patient", "tutor", "faculty")
_ID_KEYS = ("id", "_id")


def _normalise(value: Any) -> str:
    return re.sub(r"\s+", " ", str(value)).strip().casefold()


def _numeric(value: Any) -> Optional[float]:
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return float(value)
    return None


def _numbers(text: str) -> List[float]:
    found = []
    for token in _NUMBER.findall(text):
        cleaned = token.replace(",", "").rstrip("%")
        try:
            found.append(float(cleaned))
        except ValueError:
            continue
    return found


def _claim_sentences(answer: str) -> List[str]:
    parts = []
    for part in _SENTENCE_SPLIT.split(answer or ""):
        cleaned = re.sub(r"^\s*(?:[-*•]+|\d+[.)])\s*", "", part).strip()
        cleaned = re.sub(r"\*{1,2}", "", cleaned)
        if cleaned:
            parts.append(cleaned)
    return parts


def _entity_columns(columns: List[str]) -> List[str]:
    candidates = []
    for col in columns:
        low = col.casefold()
        # Do not use substring matching for "id": it also appears inside
        # "name", which caused ordinary name columns to be discarded.
        if (
            any(key in low for key in _NAME_KEYS)
            and low != "id"
            and not low.endswith("_id")
        ):
            candidates.append(col)
    return candidates


def _find_entity_rows(claim: str, rows: List[Dict[str, Any]], entity_cols: List[str]) -> List[Tuple[int, str, str]]:
    matches = []
    claim_low = claim.casefold()
    for index, row in enumerate(rows):
        for col in entity_cols:
            value = row.get(col)
            if value is None:
                continue
            label = str(value).strip()
            if len(label) < 2:
                continue
            if re.search(r"(?<!\w)" + re.escape(label) + r"(?!\w)", claim, re.IGNORECASE):
                matches.append((index, col, label))
    return matches


def analyze_evidence(
    answer: str,
    rows: List[Dict[str, Any]],
    columns: List[str],
    database_id: str = "",
    sql_query: str = "",
) -> Dict[str, Any]:
    """
    Return claim-level evidence references. Row indices refer to the exact
    ordered result set returned by the query (zero-based).
    """
    claims = _claim_sentences(answer)
    entities = _entity_columns(columns)
    results: List[Dict[str, Any]] = []

    for claim_index, claim in enumerate(claims):
        claimed_numbers = _numbers(claim)
        entity_matches = _find_entity_rows(claim, rows, entities)
        candidate_rows = sorted({match[0] for match in entity_matches})
        evidence_refs = []
        matched_columns = set()

        if candidate_rows and claimed_numbers:
            for row_index in candidate_rows:
                row = rows[row_index]
                row_numeric = {
                    col: _numeric(value)
                    for col, value in row.items()
                    if _numeric(value) is not None
                }
                matching_values = []
                for number in claimed_numbers:
                    for col, value in row_numeric.items():
                        if abs(value - number) < 0.000001:
                            matching_values.append({"column": col, "value": row[col]})
                            matched_columns.add(col)
                if matching_values:
                    evidence_refs.append({
                        "row_index": row_index,
                        "entity_matches": [
                            {"column": col, "value": value}
                            for idx, col, value in entity_matches if idx == row_index
                        ],
                        "matched_values": matching_values,
                        "record": row,
                    })

            if evidence_refs:
                status = "SUPPORTED"
                explanation = "The named entity and asserted numeric value occur together in the same returned database row."
            else:
                other_rows = []
                for number in claimed_numbers:
                    for row_index, row in enumerate(rows):
                        if row_index in candidate_rows:
                            continue
                        for col, value in row.items():
                            numeric_value = _numeric(value)
                            if numeric_value is not None and abs(numeric_value - number) < 0.000001:
                                other_rows.append({"row_index": row_index, "column": col, "value": value})
                if other_rows:
                    status = "CONTRADICTED"
                    evidence_refs = [{
                        "row_index": idx,
                        "record": rows[idx],
                        "note": "The claimed value was found in a different record, not the named entity's record.",
                    } for idx in candidate_rows]
                    explanation = "The named entity is present, but the asserted numeric value is not in that entity's row; a matching value appears in another record."
                else:
                    status = "INSUFFICIENT_EVIDENCE"
                    evidence_refs = [{
                        "row_index": idx,
                        "record": rows[idx],
                    } for idx in candidate_rows]
                    explanation = "The named entity is present, but the asserted numeric value is not available in its returned row."
        elif not rows:
            status = "INSUFFICIENT_EVIDENCE"
            explanation = "The query returned no records, so this result set cannot establish or refute the claim."
        elif claimed_numbers:
            # Numeric claims without a resolved entity can be located, but are
            # not treated as fully supported unless the value is unique.
            for number in claimed_numbers:
                for row_index, row in enumerate(rows):
                    for col, value in row.items():
                        numeric_value = _numeric(value)
                        if numeric_value is not None and abs(numeric_value - number) < 0.000001:
                            evidence_refs.append({
                                "row_index": row_index,
                                "matched_values": [{"column": col, "value": value}],
                                "record": row,
                            })
                            matched_columns.add(col)
            if evidence_refs and len({ref["row_index"] for ref in evidence_refs}) == 1:
                status = "SUPPORTED"
                explanation = "The numeric value is present in one returned record; no entity-to-record attribution was required."
            elif evidence_refs:
                status = "INSUFFICIENT_EVIDENCE"
                explanation = "The numeric value appears in multiple records or contexts, so its intended attribution is ambiguous."
            else:
                status = "CONTRADICTED"
                explanation = "The asserted numeric value was not found in the returned database rows."
        else:
            status = "INSUFFICIENT_EVIDENCE"
            explanation = "This claim has no directly matchable entity-and-value evidence in the current deterministic verifier."
        
        results.append({
            "claim_id": f"claim_{claim_index + 1}",
            "claim": claim,
            "status": status,
            "explanation": explanation,
            "evidence": evidence_refs,
            "matched_columns": sorted(matched_columns),
        })

    counts = {key: sum(1 for item in results if item["status"] == key)
              for key in ("SUPPORTED", "CONTRADICTED", "INSUFFICIENT_EVIDENCE")}
    total = len(results)
    return {
        "engine": "deterministic_sql_evidence_v1",
        "database_id": database_id,
        "sql_query": sql_query,
        "claim_count": total,
        "summary": counts,
        "claims": results,
        "limitations": [
            "Claims are segmented heuristically at sentence or bullet boundaries.",
            "This version links explicit entities and numeric values; it does not prove broad semantic entailment.",
            "INSUFFICIENT_EVIDENCE means the returned rows do not establish the claim, not that the claim is false.",
            "Row indices refer to the exact query result order and are not permanent database primary keys.",
        ],
    }
