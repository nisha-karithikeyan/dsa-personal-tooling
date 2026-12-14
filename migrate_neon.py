"""Copy local accounts and progress once into an empty hosted database."""
from pathlib import Path
import sqlite3
from dotenv import load_dotenv
from storage import connect, create_schema, database_url

BASE = Path(__file__).resolve().parent
load_dotenv(BASE / ".env")

def main():
    if not database_url():
        raise SystemExit("Set DB_URL or DATABASE_URL in .env first.")
    source = sqlite3.connect((BASE / "instance/arena.sqlite3").as_uri() + "?mode=ro", uri=True)
    target = connect(BASE / "instance")
    try:
        create_schema(target)
        with target:
            target.execute("BEGIN IMMEDIATE")
            tables = ("users", "records", "runs", "interviews")
            if any(target.execute("SELECT count(*) FROM " + table).fetchone()[0] for table in tables):
                raise SystemExit("Destination already contains data. Nothing was copied or overwritten.")
            counts = {}
            for table in tables:
                rows = source.execute("SELECT * FROM " + table).fetchall()
                for row in rows:
                    target.execute("INSERT INTO " + table + " VALUES (" + ",".join("?" for _ in row) + ")", row)
                counts[table] = len(rows)
                assert target.execute("SELECT count(*) FROM " + table).fetchone()[0] == len(rows)
            for name, password in source.execute("SELECT name,password FROM users"):
                assert target.execute("SELECT password FROM users WHERE name=?", (name,)).fetchone()[0] == password
        print("Copied and verified:", counts)
        print("The original SQLite database was not changed. Password hashes were preserved.")
    finally:
        source.close()
        target.close()

if __name__ == "__main__":
    main()
