import json
import os
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from teklif_dogrulama import validate


def kaydet(url, key, request_id, fields):
    row = {
        "id": request_id, "ad": fields.get("name"), "marka": fields["brand"],
        "e_posta": fields["email"], "hizmet": fields["service"],
        "butce": fields["budget"] or None, "hedef_tarih": fields["date"] or None,
        "mesaj": fields["message"],
    }
    endpoint = url.rstrip("/") + "/rest/v1/opacity_teklifleri"
    headers = {"apikey": key, "Content-Type": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    insert = Request(endpoint, data=json.dumps(row).encode(), headers={
        **headers, "Prefer": "resolution=ignore-duplicates,return=representation",
    })
    with urlopen(insert, timeout=8) as response:
        if json.load(response):
            return "201 Created"

    # An interrupted submission may already have been committed under this ID.
    lookup = Request(endpoint + "?id=eq." + request_id, headers=headers)
    with urlopen(lookup, timeout=8) as response:
        saved = json.load(response)
    if not saved:
        return "503 Service Unavailable"
    if any(saved[0].get(k) != v for k, v in row.items()):
        return "409 Conflict"
    return "201 Created"


def app(environ, start_response):
    def respond(status):
        headers = [("Cache-Control", "no-store"), ("Content-Length", "0")]
        if status.startswith("20"):
            headers.append(("X-Opacity-Teklif", "1"))
        start_response(status, headers)
        return [b""]

    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_SECRET_KEY")
    method = environ["REQUEST_METHOD"]
    if method not in {"HEAD", "POST"}:
        return respond("405 Method Not Allowed")
    if not (url and key):
        return respond("503 Service Unavailable")
    if method == "HEAD":
        return respond("200 OK")
    if environ.get("CONTENT_TYPE", "").split(";")[0].strip() != "application/json":
        return respond("415 Unsupported Media Type")
    try:
        size = int(environ.get("CONTENT_LENGTH") or 0)
        if not 0 < size <= 40000:
            return respond("413 Content Too Large")
        request_id, payload = validate(json.loads(environ["wsgi.input"].read(size)))
    except (ValueError, RecursionError):
        return respond("400 Bad Request")
    try:
        return respond(kaydet(url, key, request_id, json.loads(payload)))
    except (HTTPError, URLError, TimeoutError, ValueError):
        return respond("503 Service Unavailable")
