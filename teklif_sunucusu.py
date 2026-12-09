"""Yerel siteyi başlat: python3 teklif_sunucusu.py. Talepleri oku: --listele."""
import argparse
import json
import sqlite3
from contextlib import closing
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
from teklif_dogrulama import validate

ROOT = Path(__file__).resolve().parent
DATABASE = Path.home() / "Library/Application Support/Opacity Medya/teklifler.sqlite3"


class Site(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_head(self):
        path = unquote(urlsplit(self.path).path)
        if path == "/api/teklif":
            self.send_response(200)
            self.send_header("X-Opacity-Teklif", "1")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return None
        file = (ROOT / (path.strip("/") or "index.html")).resolve()
        if (not file.is_relative_to(ROOT) or not file.is_file()
                or file.suffix.lower() not in {".html", ".css", ".js", ".webp", ".png", ".jpg", ".mp4", ".ttf"}
                or file.parent not in {ROOT, ROOT / "assets", ROOT / "videolar"}):
            self.send_error(404)
            return None
        return super().send_head()

    def do_POST(self):
        if self.path != "/api/teklif":
            return self.send_error(404)
        if self.headers.get_content_type() != "application/json":
            return self.send_error(415)
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 40000:
                return self.send_error(413)
            key, payload = validate(json.loads(self.rfile.read(size)))
        except (ValueError, UnicodeError, RecursionError):
            return self.send_error(400)
        try:
            with closing(sqlite3.connect(self.server.database)) as db, db:
                db.execute("INSERT OR IGNORE INTO teklifler(id, bilgiler) VALUES (?, ?)", (key, payload))
                if db.execute("SELECT bilgiler FROM teklifler WHERE id=?", (key,)).fetchone()[0] != payload:
                    return self.send_error(409)
        except sqlite3.Error:
            return self.send_error(503)
        self.send_response(201)
        self.send_header("X-Opacity-Teklif", "1")
        self.send_header("Content-Length", "0")
        self.end_headers()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--veritabani", type=Path, default=DATABASE)
    parser.add_argument("--listele", action="store_true")
    args = parser.parse_args()
    args.veritabani.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with closing(sqlite3.connect(args.veritabani)) as db, db:
        db.execute("CREATE TABLE IF NOT EXISTS teklifler (id TEXT PRIMARY KEY, tarih TEXT DEFAULT CURRENT_TIMESTAMP, bilgiler TEXT NOT NULL)")
        if args.listele:
            for timestamp, payload in db.execute("SELECT tarih, bilgiler FROM teklifler ORDER BY tarih DESC"):
                print(timestamp, json.dumps(json.loads(payload), indent=2, ensure_ascii=False))
    if not args.listele:
        with ThreadingHTTPServer(("127.0.0.1", args.port), Site) as server:
            server.database = args.veritabani
            print(f"Opacity Medya: http://127.0.0.1:{server.server_port}", flush=True)
            server.serve_forever()
