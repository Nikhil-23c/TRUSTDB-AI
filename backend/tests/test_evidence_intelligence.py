from app.core.evidence_intelligence import analyze_evidence


def test_entity_and_value_must_match_same_row():
    rows = [
        {"name": "Arun", "cgpa": 8.8},
        {"name": "Divya", "cgpa": 9.4},
    ]
    result = analyze_evidence(
        "Arun has a CGPA of 9.4.", rows, ["name", "cgpa"], "college_records"
    )
    claim = result["claims"][0]
    assert claim["status"] == "CONTRADICTED"
    assert result["summary"]["CONTRADICTED"] == 1


def test_correct_entity_value_pair_is_supported():
    rows = [{"name": "Divya", "cgpa": 9.4}]
    result = analyze_evidence(
        "Divya has a CGPA of 9.4.", rows, ["name", "cgpa"], "college_records"
    )
    assert result["claims"][0]["status"] == "SUPPORTED"
    assert result["claims"][0]["evidence"][0]["row_index"] == 0


def test_missing_value_is_not_claimed_false():
    rows = [{"name": "Arun", "department": "AI"}]
    result = analyze_evidence(
        "Arun has a CGPA of 9.1.", rows, ["name", "department"], "college_records"
    )
    assert result["claims"][0]["status"] == "INSUFFICIENT_EVIDENCE"


def test_empty_result_is_insufficient_evidence():
    result = analyze_evidence("Arun has a CGPA of 9.1.", [], ["name", "cgpa"])
    assert result["claims"][0]["status"] == "INSUFFICIENT_EVIDENCE"
