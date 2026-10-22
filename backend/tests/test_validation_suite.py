"""
Comprehensive 10-point Validation Suite for TRUSTDB-AI / Neura-X MVP.
Mandated requirements:
1. Exact record retrieval
2. Filters and sorting
3. COUNT, SUM and AVG calculations
4. Empty query results
5. Nonexistent entities
6. Invented names and unsupported qualitative claims
7. Incorrect numerical claims
8. Valid answers that must pass verification
9. Invalid answers that must be flagged
10. Malformed input, missing data and API failures
"""

import pytest
import sqlite3
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.core.database_manager import DatabaseManager
from app.core.offline_engine import OfflineNLEngine
from app.core.answer_verifier import AnswerVerifier


@pytest.fixture(scope="module")
def db_manager():
    return DatabaseManager()


# --------------------------------------------------------------------------
# Requirement 1: Exact Record Retrieval
# --------------------------------------------------------------------------
@pytest.mark.anyio
async def test_req1_exact_record_retrieval(db_manager):
    # 1a. Section A tutor in college_records
    schema = db_manager.introspect_schema("college_records")
    res = OfflineNLEngine.analyze_and_generate("Who is the class tutor for Section A?", schema)
    exec_res = db_manager.execute_query("college_records", res["sql"])
    rows = exec_res["rows"]
    assert len(rows) == 1
    assert rows[0]["section"] == "A"
    assert rows[0]["tutor_name"] == "Mrs RAASHMA"

    # 1b. Cardiology doctor in healthcare
    schema_hc = db_manager.introspect_schema("healthcare")
    res_hc = OfflineNLEngine.analyze_and_generate("Show doctors in Cardiology", schema_hc)
    exec_hc = db_manager.execute_query("healthcare", res_hc["sql"])
    rows_hc = exec_hc["rows"]
    assert len(rows_hc) >= 1
    assert rows_hc[0]["name"] == "Dr. Robert Chen"
    assert rows_hc[0]["consultation_fee"] == 1500.0

    # 1c. API endpoint preserves exact user question
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        user_q = "Who is the class tutor for Section A?"
        resp = await ac.post("/api/query", json={
            "database_id": "college_records",
            "question": user_q
        })
        assert resp.status_code == 200
        data = resp.json()
        assert data["question"] == user_q
        assert len(data["rows"]) == 1
        assert data["rows"][0]["tutor_name"] == "Mrs RAASHMA"


# --------------------------------------------------------------------------
# Requirement 2: Filters and Sorting
# --------------------------------------------------------------------------
def test_req2_filters_and_sorting(db_manager):
    schema = db_manager.introspect_schema("college_records")

    # 2a. Descending CGPA sorting
    res_sort = OfflineNLEngine.analyze_and_generate("Show top 5 students sorted by CGPA", schema)
    exec_sort = db_manager.execute_query("college_records", res_sort["sql"])
    rows_sort = exec_sort["rows"]
    assert len(rows_sort) == 5
    cgpas = [r["cgpa"] for r in rows_sort]
    assert cgpas == sorted(cgpas, reverse=True)
    assert rows_sort[0]["name"] == "Arun"
    assert rows_sort[0]["cgpa"] == 9.85

    # 2b. Experience filter > 10 years
    res_exp = OfflineNLEngine.analyze_and_generate("Show faculty with experience greater than 10 years", schema)
    exec_exp = db_manager.execute_query("college_records", res_exp["sql"])
    rows_exp = exec_exp["rows"]
    assert len(rows_exp) == 5
    for r in rows_exp:
        assert r["experience_years"] > 10


# --------------------------------------------------------------------------
# Requirement 3: COUNT, SUM and AVG Calculations
# --------------------------------------------------------------------------
def test_req3_count_sum_avg_calculations(db_manager):
    # 3a. COUNT: Students in AI department
    schema_cr = db_manager.introspect_schema("college_records")
    res_cnt = OfflineNLEngine.analyze_and_generate("How many students are in the AI department?", schema_cr)
    exec_cnt = db_manager.execute_query("college_records", res_cnt["sql"])
    rows_cnt = exec_cnt["rows"]
    assert len(rows_cnt) == 1
    assert rows_cnt[0]["student_count"] == 5

    # 3b. AVG: Faculty salary
    res_avg_sal = OfflineNLEngine.analyze_and_generate("What is the average salary of faculty?", schema_cr)
    exec_avg = db_manager.execute_query("college_records", res_avg_sal["sql"])
    rows_avg = exec_avg["rows"]
    assert len(rows_avg) == 1
    assert rows_avg[0]["average_salary"] == 113375.0
    assert rows_avg[0]["total_faculty"] == 8

    # 3c. SUM: Total revenue on ecommerce_store
    schema_ec = db_manager.introspect_schema("ecommerce_store")
    res_rev = OfflineNLEngine.analyze_and_generate("What is the total revenue?", schema_ec)
    exec_rev = db_manager.execute_query("ecommerce_store", res_rev["sql"])
    rows_rev = exec_rev["rows"]
    assert len(rows_rev) == 1
    assert rows_rev[0]["total_revenue"] > 6000.0


# --------------------------------------------------------------------------
# Requirement 4: Empty Query Results
# --------------------------------------------------------------------------
def test_req4_empty_query_results(db_manager):
    schema = db_manager.introspect_schema("college_records")
    res_empty = OfflineNLEngine.analyze_and_generate("Show students with attendance above 100%", schema)
    exec_empty = db_manager.execute_query("college_records", res_empty["sql"])
    rows, cols = exec_empty["rows"], exec_empty["columns"]
    assert len(rows) == 0

    # Verifier must pass a safe, truthful empty-result summary
    truthful_summary = "No students were found with attendance above 100% in the database."
    v_true = AnswerVerifier.verify_answer(
        user_query="Show students with attendance above 100%",
        sql_query=res_empty["sql"],
        columns=cols,
        rows=rows,
        row_count=len(rows),
        generated_answer=truthful_summary
    )
    assert v_true["grounded"] is True
    assert v_true["status"] == "VERIFIED"

    # Verifier must flag phantom records asserted on empty results
    phantom_summary = "Found 3 students with 100% attendance: Rajesh, Suresh, and Priya."
    v_phantom = AnswerVerifier.verify_answer(
        user_query="Show students with attendance above 100%",
        sql_query=res_empty["sql"],
        columns=cols,
        rows=rows,
        row_count=len(rows),
        generated_answer=phantom_summary
    )
    assert v_phantom["grounded"] is False
    assert v_phantom["hallucination_risk_pct"] > 30
    assert v_phantom["status"] in ["UNVERIFIED", "NEEDS REVIEW"]


# --------------------------------------------------------------------------
# Requirement 5: Nonexistent Entities
# --------------------------------------------------------------------------
def test_req5_nonexistent_entities(db_manager):
    schema = db_manager.introspect_schema("college_records")
    res = OfflineNLEngine.analyze_and_generate("Find student named Xavier", schema)
    exec_res = db_manager.execute_query("college_records", res["sql"])
    rows, cols = exec_res["rows"], exec_res["columns"]
    assert len(rows) == 0

    # Fabricating a student record for nonexistent Xavier
    fab_answer = "Xavier has a CGPA of 9.5 and is enrolled in the Computer Science department."
    v_fab = AnswerVerifier.verify_answer(
        user_query="Find student named Xavier",
        sql_query=res["sql"],
        columns=cols,
        rows=rows,
        row_count=len(rows),
        generated_answer=fab_answer
    )
    assert v_fab["grounded"] is False
    assert v_fab["status"] in ["UNVERIFIED", "NEEDS REVIEW"]
    assert v_fab["reliability_score"] <= 35


# --------------------------------------------------------------------------
# Requirement 6: Invented Names and Unsupported Qualitative Claims
# --------------------------------------------------------------------------
def test_req6_invented_names_and_unsupported_qualitative_claims(db_manager):
    rows = [{"doctor_id": 1, "name": "Dr. Robert Chen", "specialization": "Interventional Cardiologist", "consultation_fee": 150.0}]
    cols = ["doctor_id", "name", "specialization", "consultation_fee"]

    # 6a. Invented doctor name
    answer_invented = "Dr. Gregory House is the interventional cardiologist with fee of $150.0."
    v_inv = AnswerVerifier.verify_answer(
        user_query="Who is the interventional cardiologist?",
        sql_query="SELECT name FROM doctors;",
        columns=cols,
        rows=rows,
        row_count=len(rows),
        generated_answer=answer_invented
    )
    assert v_inv["grounded"] is False
    assert v_inv["status"] in ["UNVERIFIED", "NEEDS REVIEW"]

    # 6b. Unsupported superlative / qualitative claim
    answer_superlative = "Dr. Robert Chen is the undisputed greatest doctor in the country and holds 5 world records."
    v_sup = AnswerVerifier.verify_answer(
        user_query="Tell me about Dr. Robert Chen",
        sql_query="SELECT * FROM doctors;",
        columns=cols,
        rows=rows,
        row_count=len(rows),
        generated_answer=answer_superlative
    )
    assert v_sup["grounded"] is False
    assert v_sup["status"] in ["UNVERIFIED", "NEEDS REVIEW"]


# --------------------------------------------------------------------------
# Requirement 7: Incorrect Numerical Claims
# --------------------------------------------------------------------------
def test_req7_incorrect_numerical_claims():
    rows = [{"name": "Arun", "cgpa": 9.85}]
    cols = ["name", "cgpa"]

    # Drastically altered numeric value
    mutated_answer = "Arun is the top student with a CGPA of 8.10."
    v = AnswerVerifier.verify_answer(
        user_query="What is Arun's CGPA?",
        sql_query="SELECT name, cgpa FROM students WHERE name='Arun';",
        columns=cols,
        rows=rows,
        row_count=len(rows),
        generated_answer=mutated_answer
    )
    assert v["grounded"] is False
    assert any("numeric" in c["category"].lower() or "unsupported" in c["category"].lower() or "mismatch" in c["flag"].lower() for c in v["claims_breakdown"])
    assert v["reliability_score"] <= 48


# --------------------------------------------------------------------------
# Requirement 8: Valid Answers Pass Verification
# --------------------------------------------------------------------------
def test_req8_valid_answers_pass_verification():
    rows = [
        {"name": "Dr. Robert Chen", "dept_name": "Cardiology", "specialization": "Interventional Cardiologist", "consultation_fee": 150.0}
    ]
    cols = ["name", "dept_name", "specialization", "consultation_fee"]

    valid_answer = "Dr. Robert Chen is an Interventional Cardiologist in Cardiology with a consultation fee of 150.0."
    v = AnswerVerifier.verify_answer(
        user_query="Show cardiology doctors",
        sql_query="SELECT name, dept_name, specialization, consultation_fee FROM doctors;",
        columns=cols,
        rows=rows,
        row_count=len(rows),
        generated_answer=valid_answer
    )
    assert v["grounded"] is True
    assert v["status"] == "VERIFIED"
    assert v["reliability_score"] >= 85


# --------------------------------------------------------------------------
# Requirement 9: Invalid Answers Flagged With Explanation
# --------------------------------------------------------------------------
def test_req9_invalid_answers_flagged_with_explanation():
    rows = [{"name": "Arun", "cgpa": 9.85}]
    cols = ["name", "cgpa"]

    # Multiple violations: wrong entity, wrong number, unbacked superlative
    corrupt_answer = "Vikram is the greatest genius in the universe with a 10.0 CGPA and full scholarship."
    v = AnswerVerifier.verify_answer(
        user_query="Who has the highest CGPA?",
        sql_query="SELECT name, cgpa FROM students ORDER BY cgpa DESC LIMIT 1;",
        columns=cols,
        rows=rows,
        row_count=len(rows),
        generated_answer=corrupt_answer
    )
    assert v["grounded"] is False
    assert v["status"] == "UNVERIFIED"
    assert v["reliability_score"] <= 35
    assert len(v["claims_breakdown"]) >= 1
    # Check that explanation is specific for jury
    assert len(v["reason"]) > 5 or len(v["claims_breakdown"][0]["flag"]) > 5


# --------------------------------------------------------------------------
# Requirement 10: Malformed Input, Missing Data and API Failures
# --------------------------------------------------------------------------
@pytest.mark.anyio
async def test_req10_malformed_input_and_api_handling():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # 10a. Destructive SQL injection attempt
        inj_resp = await ac.post("/api/query", json={
            "database_id": "college_records",
            "question": "Delete students",
            "custom_sql": "DELETE FROM students; DROP TABLE departments;"
        })
        assert inj_resp.status_code == 403

        # 10b. Unsupported natural language query
        unsupported_resp = await ac.post("/api/query", json={
            "database_id": "college_records",
            "question": "Compose an emotional sonnet about the rainy monsoon season in Paris"
        })
        assert unsupported_resp.status_code == 200
        unsupported_data = unsupported_resp.json()
        assert unsupported_data["verification"]["status"] == "NEEDS REVIEW"
        assert unsupported_data["row_count"] == 0
        assert any(w in unsupported_data["natural_answer"].lower() for w in ["cannot be answered", "limitation", "unsupported", "available tables"])

        # 10c. Nonexistent database ID returns 404
        nf_resp = await ac.post("/api/query", json={
            "database_id": "invalid_ghost_db_99",
            "question": "Show all students"
        })
        assert nf_resp.status_code == 404

        # 10d. Missing body / malformed payload returns 422
        bad_resp = await ac.post("/api/hallucination/test-candidate", json={})
        assert bad_resp.status_code == 422

@pytest.mark.anyio
async def test_section_attribute_specific_queries():
    """Verify tutor, AIA faculty, OS faculty, Java faculty, pass percentage, and unsupported subject queries."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # 1. Tutor of section A
        r1 = await ac.post("/api/query", json={
            "question": "Who is the tutor of section A?",
            "database_id": "college_records",
            "provider": "offline"
        })
        assert r1.status_code == 200
        d1 = r1.json()
        assert "tutor" in d1["natural_answer"].lower()
        assert "Mrs RAASHMA" in d1["natural_answer"]
        assert d1["verification"]["status"] == "VERIFIED"
        assert d1["verification"]["reliability_score"] >= 90

        # 2. AIA faculty of section A
        r2 = await ac.post("/api/query", json={
            "question": "Who is the AIA faculty of section A?",
            "database_id": "college_records",
            "provider": "offline"
        })
        assert r2.status_code == 200
        d2 = r2.json()
        assert "AIA Faculty" in d2["natural_answer"]
        assert "Mrs SUBASHREE" in d2["natural_answer"]
        assert d2["verification"]["status"] == "VERIFIED"
        assert d2["verification"]["reliability_score"] >= 90

        # 3. OS faculty of section A (Must say Mrs RENY and show all columns in Evidence!)
        r3 = await ac.post("/api/query", json={
            "question": "Who is the os faculty of section A?",
            "database_id": "college_records",
            "provider": "offline"
        })
        assert r3.status_code == 200
        d3 = r3.json()
        assert "Mrs RENY" in d3["natural_answer"]
        assert d3["verification"]["status"] == "VERIFIED"
        assert d3["verification"]["reliability_score"] >= 90
        assert len(d3["columns"]) == 10
        assert "os_faculty" in d3["columns"]
        # Verify evidence includes all columns
        ev3 = d3["verification"]["evidence"][0]
        assert "Mrs RENY" in ev3
        assert "Mrs RAASHMA" in ev3
        assert "Mrs SUBASHREE" in ev3

        # 4. Java faculty of section B (Must say Mrs SUSHILA)
        r4 = await ac.post("/api/query", json={
            "question": "Who is the java faculty of section B?",
            "database_id": "college_records",
            "provider": "offline"
        })
        assert r4.status_code == 200
        d4 = r4.json()
        assert "Mrs SUSHILA" in d4["natural_answer"]
        assert d4["verification"]["status"] == "VERIFIED"

        # 5. Which section has the highest pass percentage? (Must say Section G with 89%)
        r5 = await ac.post("/api/query", json={
            "question": "Which section has the highest pass percentage?",
            "database_id": "college_records",
            "provider": "offline"
        })
        assert r5.status_code == 200
        d5 = r5.json()
        assert "Section G" in d5["natural_answer"]
        assert "89%" in d5["natural_answer"]
        assert d5["verification"]["status"] == "VERIFIED"

        # 6. Truly unsupported faculty query (e.g. physics faculty)
        r6 = await ac.post("/api/query", json={
            "question": "Who is the physics faculty of section A?",
            "database_id": "college_records",
            "provider": "offline"
        })
        assert r6.status_code == 200
        d6 = r6.json()
        assert "Cannot verify" in d6["natural_answer"]
        assert "physics faculty" in d6["natural_answer"]
        assert d6["verification"]["status"] in ["NEEDS REVIEW", "UNVERIFIED"]
        assert d6["verification"]["grounded"] is False
        assert d6["verification"]["reliability_score"] <= 50

def test_intent_alignment_verifier():
    """Verify AnswerVerifier intercepts Query-Answer Mismatch when requested attribute is absent."""
    v_res = AnswerVerifier.verify_answer(
        user_query="Who is the physics faculty of section A?",
        sql_query="SELECT section, tutor_name, student_strength, aia_faculty FROM sections WHERE section = 'A';",
        columns=["section", "tutor_name", "student_strength", "aia_faculty"],
        rows=[{"section": "A", "tutor_name": "Mrs RAASHMA", "student_strength": 82, "aia_faculty": "Mrs SUBASHREE"}],
        row_count=1,
        generated_answer="Section A is assigned to **Mrs RAASHMA** with a student strength of 82.",
        database_id="college_records"
    )
    assert v_res["checks"]["intent_alignment"]["passed"] is False
    assert "Query-Answer Mismatch" in v_res["reason"]
    assert v_res["status"] == "UNVERIFIED"
    assert v_res["reliability_score"] <= 40
    assert v_res["grounded"] is False
