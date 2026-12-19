import hashlib
import json
import sqlite3
from fastapi.testclient import TestClient
from app.main import app
from app.core.claims import ClaimVerifier, detect_integrity_lints

client = TestClient(app)


def test_claim_verifier_supported_and_contradicted(tmp_path):
    db_file = tmp_path / "test_claims.db"
    conn = sqlite3.connect(db_file)
    conn.execute("CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT, score REAL)")
    conn.execute("INSERT INTO students VALUES (1, 'Arun', 96.0), (2, 'Meena', 96.0), (3, 'Ravi', NULL)")
    conn.commit()
    conn.close()

    uri = f"sqlite:///{db_file}"
    sql = "SELECT name, score FROM students ORDER BY score DESC LIMIT 1"
    rows = [{"name": "Arun", "score": 96.0}]

    supported = ClaimVerifier.verify_claims(
        db_uri=uri,
        sql_query=sql,
        columns=["name", "score"],
        rows=rows,
        generated_answer="Arun has the highest score at 96.",
    )
    assert len(supported) == 1
    assert supported[0]["verdict"] == "SUPPORTED"
    assert supported[0]["receipt_sql"] == sql
    assert any("Hidden tie" in c for c in supported[0]["caveats"])

    contradicted = ClaimVerifier.verify_claims(
        db_uri=uri,
        sql_query=sql,
        columns=["name", "score"],
        rows=rows,
        generated_answer="Arun has a score of 99.5.",
    )
    assert len(contradicted) == 1
    assert contradicted[0]["verdict"] == "CONTRADICTED"


def test_query_endpoint_includes_claims():
    res = client.post("/api/query", json={
        "question": "Who has the highest attendance?",
        "database_id": "college_records"
    })
    assert res.status_code == 200
    data = res.json()
    assert "claims" in data
    assert isinstance(data["claims"], list)
    assert len(data["claims"]) >= 1
    first = data["claims"][0]
    assert "claim_text" in first
    assert first["verdict"] in ("SUPPORTED", "CONTRADICTED", "UNVERIFIABLE")
    assert "receipt_sql" in first
    assert "caveats" in first


def test_honorific_prefixes_ignored_in_tutor_name_starting_with_m():
    res = client.post("/api/query", json={
        "question": "i need the tutor name starting with m",
        "database_id": "college_records"
    })
    assert res.status_code == 200
    data = res.json()
    tutor_names = [
        str(r.get("tutor_name", "")).lower()
        for r in data.get("rows", [])
    ]
    assert not any("raashma" in n for n in tutor_names)
    assert not any("kumar" in n for n in tutor_names)
    # Also ensure no false-positive CONTRADICTED row-count claim
    for c in data.get("claims", []):
        if "found" in c["claim_text"].lower() and "record" in c["claim_text"].lower():
            assert c["verdict"] == "SUPPORTED"


def test_row_count_summary_claim_is_supported(tmp_path):
    db_file = tmp_path / "test_count.db"
    conn = sqlite3.connect(db_file)
    conn.execute("CREATE TABLE tutors (id INTEGER PRIMARY KEY, name TEXT, strength INTEGER)")
    for i in range(1, 8):
        conn.execute("INSERT INTO tutors VALUES (?, ?, ?)", (i, f"Tutor{i}", 82))
    conn.commit()
    conn.close()

    rows = [{"id": i, "name": f"Tutor{i}", "strength": 82} for i in range(1, 8)]
    receipts = ClaimVerifier.verify_claims(
        db_uri=f"sqlite:///{db_file}",
        sql_query="SELECT id, name, strength FROM tutors",
        columns=["id", "name", "strength"],
        rows=rows,
        generated_answer="Found 7 tutor records matching your query.",
    )
    assert len(receipts) == 1
    assert receipts[0]["verdict"] == "SUPPORTED"
    assert receipts[0]["database_value"] == 7


def test_starting_letter_m_and_s_tutors():
    # "starting letter M" (even with missing space "thestarting") must return 0 rows
    res_m = client.post("/api/query", json={
        "question": "Who has thestarting letter M in the name? only tutor",
        "database_id": "college_records"
    })
    assert res_m.status_code == 200
    assert res_m.json()["row_count"] == 0

    # "starting letter S" must return the 4 S-tutors (Sandhya, Senthil Kumar, Sushila, Sujatha)
    res_s = client.post("/api/query", json={
        "question": "Who has starting letter S in the name? only tutor",
        "database_id": "college_records"
    })
    assert res_s.status_code == 200
    data_s = res_s.json()
    assert data_s["row_count"] == 4
    names = " ".join(str(r.get("tutor_name", "")) for r in data_s["rows"]).lower()
    for expected in ("sandhya", "senthil", "sushila", "sujatha"):
        assert expected in names


def test_hidden_tie_integrity_lint_detected(tmp_path):
    db_file = tmp_path / "test_ties.db"
    conn = sqlite3.connect(db_file)
    conn.execute("CREATE TABLE scores (id INTEGER PRIMARY KEY, name TEXT, score REAL)")
    conn.execute("INSERT INTO scores VALUES (1, 'Arun', 98.5), (2, 'Meena', 98.5), (3, 'Ravi', 80.0)")
    conn.commit()
    conn.close()

    lints = detect_integrity_lints(
        db_uri=f"sqlite:///{db_file}",
        sql_query="SELECT name, score FROM scores ORDER BY score DESC LIMIT 1",
        rows=[{"name": "Arun", "score": 98.5}],
        columns=["name", "score"],
    )
    assert any("Hidden Tie:" in lint and "2 records" in lint for lint in lints)


def test_receipt_hash_present_and_deterministic():
    res = client.post("/api/query", json={
        "question": "Who has the highest attendance?",
        "database_id": "college_records"
    })
    assert res.status_code == 200
    data = res.json()
    receipt_hash = data.get("receipt_hash")
    assert isinstance(receipt_hash, str)
    assert len(receipt_hash) == 64
    assert all(ch in "0123456789abcdef" for ch in receipt_hash)

    # Recompute canonical SHA-256 from returned fields to verify determinism
    recomputed_payload = json.dumps(
        {
            "question": data["question"],
            "database": data["database_id"],
            "sql": data["sanitized_sql"],
            "rows": data["rows"],
            "claims": data["claims"],
            "timestamp": data["receipt_timestamp"],
        },
        sort_keys=True,
        default=str,
        separators=(",", ":"),
    )
    assert receipt_hash == hashlib.sha256(recomputed_payload.encode("utf-8")).hexdigest()


def test_no_filler_sentence_unverifiable_claim_on_list_query():
    res = client.post("/api/query", json={
        "question": "List all students",
        "database_id": "college_records"
    })
    assert res.status_code == 200
    data = res.json()
    answer_lower = data.get("natural_answer", "").lower()
    assert "interactive database table below" not in answer_lower
    for c in data.get("claims", []):
        assert "interactive database table" not in c.get("claim_text", "").lower()
        assert c.get("verdict") != "UNVERIFIABLE"



