#!/usr/bin/env python3
"""Read-only localhost collector for Node Visualizer.

This process must never change, lock, or compete with algod.
"""

from __future__ import annotations

import hmac
import json
import os
import re
import secrets
import socket
import threading
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta
from http.cookies import SimpleCookie
from urllib.parse import parse_qs
from collections import deque
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

from paths import find_node_dir, infopanel_plugin_dir, looks_like_data, node_port, resolve_node_dir, state_dir
from local_feed import DETAIL_EVERY, STATUS_EVERY, LocalNodeFeed
from public_feed import PublicFeed, format_addresses, parse_addresses, read_public_block_json

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web"
STATE_DIR = state_dir()
DATA_DIR = find_node_dir()
LOG_PATH = DATA_DIR / "node.log"
NODE_PORT = node_port(DATA_DIR)
SNAPSHOT_PATH = STATE_DIR / "infopanel-snapshot.json"
SETTINGS_PATH = STATE_DIR / "settings.json"
WINS_PATH = STATE_DIR / "wins.json"
REMOTE_PASSWORD_PATH = STATE_DIR / "remote-password"
HISTORY_PATH = infopanel_plugin_dir() / "algorand-node.history.bin"
PRICES_PATH = infopanel_plugin_dir() / "algorand-node.prices.bin"
PRICE_MAGIC = 1347568433
PRICE_SCALE = 100_000_000
PRICE_MAX_AGE_MIN = 180
STYLES = {"default", "pixel", "voxel", "paper"}
VIEWS = {"desktop", "banner", "21:9", "16:9", "4:1"}
FPS_CHOICES = {15, 30, 60, 120}
PARTICLE_CHOICES = {"few", "normal", "many"}
REFLECTION_CHOICES = {"off", "soft", "full"}
SCHEMES = {"twilight", "dawn", "daylight", "dusk"}
SCHEME_MODES = {"manual", "clock"}
DUCK_WINDOWS = {"off", "24h", "7d", "month"}
WIN_KEEP_SEC = 40 * 24 * 3600
DEFAULT_SCHEME_TIMES = {
    "dawn": {"start": "06:00", "end": "09:00"},
    "daylight": {"start": "09:00", "end": "17:00"},
    "dusk": {"start": "17:00", "end": "20:00"},
    "twilight": {"start": "20:00", "end": "06:00"},
}
HOST = "0.0.0.0"
PORT = 8765
SESSION_COOKIE = "nv_session"
USER_AGENT = "NodeVisualizer/1.0"
SNAPSHOT_FRESH_MS = 6000
METRICS_EVERY = 8.0
PENDING_EVERY = 8.0
PRICE_EVERY = 300.0
BANNER_CACHE_SEC = 8.0
sessions: set[str] = set()
sessions_lock = threading.Lock()
login_failures: dict[str, list[float]] = {}
login_lock = threading.Lock()
LOG_CHUNK = 64 * 1024
LOG_PAUSE = 0.08
PRICE_URL = "https://api.coingecko.com/api/v3/simple/price?ids=algorand&vs_currencies=usd"
PUBLIC_FEED = PublicFeed()
LOCAL_FEED = LocalNodeFeed()

state_lock = threading.Lock()
settings_lock = threading.Lock()
wins_lock = threading.Lock()
wins_cache: list[dict[str, Any]] | None = None
clients: list[Any] = []
events: deque[dict[str, Any]] = deque(maxlen=400)
status: dict[str, Any] = {
    "round": 0,
    "sync": "Unknown",
    "pending": None,
    "ourVote": None,
    "ourProposal": None,
    "safety": "ok",
    "safetyNote": "Watching without touching the node.",
    "source": "starting",
    "infopanel": False,
    "keyDays": None,
    "keyDate": None,
    "metrics": {},
    "banner": None,
    "noBlock": None,
    "lastHeartbeat": 0,
}


def normalize_view(view: Any) -> str | None:
    if view in {"banner", "4:1", "wide"}:
        return "banner"
    if view in {"desktop", "21:9", "16:9", "standard"}:
        return "desktop"
    return None


def default_settings() -> dict[str, Any]:
    return {
        "style": None,
        "view": None,
        "test": 0,
        "heartbeatTest": 0,
        "fps": 30,
        "particles": "normal",
        "reflections": "full",
        "scheme": "twilight",
        "schemeMode": "manual",
        "schemeTimes": {name: dict(span) for name, span in DEFAULT_SCHEME_TIMES.items()},
        "dataSource": "local",
        "publicAddresses": "",
        "nodeDir": "",
        "duckWindow": "24h",
        "duckReset": "00:00",
    }


def clean_clock(value: Any) -> str | None:
    if not isinstance(value, str):
        return None
    parts = value.strip().split(":")
    if len(parts) != 2:
        return None
    try:
        hour = int(parts[0])
        minute = int(parts[1])
    except ValueError:
        return None
    if hour < 0 or hour > 23 or minute < 0 or minute > 59:
        return None
    return f"{hour:02d}:{minute:02d}"


def clean_scheme_times(raw: Any) -> dict[str, dict[str, str]]:
    times = {name: dict(span) for name, span in DEFAULT_SCHEME_TIMES.items()}
    if not isinstance(raw, dict):
        return times
    for name in SCHEMES:
        item = raw.get(name)
        if not isinstance(item, dict):
            continue
        start = clean_clock(item.get("start"))
        end = clean_clock(item.get("end"))
        if start and end and start != end:
            times[name] = {"start": start, "end": end}
    return times


def read_settings() -> dict[str, Any]:
    data = default_settings()
    try:
        raw = json.loads(SETTINGS_PATH.read_text(encoding="utf-8"))
    except Exception:
        return data
    if not isinstance(raw, dict):
        return data
    style = raw.get("style")
    view = raw.get("view")
    test = raw.get("test")
    heartbeat_test = raw.get("heartbeatTest")
    fps = raw.get("fps")
    particles = raw.get("particles")
    reflections = raw.get("reflections")
    if style in STYLES:
        data["style"] = style
    chosen = normalize_view(view)
    if chosen:
        data["view"] = chosen
    if isinstance(test, int) and test >= 0:
        data["test"] = test
    if isinstance(heartbeat_test, int) and heartbeat_test >= 0:
        data["heartbeatTest"] = heartbeat_test
    if fps in FPS_CHOICES:
        data["fps"] = fps
    if particles in PARTICLE_CHOICES:
        data["particles"] = particles
    if reflections in REFLECTION_CHOICES:
        data["reflections"] = reflections
    scheme = raw.get("scheme")
    scheme_mode = raw.get("schemeMode")
    if scheme in SCHEMES:
        data["scheme"] = scheme
    if scheme_mode in SCHEME_MODES:
        data["schemeMode"] = scheme_mode
    data["schemeTimes"] = clean_scheme_times(raw.get("schemeTimes"))
    source = raw.get("dataSource")
    if source in {"local", "public"}:
        data["dataSource"] = source
    addresses = raw.get("publicAddresses")
    if isinstance(addresses, str):
        parsed, error = parse_addresses(addresses) if addresses.strip() else ([], None)
        data["publicAddresses"] = format_addresses(parsed) if parsed and not error else addresses.strip()
    node_dir = raw.get("nodeDir")
    if isinstance(node_dir, str):
        data["nodeDir"] = node_dir.strip()
    window = raw.get("duckWindow")
    if window in DUCK_WINDOWS:
        data["duckWindow"] = window
    reset = clean_clock(raw.get("duckReset"))
    if reset:
        data["duckReset"] = reset
    return data


def write_settings(data: dict[str, Any]) -> None:
    SETTINGS_PATH.parent.mkdir(parents=True, exist_ok=True)
    tmp = SETTINGS_PATH.with_suffix(".tmp")
    tmp.write_text(json.dumps(data), encoding="utf-8")
    tmp.replace(SETTINGS_PATH)


def _load_wins() -> list[dict[str, Any]]:
    global wins_cache
    if wins_cache is not None:
        return wins_cache
    try:
        raw = json.loads(WINS_PATH.read_text(encoding="utf-8"))
    except Exception:
        wins_cache = []
        return wins_cache
    items = raw.get("wins") if isinstance(raw, dict) else raw
    cleaned: list[dict[str, Any]] = []
    if isinstance(items, list):
        for item in items:
            if not isinstance(item, dict):
                continue
            try:
                rnd = int(item.get("round") or 0)
                at = float(item.get("at") or 0)
            except (TypeError, ValueError):
                continue
            source = item.get("source")
            if rnd <= 0 or at <= 0 or source not in {"local", "public"}:
                continue
            cleaned.append(
                {
                    "round": rnd,
                    "at": at,
                    "source": source,
                    "sender": str(item.get("sender") or ""),
                }
            )
    wins_cache = cleaned
    return wins_cache


def _save_wins(wins: list[dict[str, Any]]) -> None:
    WINS_PATH.parent.mkdir(parents=True, exist_ok=True)
    tmp = WINS_PATH.with_suffix(".tmp")
    tmp.write_text(json.dumps({"wins": wins}), encoding="utf-8")
    tmp.replace(WINS_PATH)


def record_win(round_number: int, at: float, source: str, sender: str = "") -> None:
    if round_number <= 0 or source not in {"local", "public"}:
        return
    now = time.time()
    if at <= 0 or at > now + 120:
        at = now
    with wins_lock:
        wins = _load_wins()
        for item in wins:
            if item["round"] == round_number and item["source"] == source:
                if at < item["at"]:
                    item["at"] = at
                    if sender:
                        item["sender"] = sender
                    _save_wins(wins)
                return
        wins.append({"round": round_number, "at": at, "source": source, "sender": sender})
        cutoff = now - WIN_KEEP_SEC
        wins[:] = [item for item in wins if item["at"] >= cutoff]
        wins.sort(key=lambda item: (item["at"], item["round"]))
        _save_wins(wins)


def duck_period(now: float, window: str, reset_hm: str) -> tuple[float, float]:
    hour, minute = (int(part) for part in reset_hm.split(":"))
    local = datetime.fromtimestamp(now)
    reset_today = local.replace(hour=hour, minute=minute, second=0, microsecond=0)
    daily_start = reset_today if local >= reset_today else reset_today - timedelta(days=1)
    if window == "7d":
        start = daily_start - timedelta(days=daily_start.weekday())
        end = start + timedelta(days=7)
    elif window == "month":
        start = local.replace(day=1, hour=hour, minute=minute, second=0, microsecond=0)
        if local < start:
            previous = start - timedelta(days=1)
            start = previous.replace(day=1, hour=hour, minute=minute, second=0, microsecond=0)
        if start.month == 12:
            end = start.replace(year=start.year + 1, month=1)
        else:
            end = start.replace(month=start.month + 1)
    else:
        start = daily_start
        end = start + timedelta(days=1)
    return start.timestamp(), end.timestamp()


def duck_snapshot() -> dict[str, Any]:
    settings = read_settings()
    window = settings.get("duckWindow") if settings.get("duckWindow") in DUCK_WINDOWS else "24h"
    reset = clean_clock(settings.get("duckReset")) or "00:00"
    if window == "off":
        return {
            "window": "off",
            "reset": reset,
            "periodStart": 0,
            "periodEnd": 0,
            "count": 0,
            "ducks": [],
        }
    now = time.time()
    start, end = duck_period(now, str(window), reset)
    source = "public" if settings.get("dataSource") == "public" else "local"
    watched: set[str] | None = None
    if source == "public":
        parsed, error = parse_addresses(str(settings.get("publicAddresses") or ""))
        watched = set(parsed) if parsed and not error else set()
    with wins_lock:
        wins = list(_load_wins())
    chosen = []
    for item in wins:
        if item["source"] != source:
            continue
        if item["at"] < start or item["at"] >= end:
            continue
        if watched is not None and item.get("sender") not in watched:
            continue
        chosen.append(item)
    chosen.sort(key=lambda item: (item["at"], item["round"]))
    ducks = []
    for index, item in enumerate(chosen, start=1):
        ducks.append(
            {
                "round": item["round"],
                "at": item["at"],
                "index": index,
                "mallard": index % 5 == 0,
            }
        )
    return {
        "window": window,
        "reset": reset,
        "periodStart": start,
        "periodEnd": end,
        "count": len(ducks),
        "ducks": ducks,
    }


def _log_time(obj: dict[str, Any]) -> float:
    raw = obj.get("time")
    if isinstance(raw, str):
        try:
            return datetime.fromisoformat(raw).timestamp()
        except ValueError:
            return time.time()
    return time.time()


def backfill_local_wins() -> None:
    """Read wins still in the current node log. Does not query or lock the node."""
    addresses: set[str] = set()
    for _ in range(40):
        addresses.update(LOCAL_FEED.addresses)
        snap = read_snapshot()
        if snap:
            for key in snap.get("keys") or []:
                address = str(key.get("address") or "")
                if len(address) == 58:
                    addresses.add(address)
        if addresses:
            break
        time.sleep(0.5)
    if not addresses or not LOG_PATH.exists():
        return
    try:
        with LOG_PATH.open("rb") as handle:
            carry = b""
            while True:
                chunk = handle.read(256 * 1024)
                if not chunk:
                    break
                data = carry + chunk
                parts = data.split(b"\n")
                carry = parts[-1]
                for raw in parts[:-1]:
                    if b"committed round" not in raw and b"finished round" not in raw and b"RoundConcluded" not in raw:
                        continue
                    try:
                        obj = json.loads(raw)
                    except Exception:
                        continue
                    event = classify(obj)
                    if not event or event.get("kind") != "commit":
                        continue
                    sender = str(event.get("sender") or "")
                    rnd = int(event.get("round") or 0)
                    if sender and sender in addresses and rnd:
                        record_win(rnd, _log_time(obj), "local", sender)
                time.sleep(0.04)
    except Exception:
        return


def lower_priority() -> None:
    if os.name == "nt":
        try:
            import ctypes

            below_normal = 0x00004000
            ctypes.windll.kernel32.SetPriorityClass(
                ctypes.windll.kernel32.GetCurrentProcess(),
                below_normal,
            )
        except Exception:
            pass
        return
    try:
        os.nice(10)
    except Exception:
        pass
    try:
        os.system("ionice -c3 -p %d >/dev/null 2>&1" % os.getpid())
    except Exception:
        pass


_panel_checked = 0.0
_panel_running = False


def infopanel_running() -> bool:
    global _panel_checked, _panel_running
    now = time.time()
    if now - _panel_checked < 2.0:
        return _panel_running
    running = False
    try:
        if os.name == "nt":
            import subprocess

            listed = subprocess.check_output(
                ["tasklist", "/FO", "CSV", "/NH"],
                text=True,
                stderr=subprocess.DEVNULL,
                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            )
            running = any(
                line.split(",", 1)[0].strip('"').lower() in {"infopanel.exe", "infopanel"}
                for line in listed.splitlines()
            )
        else:
            for name in os.listdir("/proc"):
                if not name.isdigit():
                    continue
                try:
                    comm = Path("/proc", name, "comm").read_text(encoding="utf-8").strip()
                except Exception:
                    continue
                if comm == "infopanel":
                    running = True
                    break
    except Exception:
        running = False
    _panel_checked = now
    _panel_running = running
    return running


def read_token() -> str | None:
    for name in ("algod.admin.token", "algod.token"):
        path = DATA_DIR / name
        try:
            token = path.read_text(encoding="utf-8").strip()
        except Exception:
            continue
        if token:
            return token
    return None


def node_get(path: str, timeout: float = 3.0) -> tuple[int | None, bytes]:
    token = read_token()
    if not token:
        return None, b""
    req = urllib.request.Request(
        f"http://127.0.0.1:{NODE_PORT}" + path,
        headers={"X-Algo-API-Token": token, "User-Agent": USER_AGENT},
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read()
    except urllib.error.HTTPError as exc:
        return exc.code, exc.read() if exc.fp else b""
    except Exception:
        return None, b""


_history_mtime = 0.0
_history_round = 0
_seen_heartbeat = 0
_created_round = 0
_price_lock = threading.Lock()
_algo_usd: float | None = None
_price_at = 0.0
_banner_lock = threading.Lock()
_banner_cache: dict[str, Any] | None = None
_banner_cache_at = 0.0


def last_created_round() -> int:
    global _history_mtime, _history_round, _created_round
    try:
        mtime = HISTORY_PATH.stat().st_mtime
    except Exception:
        return _created_round
    if mtime != _history_mtime:
        parsed = read_history_created_round()
        if parsed > 0:
            _history_round = parsed
            _history_mtime = mtime
    return max(_created_round, _history_round)


def read_history_created_round() -> int:
    try:
        data = HISTORY_PATH.read_bytes()
    except Exception:
        return 0
    if len(data) < 32:
        return 0
    try:
        magic, version = struct_unpack_header(data)
        if magic != 1095518001 or version < 1 or version > 3:
            return 0
        offset = 8 + 8 + 1 + 1 + 8
        if version >= 2:
            offset += 8
        if version >= 3:
            offset += 1
        if offset + 4 > len(data):
            return 0
        minutes = int.from_bytes(data[offset:offset + 4], "little", signed=True)
        offset += 4
        if minutes < 0 or minutes > 2000000:
            return 0
        offset += minutes * (8 + 4 + 4 + 4 + 8)
        if version < 3 or offset + 4 > len(data):
            return 0
        blocks = int.from_bytes(data[offset:offset + 4], "little", signed=True)
        offset += 4
        if blocks < 0 or blocks > 2000000:
            return 0
        newest = 0
        for _ in range(blocks):
            if offset + 24 > len(data):
                return newest
            rnd = int.from_bytes(data[offset:offset + 8], "little", signed=True)
            offset += 24
            if rnd > newest:
                newest = rnd
        return newest
    except Exception:
        return 0


def struct_unpack_header(data: bytes) -> tuple[int, int]:
    magic = int.from_bytes(data[0:4], "little", signed=True)
    version = int.from_bytes(data[4:8], "little", signed=True)
    return magic, version


def no_block_probability(stake: int, online: int, current: int, created: int) -> float | None:
    if stake <= 0 or online <= stake or current <= 0 or created <= 0 or created > current:
        return None
    share = stake / online
    if share <= 0 or share >= 1:
        return None
    value = ((1.0 - share) ** (current - created)) * 100.0
    if value != value or value == float("inf"):
        return None
    return max(0.0, min(100.0, value))


def note_created(round_number: int) -> None:
    global _created_round
    if round_number > _created_round:
        _created_round = round_number


def read_plugin_price() -> float | None:
    try:
        data = PRICES_PATH.read_bytes()
    except Exception:
        return None
    if len(data) < 28:
        return None
    magic = int.from_bytes(data[0:4], "little", signed=True)
    version = int.from_bytes(data[4:8], "little", signed=True)
    count = int.from_bytes(data[8:12], "little", signed=True)
    if magic != PRICE_MAGIC or version != 1 or count <= 0 or count > 100000:
        return None
    if 12 + count * 16 > len(data):
        return None
    newest_minute = -1
    newest_scaled = 0
    offset = 12
    for _ in range(count):
        minute = int.from_bytes(data[offset:offset + 8], "little", signed=True)
        scaled = int.from_bytes(data[offset + 8:offset + 16], "little", signed=True)
        offset += 16
        if scaled > 0 and minute >= newest_minute:
            newest_minute = minute
            newest_scaled = scaled
    if newest_scaled <= 0 or newest_minute < 0:
        return None
    age_min = int(time.time()) // 60 - newest_minute
    if age_min < 0 or age_min > PRICE_MAX_AGE_MIN:
        return None
    return newest_scaled / PRICE_SCALE


def refresh_algo_price(force: bool = False) -> float | None:
    global _algo_usd, _price_at
    plugin = read_plugin_price()
    if plugin is not None:
        with _price_lock:
            _algo_usd = plugin
            _price_at = time.time()
        return plugin
    now = time.time()
    with _price_lock:
        cached = _algo_usd
        fresh = cached is not None and now - _price_at < PRICE_EVERY
    if fresh and not force:
        return cached
    try:
        req = urllib.request.Request(PRICE_URL, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=4) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        price = float(data["algorand"]["usd"])
        if price > 0:
            with _price_lock:
                _algo_usd = price
                _price_at = time.time()
            return price
    except Exception:
        pass
    with _price_lock:
        return _algo_usd


def block_reward_micro(block: dict[str, Any], estimate: bool) -> int:
    if block.get("pp") is not None:
        return int(block.get("pp") or 0)
    if not estimate:
        return 0
    bonus = int(block.get("bi") or 0)
    fees = int(block.get("fc") or 0)
    return bonus + fees // 2


def read_win_banner(round_number: int, estimate: bool = False) -> dict[str, Any]:
    payout_micro = None
    if round_number > 0:
        block = None
        if read_settings().get("dataSource") == "public":
            block = read_public_block_json(round_number)
        else:
            code, body = node_get(f"/v2/blocks/{int(round_number)}?format=json", timeout=5.0)
            if code == 200:
                try:
                    obj = json.loads(body)
                    block = obj.get("block") if isinstance(obj.get("block"), dict) else obj
                except Exception:
                    block = None
        if isinstance(block, dict):
            payout_micro = block_reward_micro(block, estimate)
    algo = None if payout_micro is None else payout_micro / 1_000_000
    price = refresh_algo_price()
    usd = None if algo is None or price is None else algo * price
    return {
        "round": int(round_number or 0),
        "payoutMicro": payout_micro,
        "algo": algo,
        "usd": usd,
        "price": price,
    }


def latest_win_banner() -> dict[str, Any]:
    global _banner_cache, _banner_cache_at
    with state_lock:
        rnd = int(status.get("round") or 0)
    now = time.time()
    with _banner_lock:
        cached = _banner_cache
        if cached and cached.get("round") == rnd and now - _banner_cache_at < BANNER_CACHE_SEC:
            return dict(cached)
    info = read_win_banner(rnd, estimate=True)
    with _banner_lock:
        _banner_cache = dict(info)
        _banner_cache_at = time.time()
    return info


def announce_win_banner(round_number: int, test: bool = False) -> None:
    def work() -> None:
        try:
            info = read_win_banner(round_number, estimate=test)
        except Exception:
            info = {"round": int(round_number or 0), "payoutMicro": None, "algo": None, "usd": None, "price": None}
        info["kind"] = "win-banner"
        info["test"] = test
        publish(info)

    threading.Thread(target=work, daemon=True).start()


def note_heartbeat(round_number: int) -> None:
    global _seen_heartbeat
    if round_number <= 0:
        return
    if _seen_heartbeat <= 0:
        _seen_heartbeat = round_number
        set_status(lastHeartbeat=round_number)
        return
    if round_number > _seen_heartbeat:
        _seen_heartbeat = round_number
        set_status(lastHeartbeat=round_number)
        publish({"kind": "heartbeat", "round": round_number})


def read_snapshot() -> dict[str, Any] | None:
    try:
        raw = SNAPSHOT_PATH.read_text(encoding="utf-8-sig")
        data = json.loads(raw)
    except Exception:
        return None
    if not isinstance(data, dict):
        return None
    updated = int(data.get("updatedUnixMs") or 0)
    age = int(time.time() * 1000) - updated
    data["_ageMs"] = age
    data["_fresh"] = bool(data.get("open")) and 0 <= age <= SNAPSHOT_FRESH_MS
    return data


def publish(event: dict[str, Any]) -> None:
    event.setdefault("t", time.time())
    with state_lock:
        events.append(event)
        dead = []
        payload = ("data: " + json.dumps(event, separators=(",", ":")) + "\n\n").encode("utf-8")
        for client in clients:
            try:
                client.wfile.write(payload)
                client.wfile.flush()
            except Exception:
                dead.append(client)
        for client in dead:
            if client in clients:
                clients.remove(client)


def set_status(**kwargs: Any) -> None:
    changed = False
    with state_lock:
        for key, value in kwargs.items():
            if status.get(key) != value:
                status[key] = value
                changed = True
        snapshot = dict(status)
    if changed:
        publish({"kind": "status", "status": snapshot})


ROUND_IN_MSG = re.compile(r"(?:for round |at \(|committed round |finished round )(\d+)")
INTERESTING = (
    b"VoteAccepted",
    b"ProposalAccepted",
    b"BlockAssembled",
    b"ProposalAssembled",
    b"VoteBroadcast",
    b"RoundConcluded",
    b"BlockAccepted",
    b"StepTimeout",
    b"vote accepted",
    b"proposal ",
    b"block assembled",
    b"pseudonode",
    b"committed round",
    b"finished round",
    b"no longer valid",
    b"prun",
    b"catchup",
    b"equivoc",
    b"upgrade",
)


def round_from(obj: dict[str, Any], msg: str) -> int:
    for key in ("Round", "ObjectRound"):
        value = obj.get(key)
        if isinstance(value, int) and value > 0:
            return value
    match = ROUND_IN_MSG.search(msg)
    return int(match.group(1)) if match else 0


def classify(obj: dict[str, Any]) -> dict[str, Any] | None:
    msg = str(obj.get("msg") or "")
    typ = str(obj.get("Type") or "")
    rnd = round_from(obj, msg)
    step = obj.get("Step") if obj.get("Step") is not None else obj.get("ObjectStep")
    period = obj.get("Period") if obj.get("Period") is not None else obj.get("ObjectPeriod")
    weight = obj.get("Weight") or 0
    sender = str(obj.get("Sender") or "")
    base = {"round": rnd, "step": step, "period": period, "weight": weight, "sender": sender, "msg": msg[:180]}

    if typ == "VoteAccepted" or msg.startswith("vote accepted"):
        kind = "vote"
        if step in (1, "1"):
            kind = "soft"
        elif step in (2, "2"):
            kind = "cert"
        return {**base, "kind": kind}
    if typ in ("ProposalAccepted", "BlockAssembled", "ProposalAssembled") or msg.startswith("proposal ") or msg.startswith("block assembled"):
        return {**base, "kind": "proposal"}
    if msg.startswith("pseudonode.makeVotes"):
        match = re.search(r"makeVotes: (\d+) votes", msg)
        if not match or int(match.group(1)) <= 0:
            return None
        return {**base, "kind": "our-vote"}
    if typ == "VoteBroadcast" or (msg.startswith("pseudonode: made") and "vote" in msg):
        return {**base, "kind": "our-vote"}
    if "makeProposals" in msg or (msg.startswith("pseudonode: made") and "proposal" in msg):
        count = 0
        for token in msg.replace(":", " ").split():
            if token.isdigit():
                count = int(token)
                break
        if "makeProposals" in msg and count <= 0:
            return None
        return {**base, "kind": "our-proposal", "count": count}
    if typ == "RoundConcluded" or msg.startswith("committed round") or msg.startswith("finished round"):
        return {**base, "kind": "commit"}
    if typ == "StepTimeout":
        return None
    if "no longer valid" in msg.lower() or "reject" in msg.lower() or "evict" in msg.lower():
        return {**base, "kind": "tx-drop"}
    low = msg.lower()
    if "prun" in low:
        return {**base, "kind": "prune"}
    if "catchup" in low or "fast catchup" in low or "recovery" in low:
        return {**base, "kind": "catchup"}
    if "equivoc" in low:
        return {**base, "kind": "equivocation"}
    if "protocol" in low and "upgrade" in low:
        return {**base, "kind": "upgrade"}
    return None


class LogTail:
    def __init__(self) -> None:
        self.inode = None
        self.pos = 0
        self.carry = b""
        self.last_our_vote = 0
        self.last_our_proposal = 0
        self.proposed_rounds: set[int] = set()
        self.our_addresses: set[str] = set()
        self.activity = {"soft": 0, "cert": 0, "vote": 0, "proposal": 0}
        self.last_activity = 0.0

    def _stat(self) -> os.stat_result | None:
        try:
            return LOG_PATH.stat()
        except Exception:
            return None

    def follow(self) -> None:
        st = self._stat()
        if st is None:
            set_status(safety="warn", safetyNote="node.log is not readable yet.")
            time.sleep(1.0)
            return
        file_id = st.st_ino if os.name != "nt" or st.st_ino else (st.st_ctime, st.st_size if st.st_size >= self.pos else 0)
        if self.inode is None:
            self.inode = file_id
            self.pos = st.st_size
            return
        rotated = st.st_size < self.pos
        if os.name != "nt":
            rotated = rotated or st.st_ino != self.inode
        if rotated:
            publish({"kind": "rotate", "msg": "node.log rotated"})
            set_status(banner="Log rotated. The sky continues from the new file.")
            self.inode = file_id
            self.pos = 0
            self.carry = b""
        if st.st_size == self.pos:
            self._flush_activity(True)
            time.sleep(0.15)
            return
        try:
            with LOG_PATH.open("rb") as handle:
                handle.seek(self.pos)
                read_total = 0
                while True:
                    chunk = handle.read(LOG_CHUNK)
                    if not chunk:
                        break
                    read_total += len(chunk)
                    self._consume(chunk)
                    self.pos = handle.tell()
                    if len(chunk) == LOG_CHUNK:
                        time.sleep(LOG_PAUSE)
                    if read_total >= 512 * 1024:
                        break
            self._flush_activity(True)
        except Exception:
            set_status(safety="warn", safetyNote="Paused log reading so the node keeps the disk.")
            time.sleep(0.5)

    def _consume(self, chunk: bytes) -> None:
        data = self.carry + chunk
        parts = data.split(b"\n")
        self.carry = parts[-1]
        for raw in parts[:-1]:
            if not raw:
                continue
            if not any(marker in raw for marker in INTERESTING):
                continue
            try:
                obj = json.loads(raw)
            except Exception:
                continue
            event = classify(obj)
            if not event:
                continue
            if event["kind"] in ("soft", "cert", "vote", "proposal"):
                self.activity[event["kind"]] += 1
                self._flush_activity(False)
                continue
            if event["kind"] == "our-vote":
                self._load_snapshot_addresses()
                self._remember_address(str(event.get("sender") or ""))
                rnd = int(event.get("round") or 0)
                if rnd and rnd != self.last_our_vote:
                    self.last_our_vote = rnd
                    set_status(ourVote=rnd)
                    publish(event)
                continue
            if event["kind"] == "our-proposal":
                self._load_snapshot_addresses()
                rnd = int(event.get("round") or 0)
                if rnd and rnd != self.last_our_proposal:
                    self.last_our_proposal = rnd
                    self.proposed_rounds.add(rnd)
                    set_status(ourProposal=rnd)
                    publish(event)
                continue
            if event["kind"] == "commit" and event.get("round"):
                rnd = int(event["round"])
                set_status(round=rnd, banner=None)
                publish(event)
                self._load_snapshot_addresses()
                sender = str(event.get("sender") or "")
                if sender and sender in self.our_addresses:
                    note_created(rnd)
                    record_win(rnd, time.time(), "local", sender)
                    publish({"kind": "won-block", "round": rnd, "sender": sender})
                    announce_win_banner(rnd)
                self.proposed_rounds.discard(rnd)
                self.proposed_rounds = {item for item in self.proposed_rounds if item >= rnd - 8}
                continue
            if event["kind"] in ("catchup", "equivocation", "upgrade", "prune"):
                notes = {
                    "catchup": "The node is catching up or recovering.",
                    "equivocation": "Possible duplicate participation key alert.",
                    "upgrade": "Protocol upgrade notice.",
                    "prune": "Old ledger data is being pruned.",
                }
                set_status(banner=notes[event["kind"]])
                publish(event)
                continue
            publish(event)

    def _remember_address(self, address: str) -> None:
        if len(address) == 58:
            self.our_addresses.add(address)

    def note_addresses(self, addresses: list[str]) -> None:
        for address in addresses:
            self._remember_address(address)

    def _load_snapshot_addresses(self) -> None:
        self.note_addresses(LOCAL_FEED.addresses)
        snap = read_snapshot()
        if not snap:
            return
        for key in snap.get("keys") or []:
            self._remember_address(str(key.get("address") or ""))

    def _flush_activity(self, force: bool) -> None:
        now = time.time()
        total = sum(self.activity.values())
        if total <= 0:
            return
        if not force and now - self.last_activity < 0.28:
            return
        publish({"kind": "activity", **self.activity})
        self.activity = {"soft": 0, "cert": 0, "vote": 0, "proposal": 0}
        self.last_activity = now


def parse_metrics(text: str) -> dict[str, float]:
    wanted = (
        "algod_network_connections",
        "algod_network_incoming_requests_total",
        "algod_network_outgoing_requests_total",
        "algod_tx_pool_size",
        "algod_ledger_transactions_total",
    )
    found: dict[str, float] = {}
    for line in text.splitlines():
        if not line or line.startswith("#"):
            continue
        name = line.split("{", 1)[0].split(" ", 1)[0]
        if name in wanted or name.endswith("_peer_connections"):
            try:
                found[name] = float(line.rsplit(" ", 1)[-1])
            except Exception:
                continue
    return found


def status_loop(tail: LogTail) -> None:
    last_fallback = 0.0
    last_round = 0
    while True:
        now = time.time()
        settings = read_settings()
        if settings.get("dataSource") == "public":
            PUBLIC_FEED.follow(
                str(settings.get("publicAddresses") or ""),
                {
                    "set_status": set_status,
                    "publish": publish,
                    "note_created": note_created,
                    "note_heartbeat": note_heartbeat,
                    "announce_win": announce_win_banner,
                    "record_win": lambda round_number, sender: record_win(round_number, time.time(), "public", str(sender or "")),
                    "no_block": no_block_probability,
                    "created": last_created_round,
                    "round": lambda: int(status.get("round") or 0),
                },
            )
            time.sleep(0.8)
            continue
        snap = read_snapshot()
        panel = infopanel_running()
        if snap and snap.get("_fresh"):
            rnd = int(snap.get("lastRound") or 0)
            sync = str(snap.get("status") or "Unknown")
            set_status(
                round=rnd or status.get("round") or 0,
                sync=sync,
                source="infopanel",
                infopanel=True,
                keyDays=snap.get("keyDays"),
                keyDate=snap.get("keyDate"),
                safety="ok",
                safetyNote="Using InfoPanel's existing node reads. No second status poll.",
            )
            if rnd and rnd != last_round:
                last_round = rnd
                publish({"kind": "round", "round": rnd})
            stake = int(snap.get("stakeMicro") or 0) if snap.get("stakeKnown") else 0
            online = int(snap.get("onlineMicro") or 0) if snap.get("supplyKnown") else 0
            chance = no_block_probability(stake, online, rnd or int(status.get("round") or 0), last_created_round())
            set_status(noBlock=None if chance is None else round(chance, 2))
            note_heartbeat(int(snap.get("lastHeartbeat") or 0))
        elif panel:
            set_status(
                source="waiting-plugin",
                infopanel=True,
                safety="warn",
                safetyNote="InfoPanel is open, but the new plugin feed is not active yet. Status polling stays quiet.",
            )
            if now - last_fallback >= 15.0:
                last_fallback = now
                code, body = node_get("/v2/status")
                if code == 200:
                    try:
                        obj = json.loads(body)
                        rnd = int(obj.get("last-round") or 0)
                        catching = int(obj.get("catchup-time") or 0) > 0
                        set_status(round=rnd, sync="Syncing" if catching else "Synced")
                    except Exception:
                        pass
        else:
            set_status(
                source="fallback",
                infopanel=False,
                safety="ok",
                safetyNote="InfoPanel is closed. Reading the local node directly.",
            )
            catching = status.get("sync") == "Syncing"
            if now - last_fallback >= STATUS_EVERY:
                last_fallback = now
                code, body = node_get("/v2/status")
                if code == 200:
                    try:
                        obj = json.loads(body)
                        rnd = int(obj.get("last-round") or 0)
                        catching = int(obj.get("catchup-time") or 0) > 0
                        set_status(round=rnd, sync="Syncing" if catching else "Synced")
                        if rnd and rnd != last_round:
                            last_round = rnd
                            publish({"kind": "round", "round": rnd})
                        LOCAL_FEED.note_pace(rnd)
                        if catching:
                            set_status(banner="Node is catching up. Visualizer is backing off.")
                    except Exception:
                        set_status(safety="warn", safetyNote="Node status read failed. Backing off.")
                else:
                    catching = True
                    set_status(sync="Stopped", safety="warn", safetyNote="Node REST is not answering.")
            if not catching and now - LOCAL_FEED.last_detail >= DETAIL_EVERY:
                LOCAL_FEED.last_detail = now
                current = int(status.get("round") or 0)
                if LOCAL_FEED.refresh_details(node_get, current):
                    tail.note_addresses(LOCAL_FEED.addresses)
                    key_days, key_date = LOCAL_FEED.key_status(current)
                    set_status(keyDays=key_days, keyDate=key_date)
                    if LOCAL_FEED.last_proposed:
                        note_created(LOCAL_FEED.last_proposed)
                    if LOCAL_FEED.last_heartbeat:
                        note_heartbeat(LOCAL_FEED.last_heartbeat)
                    stake = LOCAL_FEED.stake if LOCAL_FEED.stake_known else 0
                    online = LOCAL_FEED.online if LOCAL_FEED.supply_known else 0
                    chance = no_block_probability(stake, online, current, last_created_round())
                    set_status(noBlock=None if chance is None else round(chance, 2))

        key_days = status.get("keyDays")
        if isinstance(key_days, (int, float)) and key_days <= 5:
            set_status(banner="Participation key expires soon.")
        elif status.get("banner") == "Participation key expires soon.":
            set_status(banner=None)
        tail.follow()
        time.sleep(0.2)


def remote_password() -> str:
    REMOTE_PASSWORD_PATH.parent.mkdir(parents=True, exist_ok=True)
    if REMOTE_PASSWORD_PATH.exists():
        saved = REMOTE_PASSWORD_PATH.read_text(encoding="utf-8").strip()
        if saved:
            return saved
    password = secrets.token_urlsafe(9)
    REMOTE_PASSWORD_PATH.write_text(password + "\n", encoding="utf-8")
    try:
        REMOTE_PASSWORD_PATH.chmod(0o600)
    except Exception:
        pass
    return password


def lan_address() -> str:
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sock.connect(("1.1.1.1", 80))
        return sock.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        sock.close()


def login_page(message: str = "") -> bytes:
    note = f"<p class='warn'>{message}</p>" if message else ""
    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Node Visualizer</title>
  <style>
    body {{ margin: 0; min-height: 100vh; display: grid; place-items: center; background: #05070c; color: #e8eef6; font-family: "Segoe UI", sans-serif; }}
    form {{ width: min(360px, calc(100% - 32px)); padding: 24px; background: #101722; border: 1px solid #243044; }}
    h1 {{ margin: 0 0 8px; font-size: 22px; }}
    p {{ margin: 0 0 16px; color: #8ea0b5; }}
    .warn {{ color: #f0c36a; }}
    input, button {{ width: 100%; box-sizing: border-box; font: inherit; padding: 10px; }}
    input {{ margin-bottom: 12px; background: #05070c; color: #e8eef6; border: 1px solid #243044; }}
    button {{ background: #1d4f7a; color: white; border: 0; }}
  </style>
</head>
<body>
  <form method="post" action="/login">
    <h1>Node Visualizer</h1>
    <p>Enter the password from the node computer.</p>
    {note}
    <input type="password" name="password" autocomplete="current-password" autofocus>
    <button type="submit">Open skyline</button>
  </form>
</body>
</html>
"""
    return html.encode("utf-8")


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        super().__init__(*args, directory=str(WEB), **kwargs)

    def log_message(self, format: str, *args: Any) -> None:
        return

    def end_headers(self) -> None:
        path = self.path.split("?", 1)[0]
        if path in {"/", "/index.html"} or path.endswith(".js") or path.endswith(".html"):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def client_is_local(self) -> bool:
        host = self.client_address[0]
        return host in ("127.0.0.1", "::1", "::ffff:127.0.0.1")

    def cookie_session(self) -> str:
        raw = self.headers.get("Cookie") or ""
        cookie = SimpleCookie()
        try:
            cookie.load(raw)
        except Exception:
            return ""
        morsel = cookie.get(SESSION_COOKIE)
        return morsel.value if morsel else ""

    def authorized(self) -> bool:
        if self.client_is_local():
            return True
        token = self.cookie_session()
        if not token:
            return False
        with sessions_lock:
            return token in sessions

    def send_login(self, message: str = "", status: int = 200) -> None:
        body = login_page(message)
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def require_auth(self) -> bool:
        if self.authorized():
            return True
        if self.path.startswith("/api/"):
            self.send_error(401, "Password required")
            return False
        self.send_login()
        return False

    def too_many_logins(self) -> bool:
        now = time.time()
        host = self.client_address[0]
        with login_lock:
            recent = [stamp for stamp in login_failures.get(host, []) if now - stamp < 300]
            login_failures[host] = recent
            return len(recent) >= 8

    def note_login_failure(self) -> None:
        host = self.client_address[0]
        with login_lock:
            login_failures.setdefault(host, []).append(time.time())

    def handle_login(self) -> None:
        if self.client_is_local():
            self.send_response(303)
            self.send_header("Location", "/")
            self.end_headers()
            return
        if self.too_many_logins():
            self.send_login("Too many tries. Wait a few minutes and try again.", 429)
            return
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > 512:
            self.send_login("Enter the password.", 400)
            return
        raw = self.rfile.read(length).decode("utf-8", "replace")
        offered = (parse_qs(raw).get("password") or [""])[0].encode("utf-8")
        expected = remote_password().encode("utf-8")
        matched = len(offered) == len(expected) and hmac.compare_digest(offered, expected)
        if not matched:
            self.note_login_failure()
            self.send_login("That password did not match.", 401)
            return
        token = secrets.token_urlsafe(24)
        with sessions_lock:
            sessions.add(token)
        self.send_response(303)
        self.send_header("Location", "/")
        self.send_header("Set-Cookie", f"{SESSION_COOKIE}={token}; HttpOnly; SameSite=Lax; Path=/")
        self.end_headers()

    def do_HEAD(self) -> None:  # noqa: N802
        if not self.require_auth():
            return
        return super().do_HEAD()

    def do_POST(self) -> None:  # noqa: N802
        if self.path == "/login":
            self.handle_login()
            return
        if not self.require_auth():
            return
        if self.path != "/api/settings":
            self.send_error(404)
            return
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > 8192:
            self.send_error(400)
            return
        try:
            incoming = json.loads(self.rfile.read(length).decode("utf-8"))
        except Exception:
            self.send_error(400)
            return
        if not isinstance(incoming, dict):
            self.send_error(400)
            return
        with settings_lock:
            data = read_settings()
            style = incoming.get("style")
            view = incoming.get("view")
            fps = incoming.get("fps")
            particles = incoming.get("particles")
            reflections = incoming.get("reflections")
            scheme = incoming.get("scheme")
            scheme_mode = incoming.get("schemeMode")
            if style in STYLES:
                data["style"] = style
            chosen_view = normalize_view(view)
            if chosen_view:
                data["view"] = chosen_view
            if fps in FPS_CHOICES:
                data["fps"] = fps
            if particles in PARTICLE_CHOICES:
                data["particles"] = particles
            if reflections in REFLECTION_CHOICES:
                data["reflections"] = reflections
            if scheme in SCHEMES:
                data["scheme"] = scheme
            if scheme_mode in SCHEME_MODES:
                data["schemeMode"] = scheme_mode
            source = incoming.get("dataSource")
            if source in {"local", "public"}:
                data["dataSource"] = source
            if "publicAddresses" in incoming:
                raw_addresses = str(incoming.get("publicAddresses") or "")
                if raw_addresses.strip():
                    parsed, error = parse_addresses(raw_addresses)
                    if error:
                        self.send_error(400, error)
                        return
                    data["publicAddresses"] = format_addresses(parsed)
                else:
                    data["publicAddresses"] = ""
            if "nodeDir" in incoming:
                raw_dir = str(incoming.get("nodeDir") or "").strip()
                if raw_dir:
                    resolved = resolve_node_dir(raw_dir)
                    if resolved is None:
                        self.send_error(400, "That folder does not look like an Algorand node folder.")
                        return
                    data["nodeDir"] = str(resolved)
                else:
                    data["nodeDir"] = ""
            if "schemeTimes" in incoming:
                data["schemeTimes"] = clean_scheme_times(incoming.get("schemeTimes"))
            window = incoming.get("duckWindow")
            if window in DUCK_WINDOWS:
                data["duckWindow"] = window
            if "duckReset" in incoming:
                reset = clean_clock(incoming.get("duckReset"))
                if not reset:
                    self.send_error(400, "Use a reset time like 06:00.")
                    return
                data["duckReset"] = reset
            if incoming.get("test") is True:
                data["test"] = int(data.get("test") or 0) + 1
                with state_lock:
                    test_round = int(status.get("round") or 0)
                announce_win_banner(test_round, test=True)
            if incoming.get("heartbeatTest") is True:
                data["heartbeatTest"] = int(data.get("heartbeatTest") or 0) + 1
            write_settings(data)
        body = json.dumps(data).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:  # noqa: N802
        if self.path == "/login":
            if self.authorized():
                self.send_response(303)
                self.send_header("Location", "/")
                self.end_headers()
                return
            self.send_login()
            return
        if not self.require_auth():
            return
        if self.path == "/api/settings":
            with settings_lock:
                data = read_settings()
            data["nodeDirFound"] = str(DATA_DIR)
            data["nodeDirOk"] = looks_like_data(DATA_DIR)
            data["nodeDirSavedOk"] = resolve_node_dir(str(data.get("nodeDir") or "")) is not None
            data["ducks"] = duck_snapshot()
            body = json.dumps(data).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if self.path == "/api/banner":
            body = json.dumps(latest_win_banner()).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if self.path == "/api/status":
            with state_lock:
                body = json.dumps({"status": status, "events": list(events)[-80:]}).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if self.path == "/api/stream":
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Connection", "keep-alive")
            self.end_headers()
            with state_lock:
                clients.append(self)
                hello = {"kind": "status", "status": dict(status)}
            try:
                self.wfile.write(("data: " + json.dumps(hello) + "\n\n").encode("utf-8"))
                self.wfile.flush()
                while True:
                    time.sleep(15)
                    self.wfile.write(b": keepalive\n\n")
                    self.wfile.flush()
            except Exception:
                pass
            finally:
                with state_lock:
                    if self in clients:
                        clients.remove(self)
            return
        if self.path == "/":
            self.path = "/index.html"
        return super().do_GET()


def main() -> None:
    lower_priority()
    STATE_DIR.mkdir(parents=True, exist_ok=True)
    tail = LogTail()
    worker = threading.Thread(target=status_loop, args=(tail,), daemon=True)
    worker.start()
    threading.Thread(target=backfill_local_wins, daemon=True).start()
    remote_password()
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"Node Visualizer on http://127.0.0.1:{PORT}", flush=True)
    print(f"Other computers on this network can open http://{lan_address()}:{PORT}", flush=True)
    print("This app only reads. It does not change the Algorand node.", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
