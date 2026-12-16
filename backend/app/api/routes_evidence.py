"""Evidence Intelligence API: explain claims with row-level SQL evidence."""
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.core.database_manager import db_manager
from app.core.query_validator import QueryValidator
from app.core.evidence_intelligence import analyze_evidence
from app.config import settings

router = APIRouter(prefix="/api/evidence", tags=["evidence-intelligence"])


class EvidenceAnalyzeRequest(BaseModel):
    generated_answer: str = Field(min_length=1, max_length=20000)
    database_id: Optional[str] = None
    sql: str = Field(min_length=1, max_length=10000)


@router.post("/analyze")
def analyze_answer_evidence(req: EvidenceAnalyzeRequest) -> Dict[str, Any]:
    """Execute a read-only query and attach traceable evidence to answer claims."""
    database_id = req.database_id or settings.default_database_id
    try:
        is_safe, safe_sql, error = QueryValidator.sanitize_and_validate(
            req.sql, default_limit=settings.max_query_rows
        )
        if not is_safe:
            raise HTTPException(status_code=400, detail=f"SQL rejected: {error}")

        execution = db_manager.execute_query(database_id, safe_sql)
        return analyze_evidence(
            answer=req.generated_answer,
            rows=execution["rows"],
            columns=execution["columns"],
            database_id=database_id,
            sql_query=safe_sql,
        )
    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Evidence analysis failed: {exc}")
