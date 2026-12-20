"""Connect this computer to a Node Visualizer on another computer.

The local network PC still watches the node. This helper remembers the address
and password, signs in, and serves the skyline here.
"""

from __future__ import annotations

import http.client
import json
import socket
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

SESSION_COOKIE = "nv_session"
PROXY_HOST = "127.0.0.1"
PROXY_PORT = 8766
USER_AGENT = "NodeVisualizerRemote/1.0"


def parse_address(raw: str) -> tuple[str, int]:
    text = (raw or "").strip()
    if not text:
        raise ValueError("Enter the local network PC address.")
    if "://" not in text:
        text = "http://" + text
    parsed = urllib.parse.urlparse(text)
    host = parsed.hostname
    if not host:
        raise ValueError("That address does not look right.")
    port = parsed.port or 8765
    return host, port


class LinuxLink:
    def __init__(self) -> None:
        self.host = ""
        self.port = 8765
        self.password = ""
        self.cookie = ""
        self.last_error = ""
        self.lock = threading.Lock()
        self._stop = threading.Event()
        self._thread: threading.Thread | None = None
        self._server: ThreadingHTTPServer | None = None

    @property
    def page(self) -> str:
        return f"http://{PROXY_HOST}:{PROXY_PORT}"

    def configure(self, address: str, password: str) -> None:
        host, port = parse_address(address)
        with self.lock:
            self.host = host
            self.port = port
            self.password = password
            self.cookie = ""
            self.last_error = ""

    def connected(self) -> bool:
        with self.lock:
            return bool(self.cookie) and not self.last_error

    def status_text(self) -> str:
        with self.lock:
            if self.last_error:
                return self.last_error
            if self.cookie:
                return f"Connected to {self.host}:{self.port}"
            if self.host:
                return "Not connected yet."
            return "Enter the local network PC address and password."

    def start(self) -> str | None:
        error = self.login()
        if error:
            return error
        if self._server is None:
            try:
                self._server = ThreadingHTTPServer((PROXY_HOST, PROXY_PORT), self._handler())
            except OSError:
                return "Port 8766 is already in use by another program."
            threading.Thread(target=self._server.serve_forever, daemon=True).start()
        self._stop.clear()
        if self._thread is None or not self._thread.is_alive():
            self._thread = threading.Thread(target=self._keep_alive, daemon=True)
            self._thread.start()
        return None

    def stop(self) -> None:
        self._stop.set()
        server = self._server
        self._server = None
        if server is not None:
            try:
                server.shutdown()
            except Exception:
                pass
            try:
                server.server_close()
            except Exception:
                pass
        with self.lock:
            self.cookie = ""

    def login(self) -> str | None:
        with self.lock:
            host, port, password = self.host, self.port, self.password
        if not host:
            return "Enter the local network PC address."
        if not password:
            return "Enter the password from the local network PC."
        body = urllib.parse.urlencode({"password": password}).encode("utf-8")
        request = urllib.request.Request(
            f"http://{host}:{port}/login",
            data=body,
            headers={
                "Content-Type": "application/x-www-form-urlencoded",
                "User-Agent": USER_AGENT,
            },
            method="POST",
        )
        try:
            opener = urllib.request.build_opener(NoRedirect)
            with opener.open(request, timeout=4) as response:
                cookie = _cookie_from(response.headers.get("Set-Cookie") or "")
                if response.status not in (200, 303) or not cookie:
                    self._fail("The local network PC did not accept the sign-in.")
                    return self.last_error
        except urllib.error.HTTPError as exc:
            if exc.code == 401:
                self._fail("That password did not match.")
                return self.last_error
            if exc.code == 429:
                self._fail("Too many tries. Wait a few minutes and try again.")
                return self.last_error
            if exc.code in (302, 303):
                cookie = _cookie_from(exc.headers.get("Set-Cookie") or "")
                if cookie:
                    with self.lock:
                        self.cookie = cookie
                        self.last_error = ""
                    return None
            self._fail("The local network PC refused the sign-in.")
            return self.last_error
        except Exception:
            self._fail("The local network PC is not answering.")
            return self.last_error
        with self.lock:
            self.cookie = cookie
            self.last_error = ""
        return None

    def fetch_settings(self) -> dict[str, Any]:
        data = self._json("GET", "/api/settings")
        return data if isinstance(data, dict) else {}

    def save_settings(self, payload: dict[str, Any]) -> dict[str, Any] | None:
        data = self._json("POST", "/api/settings", payload)
        return data if isinstance(data, dict) else None

    def _json(self, method: str, path: str, payload: dict[str, Any] | None = None) -> Any:
        if not self.connected() and self.login():
            return None
        body = None if payload is None else json.dumps(payload).encode("utf-8")
        headers = {"User-Agent": USER_AGENT, "Cookie": f"{SESSION_COOKIE}={self.cookie}"}
        if body is not None:
            headers["Content-Type"] = "application/json"
        request = urllib.request.Request(
            f"http://{self.host}:{self.port}{path}",
            data=body,
            headers=headers,
            method=method,
        )
        try:
            with urllib.request.urlopen(request, timeout=3) as response:
                return json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            if exc.code == 401 and self.login() is None:
                return self._json(method, path, payload)
            self._fail("The local network PC refused that request.")
            return None
        except Exception:
            self._fail("The local network PC is not answering.")
            return None

    def _fail(self, message: str) -> None:
        with self.lock:
            self.last_error = message
            if "password" in message.lower() or "sign-in" in message.lower():
                self.cookie = ""

    def _keep_alive(self) -> None:
        while not self._stop.wait(4):
            if self._json("GET", "/api/status") is None:
                self.login()

    def _handler(self):
        link = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, format: str, *args: Any) -> None:
                return

            def do_GET(self) -> None:  # noqa: N802
                link._proxy(self)

            def do_POST(self) -> None:  # noqa: N802
                link._proxy(self)

            def do_HEAD(self) -> None:  # noqa: N802
                link._proxy(self)

        return Handler

    def _proxy(self, handler: BaseHTTPRequestHandler) -> None:
        if not self.connected() and self.login():
            body = (
                "<!DOCTYPE html><html><body style='background:#05070c;color:#e8eef6;"
                "font-family:Segoe UI,sans-serif;padding:32px'>"
                f"<h1>Node Visualizer</h1><p>{self.status_text()}</p>"
                "<p>Open Settings, check the local network PC address and password, then try again.</p>"
                "</body></html>"
            ).encode("utf-8")
            handler.send_response(503)
            handler.send_header("Content-Type", "text/html; charset=utf-8")
            handler.send_header("Content-Length", str(len(body)))
            handler.end_headers()
            if handler.command != "HEAD":
                handler.wfile.write(body)
            return
        length = int(handler.headers.get("Content-Length") or 0)
        payload = handler.rfile.read(length) if length > 0 else None
        path = handler.path or "/"
        try:
            streaming = path.startswith("/api/stream")
            conn = http.client.HTTPConnection(self.host, self.port, timeout=30)
            headers = {
                "User-Agent": USER_AGENT,
                "Cookie": f"{SESSION_COOKIE}={self.cookie}",
            }
            if payload is not None:
                headers["Content-Type"] = handler.headers.get("Content-Type") or "application/json"
            conn.request(handler.command, path, body=payload, headers=headers)
            response = conn.getresponse()
            if response.status == 401 and self.login() is None:
                conn.close()
                self._proxy(handler)
                return
            if streaming and conn.sock is not None:
                conn.sock.settimeout(None)
            handler.send_response(response.status)
            for key, value in response.getheaders():
                if key.lower() in {"transfer-encoding", "connection", "set-cookie"}:
                    continue
                handler.send_header(key, value)
            if streaming:
                handler.send_header("Cache-Control", "no-store")
                handler.send_header("X-Accel-Buffering", "no")
            handler.end_headers()
            if handler.command != "HEAD":
                read_now = getattr(response, "read1", response.read)
                while True:
                    chunk = read_now(4096)
                    if not chunk:
                        break
                    handler.wfile.write(chunk)
                    handler.wfile.flush()
            conn.close()
        except Exception:
            self._fail("The local network PC is not answering.")
            try:
                handler.send_error(502, "Local network PC is not answering")
            except Exception:
                pass


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):  # noqa: ANN001
        return None


def _cookie_from(header: str) -> str:
    for part in header.split(";"):
        piece = part.strip()
        if piece.startswith(SESSION_COOKIE + "="):
            return piece.split("=", 1)[1]
    return ""


def port_open(port: int) -> bool:
    try:
        with socket.create_connection((PROXY_HOST, port), timeout=0.3):
            return True
    except OSError:
        return False


def load_connect(path: Path, default_address: str = "") -> dict[str, str]:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return {"address": default_address, "password": ""}
    if not isinstance(data, dict):
        return {"address": default_address, "password": ""}
    return {
        "address": str(data.get("address") or default_address),
        "password": str(data.get("password") or ""),
    }


def save_connect(path: Path, address: str, password: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({"address": address, "password": password}), encoding="utf-8")
    try:
        path.chmod(0o600)
    except Exception:
        pass
