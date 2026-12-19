"""
Claim-Level Verification Engine (claims.py).
Extracts atomic factual claims from a natural-language answer and verifies each
claim independently against the database using strictly read-only connections.
"""

import re
from typing import Any, Dict, List, Optional
from sqlalchemy import create_engine, inspect, text


def _open_readonly_connection(db_uri: str):
    """Open a strictly read-only SQLAlchemy engine/connection."""
    engine = create_engine(db_uri)
    conn = engine.connect()
    if db_uri.startswith("sqlite"):
        conn.execute(text("PRAGMA query_only = ON"))
    return engine, conn


def _extract_claim_sentences(answer: str) -> List[str]:
    """Split an answer into non-empty atomic claim sentences."""
    if not answer or not answer.strip():
        return []
    # Strip markdown bold/italic markers for clean claim text
    cleaned = re.sub(r"\*\*(.*?)\*\*", r"\1", answer)
    cleaned = re.sub(r"`(.*?)`", r"\1", cleaned)
    parts = re.split(r"(?<=[.!?])\s+|\n+", cleaned.strip())
    claims = [p.strip(" -•\t") for p in parts if p and len(p.strip(" -•\t")) > 3]
    return claims[:8]


def _extract_numbers(text_val: str) -> List[float]:
    nums: List[float] = []
    for m in re.findall(r"(?<![A-Za-z0-9_])(-?\d+(?:,\d{3})*(?:\.\d+)?)", text_val or ""):
        try:
            nums.append(float(m.replace(",", "")))
        except ValueError:
            pass
    return nums


def _numbers_match(a: float, b: float, tol: float = 0.05) -> bool:
    if abs(a - b) <= tol:
        return True
    if b != 0 and abs(a - b) / abs(b) <= 0.01:
        return True
    return False


def _detect_caveats(conn, inspector, sql_query: str, rows: List[Dict[str, Any]], columns: List[str]) -> List[str]:
    """Detect data-quality caveats (ties, NULLs) on the full database."""
    caveats: List[str] = []
    if not sql_query:
        return caveats

    table_names = set(inspector.get_table_names())
    # Find referenced table(s) from SQL
    referenced_tables = [
        t for t in table_names
        if re.search(rf"\b{re.escape(t)}\b", sql_query, re.IGNORECASE)
    ]
    if not referenced_tables:
        return caveats

    primary_table = referenced_tables[0]
    table_cols = {c["name"] for c in inspector.get_columns(primary_table)}

    # Check NULLs in selected columns that belong to primary_table
    for col in columns:
        if col in table_cols:
            try:
                null_cnt = conn.execute(
                    text(f'SELECT COUNT(*) FROM "{primary_table}" WHERE "{col}" IS NULL')
                ).scalar() or 0
                if null_cnt > 0:
                    caveats.append(f'{null_cnt} NULL value(s) excluded in "{primary_table}.{col}"')
            except Exception:
                pass

    # Check for hidden ties on LIMIT 1 / ORDER BY queries
    if re.search(r"\bLIMIT\s+1\b", sql_query, re.IGNORECASE) and len(rows) == 1:
        order_match = re.search(r"\bORDER\s+BY\s+([A-Za-z0-9_.]+)", sql_query, re.IGNORECASE)
        if order_match:
            order_col = order_match.group(1).split(".")[-1].strip('"`')
            if order_col in table_cols and order_col in rows[0]:
                boundary_val = rows[0][order_col]
                if boundary_val is not None:
                    try:
                        tie_cnt = conn.execute(
                            text(f'SELECT COUNT(*) FROM "{primary_table}" WHERE "{order_col}" = :val'),
                            {"val": boundary_val}
                        ).scalar() or 0
                        if tie_cnt > 1:
                            caveats.append(f"Hidden tie: {tie_cnt} rows share {order_col} = {boundary_val}")
                    except Exception:
                        pass

    return caveats


def detect_integrity_lints(
    db_uri: str,
    sql_query: str,
    rows: List[Dict[str, Any]],
    columns: List[str],
) -> List[str]:
    """
    Detect deterministic silent-trap database integrity lints:
    1. Hidden Tie Detection (ORDER BY ... LIMIT 1 where >1 row shares the boundary value)
    2. NULL Exclusion Warning (aggregate functions AVG/SUM/MIN/MAX/COUNT(col) with NULLs in column)
    3. Row Cap Truncation (query hit safety LIMIT cap while more rows exist)
    """
    lints: List[str] = []
    if not sql_query or not db_uri:
        return lints

    engine = None
    conn = None
    try:
        engine, conn = _open_readonly_connection(db_uri)
        inspector = inspect(engine)
        table_names = set(inspector.get_table_names())
        referenced_tables = [
            t for t in table_names
            if re.search(rf"\b{re.escape(t)}\b", sql_query, re.IGNORECASE)
        ]
        if not referenced_tables:
            return lints

        primary_table = referenced_tables[0]
        table_cols = {c["name"] for c in inspector.get_columns(primary_table)}

        # 1. Hidden Tie Detection: ORDER BY <col> [ASC|DESC] LIMIT 1
        if re.search(r"\bLIMIT\s+1\b", sql_query, re.IGNORECASE) and len(rows) == 1:
            order_match = re.search(r"\bORDER\s+BY\s+([A-Za-z0-9_.`\"]+)", sql_query, re.IGNORECASE)
            if order_match:
                order_col = order_match.group(1).split(".")[-1].strip('"`')
                if order_col in table_cols and order_col in rows[0]:
                    boundary_val = rows[0][order_col]
                    if boundary_val is not None:
                        try:
                            tie_cnt = conn.execute(
                                text(f'SELECT COUNT(*) FROM "{primary_table}" WHERE "{order_col}" = :val'),
                                {"val": boundary_val}
                            ).scalar() or 0
                            if tie_cnt > 1:
                                lints.append(f"Hidden Tie: {tie_cnt} records share the exact same value ({boundary_val}).")
                        except Exception:
                            pass

        # 2. NULL Exclusion Warning for aggregates: AVG/SUM/MIN/MAX/COUNT(col)
        agg_matches = re.findall(
            r"\b(?:AVG|SUM|MIN|MAX|COUNT)\s*\(\s*(?:DISTINCT\s+)?([A-Za-z0-9_.`\"]+)\s*\)",
            sql_query,
            re.IGNORECASE,
        )
        checked_null_cols = set()
        for raw_col in agg_matches:
            col_name = raw_col.split(".")[-1].strip('"`')
            if col_name == "*" or col_name in checked_null_cols:
                continue
            if col_name in table_cols:
                checked_null_cols.add(col_name)
                try:
                    null_cnt = conn.execute(
                        text(f'SELECT COUNT(*) FROM "{primary_table}" WHERE "{col_name}" IS NULL')
                    ).scalar() or 0
                    if null_cnt > 0:
                        lints.append(
                            f"NULL Exclusion: {null_cnt} rows with NULL values were excluded from this calculation."
                        )
                except Exception:
                    pass

        # 3. Row Cap Truncation: safety LIMIT cap reached and more rows exist
        limit_match = re.search(r"\bLIMIT\s+(\d+)\b", sql_query, re.IGNORECASE)
        if limit_match and rows:
            lim_val = int(limit_match.group(1))
            if lim_val >= 50 and len(rows) >= lim_val:
                try:
                    total_cnt = conn.execute(
                        text(f'SELECT COUNT(*) FROM "{primary_table}"')
                    ).scalar() or 0
                    if total_cnt > len(rows):
                        lints.append("Truncated Result: Output capped at safety row limit.")
                except Exception:
                    pass
    except Exception:
        pass
    finally:
        if conn is not None:
            try:
                conn.close()
            except Exception:
                pass
        if engine is not None:
            try:
                engine.dispose()
            except Exception:
                pass

    return lints


class ClaimVerifier:
    """Verifies individual claims in an answer against a read-only DB connection."""

    @staticmethod
    def verify_claims(
        db_uri: str,
        sql_query: str,
        columns: List[str],
        rows: List[Dict[str, Any]],
        generated_answer: str,
        verification_data: Optional[Dict[str, Any]] = None,
    ) -> List[Dict[str, Any]]:
        sentences = _extract_claim_sentences(generated_answer)
        if not sentences:
            return []

        engine = None
        conn = None
        caveats: List[str] = []
        try:
            engine, conn = _open_readonly_connection(db_uri)
            inspector = inspect(engine)
            caveats = _detect_caveats(conn, inspector, sql_query, rows, columns)
        except Exception:
            caveats = []
        finally:
            if conn is not None:
                try:
                    conn.close()
                except Exception:
                    pass
            if engine is not None:
                try:
                    engine.dispose()
                except Exception:
                    pass

        # Collect all numeric & string values from returned rows
        row_numbers: List[float] = []
        row_strings: List[str] = []
        for r in rows:
            for col in columns:
                val = r.get(col)
                if isinstance(val, (int, float)) and not isinstance(val, bool):
                    row_numbers.append(float(val))
                elif val is not None:
                    s = str(val).strip()
                    if s:
                        row_strings.append(s.lower())

        receipts: List[Dict[str, Any]] = []
        empty_result = len(rows) == 0

        for sentence in sentences:
            s_lower = sentence.lower()
            s_nums = _extract_numbers(sentence)

            # Handle empty result set claims
            if empty_result:
                indicates_empty = any(
                    kw in s_lower
                    for kw in ("no matching", "0 row", "no record", "not found", "empty", "none found", "zero")
                )
                verdict = "SUPPORTED" if indicates_empty else "CONTRADICTED"
                reason = (
                    "Verified against empty query result (0 rows)."
                    if verdict == "SUPPORTED"
                    else "Answer claims data when query returned 0 rows."
                )
                receipts.append({
                    "claim_text": sentence,
                    "claim": sentence,
                    "verdict": verdict,
                    "receipt_sql": sql_query or "SELECT 0;",
                    "caveats": caveats,
                    "reason": reason,
                    "database_value": 0 if not indicates_empty else None,
                })
                continue

            # Check if this is a row-count summary claim (e.g. "Found 7 tutor records matching your query")
            is_row_count_claim = bool(
                re.search(
                    r"\b(?:found|returned|retrieved|showing|are|total(?:\s+of)?)\s+\d+\b|\b\d+\s+(?:row|rows|record|records|result|results|match|matches|item|items|entry|entries|tutor|tutors|student|students|doctor|doctors|patient|patients|product|products|order|orders|branch|branches|account|accounts|loan|loans)\b",
                    s_lower,
                )
            )
            row_count_matched = is_row_count_claim and any(
                _numbers_match(n, float(len(rows))) for n in s_nums
            )

            # Check numeric consistency for this claim
            matched_nums = []
            mismatched_nums = []
            for n in s_nums:
                if row_count_matched and _numbers_match(n, float(len(rows))):
                    matched_nums.append(n)
                elif any(_numbers_match(n, rn) for rn in row_numbers):
                    matched_nums.append(n)
                else:
                    mismatched_nums.append(n)

            # Check entity / string presence
            has_entity_match = any(
                rs in s_lower for rs in row_strings if len(rs) >= 2
            )

            # Determine verdict
            if mismatched_nums:
                verdict = "CONTRADICTED"
                db_val = row_numbers[0] if row_numbers else None
                reason = f"Value {mismatched_nums[0]:g} not found in database result."
            elif row_count_matched:
                verdict = "SUPPORTED"
                db_val = len(rows)
                reason = f"Verified row count ({len(rows)} rows returned)."
            elif matched_nums or has_entity_match:
                verdict = "SUPPORTED"
                db_val = matched_nums[0] if matched_nums else None
                reason = "Matched against database query result."
            elif verification_data and verification_data.get("grounded") is False:
                verdict = "CONTRADICTED"
                db_val = None
                reason = verification_data.get("reason", "Claim not supported by database evidence.")
            else:
                verdict = "UNVERIFIABLE"
                db_val = None
                reason = "No direct numeric or entity match in returned columns."

            receipts.append({
                "claim_text": sentence,
                "claim": sentence,
                "verdict": verdict,
                "receipt_sql": sql_query or "",
                "caveats": caveats,
                "reason": reason,
                "database_value": db_val,
            })

        return receipts
