import sqlite3

import pytest
from sqlalchemy import text

from app.core.database_manager import DatabaseManager


def test_sqlite_engine_enforces_query_only(tmp_path):
    db_path = tmp_path / "readonly.db"
    with sqlite3.connect(db_path) as connection:
        connection.execute("CREATE TABLE sample (id INTEGER PRIMARY KEY, value TEXT)")
        connection.execute("INSERT INTO sample (value) VALUES ('safe')")

    manager = DatabaseManager()
    manager.register_custom_sqlite(
        db_id="readonly_test",
        name="Read-only test",
        file_path=str(db_path),
    )

    engine = manager.get_engine("readonly_test")
    with engine.connect() as connection:
        assert connection.execute(text("SELECT value FROM sample")).scalar_one() == "safe"
        with pytest.raises(Exception):
            connection.execute(text("UPDATE sample SET value = 'changed' WHERE id = 1"))
    engine.dispose()

    with sqlite3.connect(db_path) as connection:
        value = connection.execute("SELECT value FROM sample").fetchone()[0]
    assert value == "safe"
