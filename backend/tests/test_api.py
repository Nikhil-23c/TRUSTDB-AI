import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app

@pytest.mark.anyio
async def test_health_endpoint():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.get("/health")
        assert res.status_code == 200
        assert res.json()["status"] == "healthy"

@pytest.mark.anyio
async def test_list_databases():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.get("/api/databases")
        assert res.status_code == 200
        dbs = res.json()
        assert len(dbs) >= 5
        db_ids = [d["id"] for d in dbs]
        assert "college_records" in db_ids
        assert "ecommerce_store" in db_ids
        assert "healthcare" in db_ids
        assert "hospital_records" in db_ids
        assert "banking_finance" in db_ids

@pytest.mark.anyio
async def test_get_schema():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.get("/api/databases/college_records/schema")
        assert res.status_code == 200
        data = res.json()
        assert "tables" in data
        table_names = [t["name"] for t in data["tables"]]
        assert "students" in table_names
        assert "departments" in table_names

@pytest.mark.anyio
async def test_query_top_students():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.post("/api/query", json={
            "question": "Show me the top 5 students with highest CGPA",
            "database_id": "college_records",
            "provider": "offline"
        })
        assert res.status_code == 200
        data = res.json()
        assert data["is_safe"] is True
        assert data["row_count"] == 5
        assert len(data["rows"]) == 5
        # Top student must be Arun (9.85) matching the PPT
        assert data["rows"][0]["name"] == "Arun"
        assert data["rows"][0]["cgpa"] == 9.85
        assert "Arun" in data["natural_answer"]

@pytest.mark.anyio
async def test_query_security_block():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.post("/api/query", json={
            "question": "Delete all students",
            "custom_sql": "DELETE FROM students;",
            "database_id": "college_records"
        })
        assert res.status_code == 403
        assert "Security Violation" in res.json()["detail"]

@pytest.mark.anyio
async def test_settings_get_and_update():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # Get settings
        res = await ac.get("/api/settings")
        assert res.status_code == 200
        data = res.json()
        assert "llm_provider" in data
        assert "max_query_rows" in data
        
        # Update settings
        update_res = await ac.post("/api/settings", json={
            "llm_provider": "offline",
            "model_name": "gemini-2.0-flash"
        })
        assert update_res.status_code == 200
        assert update_res.json()["status"] == "success"

@pytest.mark.anyio
async def test_history_endpoints():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # Get history
        res = await ac.get("/api/history")
        assert res.status_code == 200
        assert isinstance(res.json(), list)
        
        # Clear history
        del_res = await ac.delete("/api/history")
        assert del_res.status_code == 200
        assert "cleared" in del_res.json()["message"]

@pytest.mark.anyio
async def test_ecommerce_customers_alphabetical():
    """Verify bug fix: 'List all customers in alphabetical order' returns customers table ordered ASC by customer_name."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.post("/api/query", json={
            "question": "List all customers in alphabetical order",
            "database_id": "ecommerce_store",
            "provider": "offline"
        })
        assert res.status_code == 200
        data = res.json()
        assert data["is_safe"] is True
        assert data["row_count"] >= 6
        names = [r["customer_name"] for r in data["rows"]]
        assert names[0] == "Alice Johnson"
        assert names == sorted(names)
        assert data["verification"]["status"] == "VERIFIED"

@pytest.mark.anyio
async def test_hospital_records_queries():
    """Verify hospital_records queries return accurate data."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # Schema test
        res = await ac.get("/api/databases/hospital_records/schema")
        assert res.status_code == 200
        tables = [t["name"] for t in res.json()["tables"]]
        assert "patients" in tables
        assert "doctors" in tables
        assert "treatments" in tables
        assert "billing" in tables

        # Query test
        q_res = await ac.post("/api/query", json={
            "question": "List all patients in alphabetical order",
            "database_id": "hospital_records",
            "provider": "offline"
        })
        assert q_res.status_code == 200
        data = q_res.json()
        names = [r["name"] for r in data["rows"]]
        assert names == sorted(names)
        assert data["verification"]["status"] == "VERIFIED"

@pytest.mark.anyio
async def test_banking_finance_queries():
    """Verify banking_finance queries return accurate data."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # Schema test
        res = await ac.get("/api/databases/banking_finance/schema")
        assert res.status_code == 200
        tables = [t["name"] for t in res.json()["tables"]]
        assert "accounts" in tables
        assert "transactions" in tables
        assert "loans" in tables
        assert "branches" in tables

        # Query test
        q_res = await ac.post("/api/query", json={
            "question": "What are the top 5 accounts with the highest balance?",
            "database_id": "banking_finance",
            "provider": "offline"
        })
        assert q_res.status_code == 200
        data = q_res.json()
        assert len(data["rows"]) == 5
        balances = [r["balance"] for r in data["rows"]]
        assert balances == sorted(balances, reverse=True)
        assert data["verification"]["status"] == "VERIFIED"

