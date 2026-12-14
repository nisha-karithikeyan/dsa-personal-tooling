<div align="center">

# 🟢 DUDE'S DSA

### A self-hosted DSA practice workspace — code, run, and master 348 problems in the browser

**A 12-month LeetCode roadmap, an in-browser Python sandbox, a radial mind-map, an AI tutor, and interview-pace analytics — all in one Flask app.**

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-000000?style=for-the-badge&logo=flask&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-07405E?style=for-the-badge&logo=sqlite&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![PWA](https://img.shields.io/badge/PWA-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)
![Android](https://img.shields.io/badge/Android-3DDC84?style=for-the-badge&logo=android&logoColor=white)

</div>

---

## 📖 Overview

**DUDE'S DSA** is a full-stack practice platform built to make a year-long LeetCode grind structured, measurable, and friction-free. Instead of juggling a spreadsheet, a code editor, and a browser, everything lives in one place: a curated roadmap, a sandboxed Python runner, visual topic exploration, an AI tutor, and per-user progress analytics that project whether you'll be interview-ready in time.

The catalog contains **348 scheduled entries across 12 months and 23 topics**, covering **292 distinct LeetCode problems**. Every entry ships with an independently written problem statement, constraints, sample input/output, and deterministic test cases — so you can solve, run, and verify without leaving the page.

<div align="center">

![Problem library](linkedin-screenshots/01-library.png)

*The problem library — 348 entries, searchable by name or LeetCode ID, filterable by month and topic.*

</div>

---

## ✨ Key Features

### 🧩 Curated 12-Month Roadmap
348 practice entries organized **roadmap → month → topic → problem**, spanning arrays, hashing, two pointers, linked lists, stacks, queues, trees, graphs, dynamic programming, backtracking, greedy, tries, string matching, and more. Each entry carries difficulty, priority, and its original LeetCode link.

### 💻 In-Browser Python Sandbox
Write and run Python directly in the browser — **no backend execution, no setup**. Each run spins up a fresh Web Worker inside an **opaque-origin sandbox** with network access blocked, a 4-second deadline, and bounded output. Powered by the bundled **Skulpt** interpreter, so nothing you write ever touches the server.

<div align="center">

![Python workspace](linkedin-screenshots/03-python-workspace.png)

*Solve beside the problem: an original statement, constraints, a full-featured editor, and sample test cases with expected output.*

</div>

### ✅ Deterministic Test Cases
Problems use a clean **JSON in / JSON out** contract. Results are compared *structurally* — whitespace and object-key order are ignored, floats use a `1e-7` tolerance, and valid alternative answers (e.g. *Reorganize String*) are accepted. Click **Run tests** to check your solution against the bundled samples instantly.

### 🧠 Radial Mind-Map
An interactive, zoomable **radial graph** of the entire roadmap. Drag to pan, scroll to zoom, click a branch to focus, and hover to highlight the path to any node. Completed problems turn green. Fully keyboard- and touch-accessible, with button fallbacks for every node.

<div align="center">

![Mind map](linkedin-screenshots/02-roadmap.png)

*The radial mind-map — explore all 12 months and 23 topics, and jump straight into any problem.*

</div>

### 🤖 AI Tutor
An optional, provider-agnostic AI tutor that sees your current question, code, test cases, and output — and explains the *why*, not just the answer. Works with any OpenAI-compatible chat-completions endpoint (e.g. **Google Gemini**). Credentials stay server-side and are never exposed to the browser. Replies render as sanitized Markdown with syntax-highlighted code blocks.

<div align="center">

<img src="linkedin-screenshots/04-mobile-tutor.png" width="320" alt="Mobile AI tutor"/>

*The AI tutor on mobile — context-aware, with targeted hints instead of spoilers.*

</div>

### 📊 Interview-Pace Analytics
A private per-user planner. Add target companies, roles, and interview dates, then the app computes:
- **Estimated pace** — completions over the last 14 days
- **Required pace** — remaining problems ÷ days until the interview
- **Projected ready date** — assuming your recent pace holds
- **Practice streaks** and a completion **leaderboard** across accounts

### 📱 Installable PWA + Android Client
A responsive, installable Progressive Web App with a service worker and offline reconnect screen, plus a native **Android WebView client**. Bottom navigation on phones, full layout on desktop — one Flask server, one SQLite database.

### 🎨 Polished UX
Dark mode by default (black / green / orange theme) with a one-tap light switch persisted per browser, a custom **CodeMirror 6** editor (syntax highlighting, line numbers, 4-space auto-indent, Tab/Shift+Tab, touch indent buttons), and locally bundled Inter fonts.

---

## 🛠️ Tech Stack

| Layer | Technologies |
|-------|-------------|
| **Backend** | Python 3.11+, Flask, Waitress (WSGI) |
| **Database** | SQLite (local) · Neon Postgres (migration path) |
| **Frontend** | Vanilla JS, CodeMirror 6, custom radial-graph renderer |
| **In-browser runtime** | Skulpt (sandboxed Python), Web Workers |
| **Markdown** | marked + DOMPurify (sanitized rendering) |
| **Build** | esbuild (editor & markdown bundles) |
| **AI Tutor** | OpenAI-compatible chat-completions adapter (Gemini-ready) |
| **Delivery** | PWA (service worker) · Android WebView client · Vercel config |
| **Security** | Werkzeug password hashing, login rate-limiting, CSRF-style request guard, strict security headers, sandboxed code execution |

---

## 🏗️ Architecture

```
├── app.py            # Auth, SQLite storage, HTTP API, request guards & security headers
├── storage.py        # Database connection & schema
├── account.py        # Interview-pace & streak calculations
├── tutor.py          # Provider-agnostic AI tutor adapter
├── roadmap.json      # 348 ordered entries: problems, constraints, samples, LC links
├── migrate_neon.py   # SQLite → Neon Postgres migration
├── templates/
│   └── index.html    # Single responsive app shell
├── static/
│   ├── app.js        # App logic & API client
│   ├── map.js        # Radial mind-map renderer
│   ├── editor.js     # Bundled CodeMirror editor (source: editor-source.js)
│   ├── markdown.js   # Bundled Markdown renderer (source: markdown-source.js)
│   ├── mobile.js     # Mobile navigation
│   └── sw.js         # Service worker
└── android/          # Native Android WebView client
```

**Design highlights**
- **Zero-trust code execution** — Python runs only in the client, inside an opaque-origin sandbox with no network and a hard timeout. The server never executes user code.
- **Hardened API** — every mutating request requires an `X-Arena` header and JSON body; login is IP-rate-limited; sessions are `HttpOnly`, `SameSite=Strict`, and `Secure` under HTTPS.
- **Deterministic grading** — structural JSON comparison with float tolerance keeps checks fair across formatting differences.

---

## 🚀 Getting Started

> Requires **Python 3.11+**.

```bash
# 1. Create a virtual environment & install dependencies
python -m venv .venv
.venv/bin/python -m pip install -r requirements.txt   # Windows: .\.venv\Scripts\python

# 2. Initialize accounts (prompts for usernames & passwords)
.venv/bin/python app.py init

# 3. Run the server
.venv/bin/python app.py
```

Open **http://127.0.0.1:8080** and sign in. For access across your local network, set `ARENA_HOST` to the host's private address before launch; for HTTPS, set `ARENA_HTTPS=1`.

### Enabling the AI Tutor (optional)

```bash
cp .env.example .env
```

Configure an OpenAI-compatible endpoint. For Google Gemini:

```env
TUTOR_ENDPOINT=https://generativelanguage.googleapis.com/v1beta/openai/chat/completions
TUTOR_MODEL=gemini-2.5-flash-lite
TUTOR_API_KEY=your_key_here
```

Restart the server after changing settings. The credential stays server-side and is never sent to the browser.

### Rebuilding the frontend bundles (optional)

```bash
npm ci
npm run build:editor      # rebuild the CodeMirror editor bundle
npm run build:markdown    # rebuild the Markdown renderer bundle
```

---

## 📲 Install on a Phone

With the server running, open its HTTPS address on your phone:
- **Android** — Chrome → *Install app* / *Add to Home screen*
- **iPhone** — Safari → *Share* → *Add to Home Screen*

For private remote access, [Tailscale](https://tailscale.com) works well:

```bash
tailscale serve --bg http://127.0.0.1:8080
```

---

## 📈 By the Numbers

<div align="center">

| 📚 | 🗓️ | 🧭 | 🎯 |
|:---:|:---:|:---:|:---:|
| **348** | **12** | **23** | **292** |
| practice entries | months | topics | distinct LeetCode IDs |

</div>

---

<div align="center">

### Built with Flask, vanilla JS, and a lot of practice. 🟢

*DUDE'S DSA — because the best way to learn algorithms is to keep showing up.*

</div>
