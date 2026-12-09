import json
import re
from datetime import date
from uuid import UUID

FIELDS = {"brand": 160, "email": 250, "service": 50, "budget": 100, "date": 10, "message": 4500}
SERVICES = {"genel", "sosyal-medya", "meta-ads", "post-produksiyon", "icerik-stratejisi", "yaratici-tasarim", "web-tasarim"}


def validate(data):
    if not isinstance(data, dict) or not isinstance(data.get("id"), str):
        raise ValueError()
    request_id = str(UUID(data["id"]))
    fields = {}
    for key, limit in FIELDS.items():
        value = data.get(key, "")
        if not isinstance(value, str) or len(value) > limit:
            raise ValueError()
        fields[key] = value.strip()
    if "name" in data:
        name = data["name"]
        if not isinstance(name, str) or not name.strip() or len(name) > 120:
            raise ValueError()
        fields["name"] = name.strip()
    if not fields["brand"] or not fields["message"] or fields["service"] not in SERVICES:
        raise ValueError()
    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", fields["email"]):
        raise ValueError()
    if fields["date"]:
        date.fromisoformat(fields["date"])
    return request_id, json.dumps(fields, ensure_ascii=False)
