import pytest

from app.core.benchmark import evaluate_labeled_cases


def test_benchmark_metrics_count_confusion_matrix():
    cases = [
        {
            "id": "correct-answer",
            "question": "What is Arun's attendance?",
            "sql": "SELECT name, attendance_percentage FROM students",
            "columns": ["name", "attendance_percentage"],
            "rows": [{"name": "Arun", "attendance_percentage": 96}],
            "answer": "Arun has 96% attendance.",
            "expected_hallucination": False,
        },
        {
            "id": "wrong-number",
            "question": "What is Arun's attendance?",
            "sql": "SELECT name, attendance_percentage FROM students",
            "columns": ["name", "attendance_percentage"],
            "rows": [{"name": "Arun", "attendance_percentage": 96}],
            "answer": "Arun has 42% attendance.",
            "expected_hallucination": True,
        },
    ]

    result = evaluate_labeled_cases(cases)

    assert result["sample_size"] == 2
    assert result["positive_class"] == "hallucination_detected"
    assert result["confusion_matrix"]["true_positive"] == 1
    assert result["confusion_matrix"]["false_negative"] == 0
    assert result["metrics"]["recall"] == 1.0
    assert len(result["results"]) == 2


def test_benchmark_requires_at_least_one_case():
    with pytest.raises(ValueError):
        evaluate_labeled_cases([])
