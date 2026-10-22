"""
Answer Delivery & Grounded Natural Language Summarizer.
Transforms structured SQL result rows and metadata into crisp, human-readable,
fully grounded conversational answers strictly derived from database evidence.
"""

import re
from typing import List, Dict, Any, Optional

def is_monetary_column(col_name: str) -> bool:
    if not col_name:
        return False
    c = col_name.lower()
    monetary_keywords = ["price", "amount", "salary", "budget", "balance", "fee", "cost", "revenue", "bill", "loan", "spent", "volume"]
    non_monetary_keywords = ["count", "id", "pct", "percentage", "rate", "year", "month", "day", "date"]
    return any(k in c for k in monetary_keywords) and not any(k in c for k in non_monetary_keywords)

def format_metric_value(col_name: str, val: Any) -> str:
    if val is None:
        return ""
    if is_monetary_column(col_name) and isinstance(val, (int, float)):
        val_clean = int(val) if float(val).is_integer() else val
        return f"₹{val_clean}"
    return str(val)

class ResultSummarizer:
    @staticmethod
    def generate_summary(
        user_query: str,
        sql_query: str,
        columns: List[str],
        rows: List[Dict[str, Any]],
        intent: Optional[str] = None
    ) -> str:
        """
        Generates a clear natural language answer strictly grounded in query results.
        """
        row_count = len(rows)
        if row_count == 0:
            return "No matching records were found in the database for your query."

        q_low = user_query.lower()

        # Case 1: Single value aggregate (e.g. COUNT(*), AVG(cgpa), SUM(amount))
        if row_count == 1 and len(columns) == 1:
            col_name = columns[0]
            val = rows[0][col_name]
            clean_col = col_name.replace("_", " ").title()
            val_display = format_metric_value(col_name, val)
            return f"The {clean_col} is **{val_display}**."

        # Case 1b: Single row all-metric aggregate summary (e.g. average salary + total count, total revenue + total orders)
        if row_count == 1 and all(isinstance(rows[0].get(c), (int, float)) for c in columns):
            metric_strs = [f"{c.replace('_', ' ').title()}: **{format_metric_value(c, rows[0][c])}**" for c in columns]
            return f"Database metrics: {', '.join(metric_strs)}."

        # Case 2: Specific Single Row with Name & Metric (e.g., "Who has highest attendance?" or "Student details")
        if row_count == 1:
            row = rows[0]
            # Check for doctor specialization / department
            if "name" in row and "specialization" in row and "dept_name" in row:
                fee_str = f" with a consultation fee of ₹{row['consultation_fee']}" if "consultation_fee" in row else ""
                return f"**{row['name']}** is in the **{row['dept_name']}** department ({row['specialization']}){fee_str}."

            # Check for section queries (OS, Java, AIA, RDBMS, ADT, Tutor, Strength, Pass %, Attendance)
            if "section" in row:
                sec_val = row.get("section", "")
                strength_str = f" with a student strength of {row['student_strength']}" if "student_strength" in row else ""

                # Aggregate: pass percentage highest/lowest across sections
                if any(k in q_low for k in ["pass", "pass %", "pass percentage", "passing"]) and "avg_pass_pct" in row:
                    val = int(row['avg_pass_pct']) if isinstance(row['avg_pass_pct'], (int, float)) and float(row['avg_pass_pct']).is_integer() else row['avg_pass_pct']
                    if any(k in q_low for k in ["highest", "top", "best", "max", "maximum", "most", "which"]):
                        return f"Section {sec_val} has the highest pass percentage at {val}%."
                    elif any(k in q_low for k in ["lowest", "bottom", "least", "min", "worst"]):
                        return f"Section {sec_val} has the lowest pass percentage at {val}%."
                    else:
                        return f"The average pass percentage for Section {sec_val} is {val}%."

                # Aggregate: attendance highest/lowest across sections
                if any(k in q_low for k in ["attendance", "attendence"]) and "avg_attendance_pct" in row:
                    val = int(row['avg_attendance_pct']) if isinstance(row['avg_attendance_pct'], (int, float)) and float(row['avg_attendance_pct']).is_integer() else row['avg_attendance_pct']
                    if any(k in q_low for k in ["highest", "top", "best", "max", "maximum", "most", "which"]):
                        return f"Section {sec_val} has the highest attendance at {val}%."
                    elif any(k in q_low for k in ["lowest", "bottom", "least", "min", "worst"]):
                        return f"Section {sec_val} has the lowest attendance at {val}%."
                    else:
                        return f"The average attendance for Section {sec_val} is {val}%."

                # Aggregate: student strength highest across sections
                if any(k in q_low for k in ["highest", "most", "largest", "max"]) and any(k in q_low for k in ["strength", "students", "size"]) and "student_strength" in row:
                    return f"Section {sec_val} has the highest student strength with {row['student_strength']} students."

                # 1. OS Faculty (e.g. "Who is the os faculty of section A?", "Who teaches OS for section C?")
                if re.search(r'\b(?:os|operating\s+system)\b', q_low) and "os_faculty" in row:
                    return f"The OS Faculty for Section {sec_val} is {row['os_faculty']}."

                # 2. JAVA Faculty (e.g. "Who is the java faculty of section B?")
                if re.search(r'\b(?:java)\b', q_low) and "java_faculty" in row:
                    return f"The JAVA Faculty for Section {sec_val} is {row['java_faculty']}."

                # 3. AIA Faculty (e.g. "Who is the AIA faculty of section A?")
                if re.search(r'\b(?:aia)\b', q_low) and "aia_faculty" in row:
                    return f"The AIA Faculty for Section {sec_val} is {row['aia_faculty']}."

                # 4. RDBMS Faculty (e.g. "Who is the rdbms faculty of section A?")
                if re.search(r'\b(?:rdbms|dbms|database)\b', q_low) and "rdbms_faculty" in row:
                    return f"The RDBMS Faculty for Section {sec_val} is {row['rdbms_faculty']}."

                # 5. ADT Faculty (e.g. "Who is the adt faculty of section A?")
                if re.search(r'\b(?:adt|advanced\s+data\s+structures?)\b', q_low) and "adt_faculty" in row:
                    return f"The ADT Faculty for Section {sec_val} is {row['adt_faculty']}."

                # 6. Tutor / Class Advisor (e.g. "Who is the tutor of section A?")
                if any(k in q_low for k in ["tutor", "incharge", "in-charge", "advisor", "class teacher", "class advisor"]) and "tutor_name" in row:
                    return f"Section {sec_val} is assigned to tutor {row['tutor_name']}{strength_str}."

                # 7. Student strength specific (e.g. "What is the student strength of section A?")
                if any(k in q_low for k in ["strength", "how many students", "number of students", "student count", "students count"]) and "student_strength" in row:
                    return f"Section {sec_val} has a student strength of {row['student_strength']} students."

                # 8. Pass percentage specific
                if any(k in q_low for k in ["pass", "pass %", "pass percentage", "passing"]) and "avg_pass_pct" in row:
                    val = int(row['avg_pass_pct']) if isinstance(row['avg_pass_pct'], (int, float)) and float(row['avg_pass_pct']).is_integer() else row['avg_pass_pct']
                    return f"The average pass percentage for Section {sec_val} is {val}%."

                # 9. Attendance specific
                if any(k in q_low for k in ["attendance", "attendence"]) and "avg_attendance_pct" in row:
                    val = int(row['avg_attendance_pct']) if isinstance(row['avg_attendance_pct'], (int, float)) and float(row['avg_attendance_pct']).is_integer() else row['avg_attendance_pct']
                    return f"The average attendance for Section {sec_val} is {val}%."

                # 10. Department specific
                if ("department" in q_low or "dept" in q_low) and "dept_name" in row:
                    return f"Section {sec_val} belongs to the {row['dept_name']} department."

                # 11. General single section fallback
                if "tutor_name" in row:
                    return f"Section {sec_val} is assigned to tutor {row['tutor_name']}{strength_str}."

            # Check for department count
            if "dept_name" in row and ("student_count" in row or "total_students" in row):
                count_val = row.get("student_count", row.get("total_students"))
                return f"**{row['dept_name']}** has **{count_val}** students."

            # Check for highest / top single record
            if ("highest" in q_low or "top" in q_low or "best" in q_low or "who" in q_low) and "name" in row:
                # Prioritize numeric columns or metric columns
                metric_col = next((c for c in columns if c != "name" and not c.endswith("_id") and c != "id" and isinstance(row.get(c), (int, float))), None)
                if not metric_col:
                    metric_col = next((c for c in columns if c != "name" and not c.endswith("_id") and c != "id" and any(k in c.lower() for k in ["attendance", "cgpa", "salary", "amount", "price", "rating", "count", "score", "marks"])), None)
                
                if metric_col:
                    val = row[metric_col]
                    val_str = f"{val}%" if "percentage" in metric_col or "%" in str(val) else format_metric_value(metric_col, val)
                    metric_label = metric_col.replace("_percentage", "").replace("_", " ")
                    return f"**{row['name']}** has the highest {metric_label} at **{val_str}**."

            name_key = next((k for k in ["name", "student_name", "dept_name", "category_name", "product_name"] if k in row), None)
            if name_key:
                details = ", ".join([f"**{k.replace('_', ' ').title()}**: {format_metric_value(k, v)}" for k, v in row.items() if k != name_key and v is not None])
                return f"Details for **{row[name_key]}**: {details}."
            else:
                details = ", ".join([f"**{k.replace('_', ' ').title()}**: {format_metric_value(k, v)}" for k, v in row.items() if v is not None])
                return f"Result: {details}."

        # Case 3: Top N ranking (e.g., Top 5 students with highest CGPA or attendance)
        if ("top" in q_low or "highest" in q_low or "best" in q_low or intent == "Get Top Records") and ("name" in columns):
            metric_col = next((c for c in columns if c != "name" and not c.endswith("_id") and c != "id" and isinstance(rows[0].get(c), (int, float))), None)
            if not metric_col:
                metric_col = next((c for c in columns if c != "name" and not c.endswith("_id") and c != "id" and any(k in c.lower() for k in ["attendance", "cgpa", "salary", "amount", "price", "rating", "count", "score", "marks"])), columns[-1])
            metric_label = metric_col.replace("_percentage", " percentage").replace("_", " ").upper()
            items = []
            for i, r in enumerate(rows, 1):
                name = r.get("name", "Unknown")
                score = r.get(metric_col, "")
                score_str = format_metric_value(metric_col, score)
                items.append(f"{i}. **{name}** ({score_str})")
            
            return f"Here are the top {row_count} records with the highest {metric_label}:\n\n" + "\n".join(items)

        # Case 4: Tutor & Section listings
        if ("tutor" in q_low or "section" in q_low) and "tutor_name" in columns:
            if row_count <= 10:
                items = [f"• Section **{r.get('section', '')}**: **{r.get('tutor_name', '')}**" for r in rows if r.get('tutor_name')]
                return f"Found **{row_count}** tutor records matching your query:\n\n" + "\n".join(items)
            else:
                return f"Found **{row_count}** tutor records matching your query. View full structured records in the interactive database table below."

        # Case 5: Multi-metric Group Aggregations (e.g., departments with student counts and average CGPA)
        if len(columns) >= 2 and any(isinstance(rows[0].get(c), (int, float)) for c in columns[1:]):
            name_candidates = [c for c in columns if "name" in c.lower()]
            text_candidates = [c for c in columns if not c.endswith("_id") and c != "id" and isinstance(rows[0].get(c), str)]
            
            if name_candidates:
                label_col = name_candidates[0]
            elif text_candidates:
                label_col = text_candidates[0]
            else:
                label_col = columns[0]

            metric_cols = [c for c in columns if c != label_col and not c.endswith("_id") and c != "id"]
            if metric_cols and row_count <= 5:
                summary_items = []
                for r in rows:
                    m_strs = [f"{c.replace('_', ' ').title()}: **{format_metric_value(c, r.get(c))}**" for c in metric_cols if r.get(c) is not None]
                    label_val = r.get(label_col, "Record")
                    summary_items.append(f"• **{label_val}** ({', '.join(m_strs)})")
                return f"Breakdown across **{label_col.replace('_', ' ').title()}** ({row_count} records returned):\n\n" + "\n".join(summary_items)
            else:
                return f"Found **{row_count}** records matching your query. View full structured records in the interactive database table below."

        # Case 6: General multi-row summary
        name_col = next((c for c in columns if "name" in c.lower()), None)
        if name_col and row_count <= 4:
            items = [f"• **{r[name_col]}**" for r in rows if r.get(name_col)]
            return f"Found **{row_count}** matching records:\n\n" + "\n".join(items)

        return f"Found **{row_count}** records matching your query. Complete structured records are displayed in the interactive database table below."
