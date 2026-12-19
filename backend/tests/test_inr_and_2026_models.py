"""
Comprehensive test suite verifying:
1. 2026 flagship models and INR pricing in ecommerce_store
2. INR currency localization (₹ / Rs / INR) in Summarizer and AnswerVerifier
3. Robust number stripping and 100/100 verification reliability
4. Updated 2026 dates and order amounts
"""

import pytest
import sqlite3
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.core.database_manager import db_manager
from app.core.offline_engine import OfflineNLEngine
from app.core.summarizer import ResultSummarizer
from app.core.answer_verifier import AnswerVerifier
from app.api.routes_hallucination import BENCHMARK_SCENARIOS

def test_ecommerce_2026_products_in_db():
    schema = db_manager.introspect_schema("ecommerce_store")
    res = db_manager.execute_query("ecommerce_store", "SELECT product_id, name, price, stock_quantity, rating FROM products ORDER BY price DESC;")
    rows = res["rows"]
    assert len(rows) == 11
    
    # Verify top products
    top_p = rows[0]
    assert top_p["name"] == "MacBook Pro M5 Max (2026)"
    assert top_p["price"] == 249900.0
    assert top_p["rating"] == 4.9

    second_p = rows[1]
    assert second_p["name"] == "Dell XPS 16 OLED (2026)"
    assert second_p["price"] == 189990.0

    product_names = [r["name"] for r in rows]
    assert "Samsung Galaxy S26 Ultra 5G" in product_names
    assert "iPhone 18 Pro Max (2026)" in product_names
    assert "Google Pixel 11 Pro XL" in product_names
    assert "iPhone 18 (2026)" in product_names
    assert "Xiaomi 16 Ultra 5G" in product_names
    assert "OnePlus 15 Pro 5G" in product_names
    assert "Vivo X200 Pro+ (2026)" in product_names
    assert "iPad Pro M5 OLED" in product_names
    assert "Sony WH-1000XM6 Headphones" in product_names

def test_ecommerce_2026_orders_and_customers():
    res_orders = db_manager.execute_query("ecommerce_store", "SELECT order_id, order_date, total_amount FROM orders;")
    orders = res_orders["rows"]
    assert len(orders) >= 6
    for o in orders:
        assert o["order_date"].startswith("2026-")
        assert o["total_amount"] >= 30000.0  # INR prices

    res_cust = db_manager.execute_query("ecommerce_store", "SELECT customer_id, name, city, total_spent FROM customers;")
    customers = res_cust["rows"]
    assert len(customers) >= 6
    for c in customers:
        assert c["total_spent"] >= 70000.0

def test_rupee_formatting_in_summarizer():
    rows = [
        {"name": "MacBook Pro M5 Max (2026)", "price": 249900.0, "stock_quantity": 25, "rating": 4.9},
        {"name": "Dell XPS 16 OLED (2026)", "price": 189990.0, "stock_quantity": 20, "rating": 4.7}
    ]
    cols = ["name", "price", "stock_quantity", "rating"]
    summary = ResultSummarizer.generate_summary(
        user_query="What are the top 2 most expensive products?",
        sql_query="SELECT name, price FROM products ORDER BY price DESC LIMIT 2;",
        columns=cols,
        rows=rows,
        intent="Get Top Products"
    )
    assert "₹249900" in summary or "₹249900.0" in summary
    assert "₹189990" in summary or "₹189990.0" in summary

def test_answer_verifier_strips_rupee_and_commas():
    # Number extractor strips ₹, Rs., Rs, INR, $, and commas
    assert AnswerVerifier._extract_numbers("Price is ₹249900") == [249900.0]
    assert AnswerVerifier._extract_numbers("Price is ₹2,49,900") == [249900.0]
    assert AnswerVerifier._extract_numbers("Amount: Rs. 1,59,900.00") == [159900.0]
    assert AnswerVerifier._extract_numbers("INR 139999 paid") == [139999.0]
    assert AnswerVerifier._extract_numbers("$34990") == [34990.0]

def test_grounding_verification_100_percent():
    rows = [
        {"name": "MacBook Pro M5 Max (2026)", "price": 249900.0},
        {"name": "Samsung Galaxy S26 Ultra 5G", "price": 139999.0}
    ]
    cols = ["name", "price"]
    trusted_answer = "Here are the top products:\n1. **MacBook Pro M5 Max (2026)** (₹2,49,900)\n2. **Samsung Galaxy S26 Ultra 5G** (₹139999)"
    v = AnswerVerifier.verify_answer(
        user_query="What are the top products?",
        sql_query="SELECT name, price FROM products LIMIT 2;",
        columns=cols,
        rows=rows,
        row_count=2,
        generated_answer=trusted_answer,
        database_id="ecommerce_store"
    )
    assert v["grounded"] is True
    assert v["reliability_score"] == 100
    assert v["status"] == "VERIFIED"

def test_hallucination_benchmarks_2026():
    sc = next((s for s in BENCHMARK_SCENARIOS if s["id"] == "speculative_correlation"), None)
    assert sc is not None
    assert "MacBook Pro M5 Max (2026)" in sc["hallucinated_answer"]
    assert "₹249900" in sc["hallucinated_answer"]

@pytest.mark.anyio
async def test_api_query_ecommerce_inr_trusted():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.post("/api/query", json={
            "database_id": "ecommerce_store",
            "question": "What are the top 5 most expensive products?",
            "provider": "offline"
        })
        assert res.status_code == 200
        data = res.json()
        assert data["is_safe"] is True
        assert data["verification"]["status"] == "VERIFIED"
        assert data["verification"]["reliability_score"] == 100
        assert "₹249900" in data["natural_answer"]
