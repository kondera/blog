"""Run Pelican's live preview with the site's custom 404 response."""

import sys
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler
from pathlib import Path

import pelican
from pelican.server import ComplexHTTPRequestHandler


class PreviewHandler(ComplexHTTPRequestHandler):
    # Directory URLs work with the standard handler, which sends a response on misses.
    do_GET = SimpleHTTPRequestHandler.do_GET

    def send_error(
        self, code: int, message: str | None = None, explain: str | None = None
    ) -> None:
        if code != HTTPStatus.NOT_FOUND:
            super().send_error(code, message, explain)
            return

        try:
            body = (Path(self.base_path) / "404.html").read_bytes()
        except FileNotFoundError:
            super().send_error(code, message, explain)
            return

        self.send_response(HTTPStatus.NOT_FOUND)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)


if __name__ == "__main__":
    # Pelican keeps ownership of the build, watcher, and server lifecycle.
    pelican.ComplexHTTPRequestHandler = PreviewHandler
    raise SystemExit(pelican.main(["--autoreload", "--listen", *sys.argv[1:]]))
