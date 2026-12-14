"""Small SQL adapter for local SQLite and hosted PostgreSQL."""
import os
import sqlite3
from pathlib import Path

SCHEMA = """
CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY,password TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS config(k TEXT PRIMARY KEY,v TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS records(name TEXT,entry INTEGER,data TEXT,PRIMARY KEY(name,entry));
CREATE TABLE IF NOT EXISTS attempts(ip TEXT,at DOUBLE PRECISION);
CREATE TABLE IF NOT EXISTS interviews(id TEXT PRIMARY KEY,name TEXT NOT NULL,company TEXT NOT NULL,role TEXT NOT NULL,day TEXT NOT NULL,target INTEGER NOT NULL,pinned INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS runs(name TEXT,entry INTEGER,day TEXT,passed INTEGER);
"""

def database_url():
    return os.getenv("DATABASE_URL") or os.getenv("DB_URL") or ""

class Connection:
    def __init__(self, raw, postgres):
        self.raw, self.postgres, self.transaction = raw, postgres, None
    def execute(self, sql, parameters=()):
        if self.postgres:
            if sql == "BEGIN IMMEDIATE":
                # Serialize this tiny private workspace's read-modify-write operations.
                return self.raw.execute("SELECT pg_advisory_xact_lock(7318913)")
            sql = sql.replace("?", "%s")
        parameters = tuple(int(p) if isinstance(p, bool) else p for p in parameters)
        return self.raw.execute(sql, parameters)
    def __enter__(self):
        if self.postgres:
            self.transaction = self.raw.transaction()
            self.transaction.__enter__()
        else:
            self.raw.__enter__()
        return self
    def __exit__(self, *args):
        if self.postgres:
            return self.transaction.__exit__(*args)
        return self.raw.__exit__(*args)
    def close(self):
        self.raw.close()

def connect(data):
    url = database_url()
    if url:
        import psycopg
        return Connection(psycopg.connect(url, autocommit=True, connect_timeout=15, prepare_threshold=None), True)
    if os.getenv("VERCEL"):
        raise RuntimeError("Set DATABASE_URL or DB_URL to your Neon connection string before deploying.")
    Path(data).mkdir(parents=True, exist_ok=True)
    return Connection(sqlite3.connect(Path(data) / "arena.sqlite3", timeout=10), False)

def create_schema(db):
    with db:
        db.execute("BEGIN IMMEDIATE")
        for statement in SCHEMA.split(";"):
            if statement.strip():
                db.execute(statement)
