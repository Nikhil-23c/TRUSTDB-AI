"""Reproducible evaluation helpers for labelled hallucination test cases.

Metrics are calculated from supplied ground-truth labels and verifier predictions.
They are not model probabilities and are only as representative as the test set.
"""
from statistics import mean, median
from typing import Any, Dict, List

from app.core.answer_verifier import AnswerVerifier


def evaluate_labeled_cases(cases: List[Dict[str, Any]]) -> Dict[str, Any]:
    if not cases:
        raise ValueError("At least one labelled benchmark case is required.")

    tp = fp = tn = fn = 0
    latencies: List[float] = []
    results: List[Dict[str, Any]] = []

    for index, case in enumerate(cases):
        expected = bool(case["expected_hallucination"])
        verification = AnswerVerifier.verify_answer(
            user_query=case["question"],
            sql_query=case.get("sql", ""),
            columns=case.get("columns", []),
            rows=case.get("rows", []),
            row_count=len(case.get("rows", [])),
            generated_answer=case["answer"],
        )
        predicted = not bool(verification.get("grounded", False))
        latency = float(verification.get("verification_latency_ms", 0.0))
        latencies.append(latency)

        if expected and predicted:
            tp += 1
        elif not expected and predicted:
            fp += 1
        elif not expected and not predicted:
            tn += 1
        else:
            fn += 1

        results.append({
            "id": case.get("id", f"case_{index + 1}"),
            "expected_hallucination": expected,
            "predicted_hallucination": predicted,
            "correct": expected == predicted,
            "status": verification.get("status"),
            "reliability_score": verification.get("reliability_score"),
            "reason": verification.get("reason"),
            "latency_ms": latency,
        })

    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    specificity = tn / (tn + fp) if tn + fp else 0.0
    f1 = (2 * precision * recall / (precision + recall)) if precision + recall else 0.0
    accuracy = (tp + tn) / len(cases)

    return {
        "measurement_status": "MEASURED_ON_SUPPLIED_LABELLED_CASES",
        "sample_size": len(cases),
        "positive_class": "hallucination_detected",
        "confusion_matrix": {
            "true_positive": tp,
            "false_positive": fp,
            "true_negative": tn,
            "false_negative": fn,
        },
        "metrics": {
            "accuracy": round(accuracy, 4),
            "precision": round(precision, 4),
            "recall": round(recall, 4),
            "f1": round(f1, 4),
            "specificity": round(specificity, 4),
            "false_positive_rate": round(1 - specificity, 4),
            "false_negative_rate": round(1 - recall, 4),
            "mean_latency_ms": round(mean(latencies), 3),
            "median_latency_ms": round(median(latencies), 3),
        },
        "results": results,
        "interpretation": (
            "Metrics describe only the supplied labelled cases. They are not "
            "a guarantee of real-world accuracy or calibrated probabilities."
        ),
    }
