"""Personal planning metrics. Dates are calendar dates in Asia/Kolkata."""
import math
from datetime import date, timedelta


def metrics(records, run_days, interviews, today, total):
    completed = sum(bool(r.get("done")) for r in records.values())
    since = today - timedelta(days=13)
    recent = 0
    activity = set(run_days)
    due = 0
    for record in records.values():
        if record.get("due") and record["due"] <= today.isoformat():
            due += 1
        if not record.get("done") or not record.get("completed"):
            continue
        finished = date.fromisoformat(record["completed"])
        activity.add(finished.isoformat())
        recent += since <= finished <= today
    pace = recent / 14
    streak = 0
    cursor = today if today.isoformat() in activity else today - timedelta(days=1)
    while cursor.isoformat() in activity:
        streak += 1
        cursor -= timedelta(days=1)
    upcoming = [i for i in interviews if i["date"] >= today.isoformat()]
    focus = next((i for i in upcoming if i["pinned"]), upcoming[0] if upcoming else None)
    plan = None
    if focus:
        days = (date.fromisoformat(focus["date"]) - today).days + 1
        remaining = max(0, focus["target"] - completed)
        required = remaining / days
        forecast = None
        if not remaining:
            forecast = today.isoformat()
        elif pace:
            forecast = (today + timedelta(days=math.ceil(remaining / pace) - 1)).isoformat()
        plan = {**focus, "days": days, "remaining": remaining, "required": required,
                "daily_target": math.ceil(required), "forecast": forecast,
                "on_track": not remaining or (pace >= required if pace else None)}
    return {
        "completed": completed, "total": total, "recent": recent, "pace": pace,
        "streak": streak, "due": due, "plan": plan,
        "activity": [{"date": (since + timedelta(days=i)).isoformat(),
                      "active": (since + timedelta(days=i)).isoformat() in activity} for i in range(14)]
    }
