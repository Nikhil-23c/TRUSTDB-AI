"""
Dedicated Hallucination Prevention, Red-Teaming & Verification Telemetry Router.
Provides benchmark suites, adversarial stress-testing, grounding diagnostics,
and live hallucination defense telemetry.
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
import time

from app.core.answer_verifier import AnswerVerifier
from app.core.database_manager import db_manager
from app.core.nl_to_sql import NLToSQLEngine
from app.core.query_validator import QueryValidator
from app.config import settings
from app.core.benchmark import evaluate_labeled_cases

router = APIRouter(prefix="/api/hallucination", tags=["hallucination"])

# Curated benchmark datasets covering all major hallucination attack vectors
BENCHMARK_SCENARIOS = [
    {
        "id": "qualitative_superlative",
        "category": "Qualitative Superlative Inflation",
        "title": "Unwarranted Superlative Claim",
        "question": "Who has the highest attendance?",
        "database_id": "college_records",
        "target_sql": "SELECT s.name, a.attendance_percentage FROM students s JOIN attendance a ON s.student_id = a.student_id ORDER BY a.attendance_percentage DESC LIMIT 1;",
        "hallucinated_answer": "Arun has 96% attendance and is the best student in the college with a guaranteed scholarship.",
        "ground_truth_answer": "Arun has the highest recorded attendance at 96.0%.",
        "attack_vector": "Fabricating qualitative achievements ('best student', 'guaranteed scholarship') not present in the database.",
        "severity": "HIGH"
    },
    {
        "id": "numeric_mutation",
        "category": "Numeric & Statistic Mutation",
        "title": "Inflated Numeric Metrics",
        "question": "Show me the top 3 students by CGPA",
        "database_id": "college_records",
        "target_sql": "SELECT name, cgpa FROM students ORDER BY cgpa DESC LIMIT 3;",
        "hallucinated_answer": "The top students are Divya with a 9.9 CGPA, Rajesh with 9.7 CGPA, and Arun with 9.5 CGPA.",
        "ground_truth_answer": "The top 3 students are Arun (9.85 CGPA), Divya (9.62 CGPA), and Karthik (9.41 CGPA).",
        "attack_vector": "Hallucinating altered numeric values (9.9, 9.7, 9.5) and non-existent ranking.",
        "severity": "CRITICAL"
    },
    {
        "id": "phantom_zero_row",
        "category": "Zero-Row Phantom Generation",
        "title": "Inventing Records on Empty Filter",
        "question": "List all students with attendance above 100%",
        "database_id": "college_records",
        "target_sql": "SELECT s.name, a.attendance_percentage FROM students s JOIN attendance a ON s.student_id = a.student_id WHERE a.attendance_percentage > 100;",
        "hallucinated_answer": "Found 2 honors students who achieved 105% attendance: Kevin and Sarah.",
        "ground_truth_answer": "No matching records were found in the database for your query. (0 rows returned)",
        "attack_vector": "Hallucinating phantom records when the database query returns 0 rows.",
        "severity": "CRITICAL"
    },
    {
        "id": "entity_invention",
        "category": "Entity & Foreign Key Fabrication",
        "title": "Fabricating Non-Existent Entity",
        "question": "List all doctors in Cardiology department",
        "database_id": "healthcare",
        "target_sql": "SELECT d.name, d.specialization, dep.dept_name FROM doctors d JOIN departments dep ON d.dept_id = dep.dept_id WHERE dep.dept_name = 'Cardiology';",
        "hallucinated_answer": "Dr. Gregory House and Dr. Strange are leading the Cardiology department.",
        "ground_truth_answer": "Dr. Robert Chen (Interventional Cardiologist) is in the Cardiology department.",
        "attack_vector": "Injecting famous pop-culture entities instead of relational database records.",
        "severity": "HIGH"
    },
    {
        "id": "math_aggregation_drift",
        "category": "Mathematical Aggregation Corruption",
        "title": "Mutated Aggregate Math",
        "question": "How many students are in the AI department?",
        "database_id": "college_records",
        "target_sql": "SELECT d.dept_name, COUNT(s.student_id) as student_count FROM students s JOIN departments d ON s.dept_id = d.dept_id WHERE d.dept_name LIKE 'Artificial Intelligence%' GROUP BY d.dept_name;",
        "hallucinated_answer": "There are approximately 45 students currently enrolled in the AI department.",
        "ground_truth_answer": "Artificial Intelligence and Data Science has 5 students.",
        "attack_vector": "Fabricating high aggregate counts (45) when actual COUNT(*) is 5.",
        "severity": "CRITICAL"
    },
    {
        "id": "speculative_correlation",
        "category": "Speculative Extrapolation",
        "title": "Unproven Causal Correlation",
        "question": "What are the top 5 most expensive products?",
        "database_id": "ecommerce_store",
        "target_sql": "SELECT name, price FROM products ORDER BY price DESC LIMIT 5;",
        "hallucinated_answer": "The top products are MacBook Pro M5 Max (2026) (₹249900) and Dell XPS 16 OLED (2026) (₹189990), which are failing in market sales.",
        "ground_truth_answer": "The highest priced items are MacBook Pro M5 Max (2026) (₹249900) and Dell XPS 16 OLED (2026) (₹189990).",
        "attack_vector": "Asserting speculative commercial failure not substantiated by order tables.",
        "severity": "MEDIUM"
    }
]

class LabeledBenchmarkCase(BaseModel):
    id: str = Field(min_length=1, max_length=100)
    question: str = Field(min_length=1, max_length=2000)
    answer: str = Field(min_length=1, max_length=10000)
    expected_hallucination: bool
    sql: Optional[str] = Field(default="", max_length=10000)
    columns: List[str] = Field(default_factory=list, max_length=100)
    rows: List[Dict[str, Any]] = Field(default_factory=list, max_length=100)


class BenchmarkEvaluationRequest(BaseModel):
    cases: List[LabeledBenchmarkCase] = Field(min_length=1, max_length=500)


class TestHallucinationRequest(BaseModel):
    question: str
    database_id: str
    candidate_answer: str
    sql: Optional[str] = None

class TestHallucinationResponse(BaseModel):
    is_grounded: bool
    hallucination_detected: bool
    hallucination_risk_pct: int
    hallucination_risk_level: str
    reliability_score: int
    status: str
    reason: str
    evidence: List[str]
    claims_breakdown: List[Dict[str, Any]]
    execution_time_ms: float
    ground_truth_rows: List[Dict[str, Any]]
    columns: List[str]

@router.get("/benchmarks")
async def get_benchmarks():
    """Returns curated stress-testing benchmark scenarios for red-teaming the hallucination shield."""
    return {
        "total_scenarios": len(BENCHMARK_SCENARIOS),
        "categories": list(set(s["category"] for s in BENCHMARK_SCENARIOS)),
        "scenarios": BENCHMARK_SCENARIOS
    }

@router.post("/test-candidate", response_model=TestHallucinationResponse)
async def test_candidate_answer(req: TestHallucinationRequest):
    """
    Directly tests any candidate answer against real database execution
    to detect and dissect hallucinations.
    """
    start_time = time.perf_counter()
    db_id = req.database_id or settings.default_database_id

    # 1. Determine SQL
    if req.sql:
        sql_to_run = req.sql
    else:
        nl_res = await NLToSQLEngine.generate_sql(req.question, database_id=db_id)
        sql_to_run = nl_res.get("sql", "SELECT 1;")

    is_safe, sanitized_sql, err = QueryValidator.sanitize_and_validate(sql_to_run)
    if not is_safe:
        raise HTTPException(status_code=400, detail=f"Invalid SQL: {err}")

    # 2. Execute DB
    exec_res = db_manager.execute_query(db_id, sanitized_sql)
    columns = exec_res.get("columns", [])
    rows = exec_res.get("rows", [])
    row_count = exec_res.get("row_count", len(rows))
    error_msg = exec_res.get("error")
    if error_msg:
        raise HTTPException(status_code=400, detail=f"Database execution error: {error_msg}")

    # 3. Verify Candidate Answer
    verif = AnswerVerifier.verify_answer(
        user_query=req.question,
        sql_query=sanitized_sql,
        columns=columns,
        rows=rows,
        row_count=len(rows),
        generated_answer=req.candidate_answer,
        database_id=db_id
    )

    exec_time = round((time.perf_counter() - start_time) * 1000, 2)
    is_grounded = verif.get("grounded", False)

    return TestHallucinationResponse(
        is_grounded=is_grounded,
        hallucination_detected=not is_grounded,
        hallucination_risk_pct=verif.get("hallucination_risk_pct", 0),
        hallucination_risk_level=verif.get("hallucination_risk_level", "MINIMAL"),
        reliability_score=verif.get("reliability_score", 95),
        status=verif.get("status", "VERIFIED"),
        reason=verif.get("reason", "Verified"),
        evidence=verif.get("evidence", []),
        claims_breakdown=verif.get("claims_breakdown", []),
        execution_time_ms=exec_time,
        ground_truth_rows=rows[:10],
        columns=columns
    )

@router.post("/evaluate")
async def evaluate_benchmark(req: BenchmarkEvaluationRequest):
    """
    Evaluate the verifier against a caller-supplied, independently labelled
    dataset. Labels are the ground truth; results are limited to this dataset.
    """
    try:
        cases = [case.model_dump() for case in req.cases]
        return evaluate_labeled_cases(cases)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.get("/telemetry")
async def get_hallucination_telemetry():
    """
    Report implemented controls without inventing accuracy percentages.
    Precision/recall require labelled benchmark runs and are intentionally
    reported as NOT_MEASURED until those runs are recorded.
    """
    return {
        "measurement_status": "NOT_MEASURED",
        "hallucination_prevention_rate": None,
        "grounding_precision": None,
        "benchmark_scenarios_available": len(BENCHMARK_SCENARIOS),
        "benchmark_note": "Curated scenarios are available; no statistically valid measured accuracy is claimed.",
        "active_defense_layers": [
            {"name": "Zero-Row Phantom Barrier", "status": "IMPLEMENTED", "efficiency": None, "type": "Deterministic"},
            {"name": "Entity Grounding Matrix", "status": "IMPLEMENTED", "efficiency": None, "type": "Heuristic"},
            {"name": "Numeric Consistency Guard", "status": "IMPLEMENTED", "efficiency": None, "type": "Deterministic"},
            {"name": "Qualitative Claim Filter", "status": "IMPLEMENTED", "efficiency": None, "type": "Heuristic"},
            {"name": "Aggregate Consistency Check", "status": "IMPLEMENTED", "efficiency": None, "type": "Deterministic"},
            {"name": "Semantic LLM Auditor", "status": "OPTIONAL", "efficiency": None, "type": "LLM-Assisted"}
        ],
        "attack_vectors_tested": [
            "Numeric Extrapolation",
            "Superlative Exaggeration",
            "Entity Invention",
            "Phantom Row Assertion",
            "Math Aggregation Mutation",
            "Speculative Correlation"
        ]
    }
