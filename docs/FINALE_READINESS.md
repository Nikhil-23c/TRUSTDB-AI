# TRUSTDB-AI — Finale Readiness & Evaluation Plan

## Product promise

TRUSTDB-AI converts natural-language questions into database queries and checks the generated answer against the rows returned by the database. It should communicate uncertainty instead of claiming that every answer is correct.

## Important engineering changes in this branch

- Claim-level statements that pass only coarse checks are labelled **UNVERIFIED**, not automatically **GROUNDED**.
- An answer containing an unverified claim is downgraded to **NEEDS REVIEW** (maximum score 75) unless a stronger failure already applies.
- Hallucination risk is recalculated after the optional semantic audit changes the reliability score.
- Telemetry no longer displays invented prevention/precision percentages. It reports that accuracy is not measured until labelled benchmark runs are performed.
- The pipeline no longer claims that application-level SQL checks prove 100% read-only safety.

## Before presenting to judges

### 1. Build a labelled benchmark

Create at least 100 test cases. Keep the expected label separate from the verifier output.

Suggested categories:
- Correct answer with exact values and names.
- Wrong number that exists elsewhere in the result rows (subject/value swap).
- Correct entity with the wrong attribute.
- Invented entity.
- Unsupported superlative or causal statement.
- Wrong COUNT, SUM, AVG, MIN, or MAX.
- Empty-result query with a fabricated answer.
- Correct answer with irrelevant extra claims.
- SQL generation errors and ambiguous user questions.
- SQL security cases: multiple statements, DML/DDL, oversized result requests, and unauthorized tables.

For each case record: question, SQL, database rows, candidate answer, expected label, actual label, category, latency, and notes.

### 2. Report honest metrics

Use a labelled test set and report:
- Precision = TP / (TP + FP)
- Recall = TP / (TP + FN)
- F1 = 2 × precision × recall / (precision + recall)
- False-positive rate and false-negative rate.
- Median and p95 verification latency.
- Number of cases, category breakdown, and test date.

Define positive as “hallucination detected” before calculating these metrics. Show the confusion matrix. Do not describe the reliability score as a calibrated probability unless calibration has been tested.

### 3. Add a subject–attribute–value demonstration

Use a tiny fixture such as:

| Student | Attendance |
|---|---:|
| Arun | 96% |
| Divya | 84% |

Demonstrate:
- Grounded: “Arun has 96% attendance.”
- Mutated value: “Arun has 84% attendance.”
- Swapped attribution: “Divya has 96% attendance.”
- Unsupported claim: “Arun is the best student in the college.”

The swapped-attribution example is important: a number and a name can both exist in the result while their relationship is false. The current coarse number/entity checks are not sufficient to prove that relationship. Treat this as a known limitation until a subject–attribute–value evidence matcher is implemented and tested.

### 4. Security hardening

- Run queries using a database account with SELECT-only permissions.
- Apply table and column allowlists.
- Enforce statement timeout, row limit, and resource limits at the database layer.
- Use dialect-aware parsing/AST validation rather than relying only on keyword scanning.
- Keep candidate-answer simulation and test endpoints disabled or authenticated in production.
- Test that unauthorized tables and destructive statements are rejected.

### 5. Finale demo flow (about 4 minutes)

1. Ask a normal natural-language question and show generated SQL plus returned rows.
2. Show the answer with its evidence.
3. Submit a deliberately wrong candidate answer and show the exact reason it is flagged.
4. Show the subject/value swap case to explain why claim-level attribution matters.
5. Open the benchmark dashboard and show measured metrics only. If metrics are not ready, state that clearly and show the test cases instead.

## Known limitations to disclose

- Coarse number/entity matching does not establish that a value belongs to the correct subject or attribute.
- The semantic auditor is optional and can fail; a failed external audit must not be presented as a successful verification.
- Curated scenarios are useful regression tests, but they are not a statistically representative benchmark.
- Application-level SQL validation is not a replacement for database permissions and resource controls.

## Definition of done

- [ ] Backend tests pass.
- [ ] All benchmark cases have reviewed expected labels.
- [ ] Metrics are computed from the labelled run, not hardcoded.
- [ ] Subject/value swap test is included.
- [ ] Production DB credentials are read-only.
- [ ] Test/simulation endpoints are protected.
- [ ] Demo is rehearsed on the exact deployment and backup dataset.
- [ ] Team can explain limitations and metric definitions.
