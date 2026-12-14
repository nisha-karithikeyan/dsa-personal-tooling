"""Three-account DSA practice workspace. Run python app.py init, then python app.py."""
import argparse
import getpass
import json
import os
import secrets
import time
from tutor import reply, configured
from datetime import date, timedelta, datetime, timezone
from pathlib import Path

from flask import Flask, abort, g, jsonify, render_template, request, session
from werkzeug.security import check_password_hash, generate_password_hash

BASE = Path(__file__).resolve().parent
DATA = Path(os.getenv("ARENA_DATA", BASE / "instance"))
from storage import connect as storage_connect, create_schema
app = Flask(__name__)
app.config.update(MAX_CONTENT_LENGTH=128000, SESSION_COOKIE_HTTPONLY=True,
                  SESSION_COOKIE_SAMESITE="Strict", SESSION_COOKIE_SECURE=os.getenv("ARENA_HTTPS") == "1",
                  PERMANENT_SESSION_LIFETIME=timedelta(days=7))
road = json.loads((BASE / "roadmap.json").read_text(encoding="utf8"))


def app_today():
    return datetime.now(timezone(timedelta(hours=5, minutes=30))).date()

def connect():
    return storage_connect(DATA)

db = connect()
create_schema(db)
with db:
    db.execute("INSERT INTO config VALUES ('secret',?) ON CONFLICT(k) DO NOTHING", (secrets.token_hex(32),))
    app.secret_key = db.execute("SELECT v FROM config WHERE k='secret'").fetchone()[0]
db.close()

def database():
    if "db" not in g:
        g.db = connect()
    return g.db

@app.teardown_appcontext
def close(_):
    if "db" in g:
        g.db.close()

@app.before_request
def guard():
    if request.method == "POST":
        if not request.is_json or request.headers.get("X-Arena") != "1":
            abort(403)
    if request.path.startswith("/api/") and request.path != "/api/login" and not session.get("name"):
        abort(401)

@app.after_request
def headers(response):
    response.headers.update({"X-Content-Type-Options":"nosniff","X-Frame-Options":"SAMEORIGIN",
                             "Referrer-Policy":"no-referrer","Cache-Control":"no-store"})
    return response

@app.get("/sw.js")
def service_worker():
    return app.send_static_file("sw.js")

@app.get("/")
def home():
    return render_template("index.html", name=session.get("name"))

@app.post("/api/login")
def login():
    data = request.get_json()
    name = str(data.get("name","")).strip()
    db = database()
    with db:
        db.execute("DELETE FROM attempts WHERE at < ?", (time.time()-300,))
        if db.execute("SELECT count(*) FROM attempts WHERE ip=?", (request.remote_addr,)).fetchone()[0] >= 20:
            return jsonify(error="Too many attempts. Try again in five minutes."),429
        db.execute("INSERT INTO attempts VALUES (?,?)", (request.remote_addr,time.time()))
    row = db.execute("SELECT password FROM users WHERE name=?", (name,)).fetchone()
    if not row or not check_password_hash(row[0], str(data.get("password",""))):
        return jsonify(error="Check your username and password."),401
    session.clear()
    session.update(name=name)
    session.permanent=True
    return jsonify(ok=True)

@app.post("/api/logout")
def logout():
    session.clear()
    return jsonify(ok=True)

@app.get("/api/workspace")
def workspace():
    db=database()
    name=session["name"]
    records={}
    scores={r[0]:0 for r in db.execute("SELECT name FROM users ORDER BY name")}
    for user,entry,raw in db.execute("SELECT name,entry,data FROM records"):
        state=json.loads(raw)
        if user==name:
            records[entry]=state
        if state.get("done"):
            scores[user]+=1
    runs=db.execute("SELECT day,count(*),sum(passed) FROM runs WHERE name=? GROUP BY day ORDER BY day",(name,)).fetchall()
    return jsonify(road=road, records=records, scores=scores, runs=runs, name=name, model=configured())

@app.post("/api/entry/<int:entry>")
def update(entry):
    if not 1 <= entry <= len(road):
        abort(404)
    patch=request.get_json()
    for key,value in patch.items():
        if key in ("done","bookmark"):
            if type(value) is not bool: abort(400)
        elif key in ("code","cases","insight","due","confidence"):
            if not isinstance(value,str) or len(value)>40000: abort(400)
            if key=="confidence" and value not in ("","Learning","Practising","Confident"): abort(400)
            if key=="due" and value:
                try: date.fromisoformat(value)
                except ValueError: abort(400)
        else: abort(400)
    db=database()
    ident=(session["name"],entry)
    with db:
        db.execute("BEGIN IMMEDIATE")
        row=db.execute("SELECT data FROM records WHERE name=? AND entry=?",ident).fetchone()
        state=json.loads(row[0]) if row else {}
        if "done" in patch and patch["done"]!=state.get("done",False):
            state["completed"]=app_today().isoformat() if patch["done"] else ""
        state.update(patch)
        db.execute("INSERT INTO records VALUES (?,?,?) ON CONFLICT(name,entry) DO UPDATE SET data=excluded.data",(*ident,json.dumps(state)))
    return jsonify(state)

@app.post("/api/run/<int:entry>")
def log_run(entry):
    if not 1<=entry<=len(road) or type(request.json.get("passed")) is not bool: abort(400)
    with database() as db:
        db.execute("INSERT INTO runs VALUES (?,?,?,?)",(session["name"],entry,app_today().isoformat(),request.json["passed"]))
    return jsonify(ok=True)

@app.post("/api/tutor/<int:entry>")
def tutor(entry):
    if not 1<=entry<=len(road): abort(404)
    messages=request.json.get("messages")
    if not isinstance(messages,list) or not messages or any(not isinstance(m,dict) or m.get("role") not in ("user","assistant") or not isinstance(m.get("content"),str) for m in messages): abort(400)
    context = {}
    for field, limit in (("code", 40000), ("cases", 40000), ("output", 8000)):
        value = request.json.get(field, "")
        if not isinstance(value, str) or len(value) > limit:
            return jsonify(error=f"Shorten {field} before sending it to the tutor."), 400
        context[field] = value
    context["cases"] = json.dumps([[p["sampleInput"], p["sampleOutput"]] for p in road[entry-1]["practice"]])
    return reply(road[entry-1], messages[-8:], context)

@app.get("/api/account")
def account_summary():
    from account import metrics
    db = database()
    name = session["name"]
    records = {entry: json.loads(raw) for entry, raw in db.execute(
        "SELECT entry,data FROM records WHERE name=?", (name,))}
    run_days = [r[0] for r in db.execute("SELECT DISTINCT day FROM runs WHERE name=?", (name,))]
    interviews = [dict(zip(("id","company","role","date","target","pinned"), r)) for r in db.execute(
        "SELECT id,company,role,day,target,pinned FROM interviews WHERE name=? ORDER BY day,id", (name,))]
    today = app_today()
    return jsonify(name=name, today=today.isoformat(), interviews=interviews,
                   **metrics(records, run_days, interviews, today, len(road)))


@app.post("/api/account/interviews")
def save_interview():
    data = request.get_json()
    if not isinstance(data, dict):
        abort(400)
    company, role, day = (data.get(k, "") for k in ("company", "role", "date"))
    target, pinned, identifier = data.get("target"), data.get("pinned", False), data.get("id")
    if not isinstance(company, str) or not 1 <= len(company.strip()) <= 80:
        return jsonify(error="Enter a company name of up to 80 characters."), 400
    if not isinstance(role, str) or len(role) > 100 or type(target) is not int or not 1 <= target <= len(road):
        return jsonify(error="Choose a target between 1 and 348 entries and a role under 100 characters."), 400
    if type(pinned) is not bool or (identifier is not None and not isinstance(identifier, str)):
        abort(400)
    try:
        parsed = date.fromisoformat(day)
        if parsed.isoformat() != day or not date(2000,1,1) <= parsed <= date(2100,12,31):
            raise ValueError()
    except (TypeError, ValueError):
        return jsonify(error="Enter a valid interview date."), 400
    db = database()
    name = session["name"]
    with db:
        db.execute("BEGIN IMMEDIATE")
        if identifier:
            if not db.execute("SELECT 1 FROM interviews WHERE name=? AND id=?", (name,identifier)).fetchone():
                abort(404)
        else:
            if db.execute("SELECT count(*) FROM interviews WHERE name=?", (name,)).fetchone()[0] >= 20:
                return jsonify(error="You can save up to 20 interview targets."), 400
            identifier = secrets.token_hex(16)
        if pinned:
            db.execute("UPDATE interviews SET pinned=0 WHERE name=?", (name,))
        db.execute("INSERT INTO interviews VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET company=excluded.company,role=excluded.role,day=excluded.day,target=excluded.target,pinned=excluded.pinned",
                   (identifier,name,company.strip(),role.strip(),day,target,pinned))
    return jsonify(ok=True)


@app.post("/api/account/interviews/<identifier>/remove")
def remove_interview(identifier):
    with database() as db:
        deleted = db.execute("DELETE FROM interviews WHERE id=? AND name=?", (identifier,session["name"])).rowcount
        if not deleted:
            abort(404)
    return jsonify(ok=True)



def initialize():
    with connect() as db:
        if db.execute("SELECT count(*) FROM users").fetchone()[0]:
            raise SystemExit("The three accounts already exist.")
        for i in range(1,4):
            name=input(f"Username for member {i}: ").strip()
            password=getpass.getpass("Password (at least 10 characters): ")
            if not 1<=len(name)<=40 or len(password)<10:
                raise SystemExit("Use a distinct username and a password of at least 10 characters. Setup rolled back.")
            db.execute("INSERT INTO users VALUES (?,?)",(name,generate_password_hash(password)))

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("action",nargs="?",choices=["init","serve"],default="serve")
    args=parser.parse_args()
    if args.action=="init": initialize()
    else:
        from waitress import serve
        with connect() as db:
            if db.execute("SELECT count(*) FROM users").fetchone()[0]<3:
                raise SystemExit("Run python app.py init first.")
        host=os.getenv("ARENA_HOST","127.0.0.1")
        port=int(os.getenv("ARENA_PORT","8080"))
        print(f"DUDE'S DSA listening at http://{host}:{port}",flush=True)
        serve(app,host=host,port=port)

