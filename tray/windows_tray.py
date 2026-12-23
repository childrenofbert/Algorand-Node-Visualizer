#!/usr/bin/env python3
"""Windows tray control for Node Visualizer.

Watches a node on this computer, or shows and controls the Linux computer.
It does not change Algorand node settings.
"""

from __future__ import annotations

import ctypes
import json
import os
import socket
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
import webbrowser
from pathlib import Path
import tkinter as tk
from tkinter import filedialog, ttk

import pystray
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "collector"))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from paths import find_node_dir, looks_like_data, state_dir  # noqa: E402
from remote_view import LinuxLink, load_connect, port_open, save_connect  # noqa: E402

ICON = ROOT / "tray" / "icon.png"
SERVER = ROOT / "collector" / "server.py"
WALLPAPER = ROOT / "tray" / "wallpaper_win.py"
FLOAT = ROOT / "tray" / "float_win.py"
STATE = state_dir()
PID_FILE = STATE / "watcher.pid"
LOG_FILE = STATE / "watcher.log"
LOCK_FILE = STATE / "tray.lock"
WALLPAPER_PID = STATE / "wallpaper.pid"
WALLPAPER_FLAG = STATE / "wallpaper.on"
WALLPAPER_LOG = STATE / "wallpaper.log"
FLOAT_PID = STATE / "float-window.pid"
FLOAT_LOG = STATE / "float-window.log"
FLOAT_PLACE = STATE / "float-window.json"
FLOAT_LAYERS = (("normal", "Normal window"), ("above", "Above normal windows"), ("overlay", "Above everything"))
MODE_FILE = STATE / "windows-mode.json"
CONNECT_FILE = STATE / "linux-connect.json"
AUTOSTART_LINK = (
    Path(os.environ.get("APPDATA") or Path.home() / "AppData" / "Roaming")
    / "Microsoft"
    / "Windows"
    / "Start Menu"
    / "Programs"
    / "Startup"
    / "Node Visualizer.lnk"
)
HOST = "127.0.0.1"
PORT = 8765
PAGE = f"http://{HOST}:{PORT}"
SETTINGS_URL = f"{PAGE}/api/settings"
STYLES = (("default", "Slop"), ("pixel", "Pixel"), ("voxel", "Voxel"), ("paper", "Paper"))
VIEWS = (("desktop", "Desktop"), ("banner", "Banner"))


def shown_view(value: str | None) -> str | None:
    if value in {"banner", "4:1", "wide"}:
        return "banner"
    if value in {"desktop", "21:9", "16:9", "standard"}:
        return "desktop"
    return None


def stored_view(value: str | None) -> str:
    return "4:1" if value == "banner" else "21:9"
FPS_CHOICES = ((15, "15"), (30, "30"), (60, "60"), (120, "120"))
DUCK_WINDOWS = (("off", "Disable"), ("24h", "24h"), ("7d", "7D"), ("month", "Month"))
PARTICLE_CHOICES = (("few", "Few"), ("normal", "Normal"), ("many", "Many"))
REFLECTION_CHOICES = (("off", "Off"), ("soft", "Sparse"), ("full", "Full"))
SCHEME_MODES = (("manual", "One scheme"), ("clock", "Time of day"))
SCHEMES = (("twilight", "Twilight"), ("dawn", "Dawn"), ("daylight", "Daylight"), ("dusk", "Dusk"))
DEFAULT_SCHEME_TIMES = {
    "dawn": {"start": "06:00", "end": "09:00"},
    "daylight": {"start": "09:00", "end": "17:00"},
    "dusk": {"start": "17:00", "end": "20:00"},
    "twilight": {"start": "20:00", "end": "06:00"},
}
CREATE_NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)
LINK = LinuxLink()
_KERNEL32 = ctypes.WinDLL("kernel32", use_last_error=True)
_KERNEL32.OpenProcess.argtypes = [ctypes.c_uint32, ctypes.c_int, ctypes.c_uint32]
_KERNEL32.OpenProcess.restype = ctypes.c_void_p
_KERNEL32.GetExitCodeProcess.argtypes = [ctypes.c_void_p, ctypes.POINTER(ctypes.c_ulong)]
_KERNEL32.GetExitCodeProcess.restype = ctypes.c_int
_KERNEL32.CloseHandle.argtypes = [ctypes.c_void_p]
_KERNEL32.CloseHandle.restype = ctypes.c_int


def python_exe() -> str:
    exe = Path(sys.executable)
    if exe.name.lower() == "pythonw.exe":
        candidate = exe.with_name("python.exe")
        if candidate.exists():
            return str(candidate)
    return str(exe)


def read_mode() -> str:
    try:
        data = json.loads(MODE_FILE.read_text(encoding="utf-8"))
        mode = data.get("mode")
        if mode in {"local", "linux", "public"}:
            return mode
    except Exception:
        pass
    return "local" if looks_like_data(find_node_dir()) else "linux"


def write_mode(mode: str) -> None:
    STATE.mkdir(parents=True, exist_ok=True)
    MODE_FILE.write_text(json.dumps({"mode": mode}), encoding="utf-8")


def pid_alive(pid: int) -> bool:
    if pid <= 0:
        return False
    handle = _KERNEL32.OpenProcess(0x1000, False, pid)
    if not handle:
        return False
    try:
        code = ctypes.c_ulong()
        if not _KERNEL32.GetExitCodeProcess(handle, ctypes.byref(code)):
            return False
        return code.value == 259
    finally:
        _KERNEL32.CloseHandle(handle)


def listener_pid(port: int) -> int:
    try:
        output = subprocess.check_output(
            [
                "powershell",
                "-NoProfile",
                "-Command",
                f"(Get-NetTCPConnection -LocalPort {int(port)} -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty OwningProcess)",
            ],
            creationflags=CREATE_NO_WINDOW,
            text=True,
            timeout=8,
        )
        return int((output or "").strip() or 0)
    except Exception:
        return 0


def process_command(pid: int) -> str:
    if pid <= 0:
        return ""
    try:
        output = subprocess.check_output(
            [
                "powershell",
                "-NoProfile",
                "-Command",
                f"(Get-CimInstance Win32_Process -Filter \"ProcessId={int(pid)}\").CommandLine",
            ],
            creationflags=CREATE_NO_WINDOW,
            text=True,
            timeout=8,
        )
        return output or ""
    except Exception:
        return ""


def matching_pids(fragment: str) -> list[int]:
    try:
        output = subprocess.check_output(
            [
                "powershell",
                "-NoProfile",
                "-Command",
                "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like $env:NV_MATCH } | ForEach-Object { $_.ProcessId }",
            ],
            creationflags=CREATE_NO_WINDOW,
            text=True,
            timeout=8,
            env={**os.environ, "NV_MATCH": f"*{fragment}*"},
        )
    except Exception:
        return []
    found = []
    for line in output.splitlines():
        line = line.strip()
        if line.isdigit():
            found.append(int(line))
    return found


def stop_pid(pid: int) -> None:
    if not pid_alive(pid):
        return
    try:
        os.kill(pid, 15)
    except OSError:
        pass
    for _ in range(30):
        if not pid_alive(pid):
            return
        time.sleep(0.1)
    if pid_alive(pid):
        try:
            os.kill(pid, 9)
        except OSError:
            pass


def read_pid(path: Path) -> int:
    try:
        return int(path.read_text(encoding="utf-8").strip())
    except Exception:
        return 0


def local_port_open() -> bool:
    try:
        with socket.create_connection((HOST, PORT), timeout=0.3):
            return True
    except OSError:
        return False


def our_watcher_pid() -> int:
    pid = read_pid(PID_FILE)
    if pid_alive(pid):
        return pid
    owner = listener_pid(PORT)
    if pid_alive(owner) and "server.py" in process_command(owner):
        PID_FILE.write_text(str(owner), encoding="utf-8")
        return owner
    return 0


def watcher_running() -> bool:
    return pid_alive(our_watcher_pid()) and local_port_open()


def start_watcher() -> str | None:
    if watcher_running():
        return None
    owner = listener_pid(PORT)
    if local_port_open() and owner and "server.py" not in process_command(owner):
        return "Port 8765 is already in use by another program."
    if our_watcher_pid() and local_port_open():
        return None
    STATE.mkdir(parents=True, exist_ok=True)
    log = open(LOG_FILE, "ab")
    proc = subprocess.Popen(
        [python_exe(), str(SERVER)],
        cwd=str(ROOT / "collector"),
        stdout=log,
        stderr=log,
        creationflags=CREATE_NO_WINDOW,
    )
    PID_FILE.write_text(str(proc.pid), encoding="utf-8")
    for _ in range(40):
        if pid_alive(proc.pid) and local_port_open():
            return None
        if proc.poll() is not None:
            return "The watcher stopped right after starting. See watcher.log."
        time.sleep(0.1)
    return "The watcher did not become ready."


def stop_watcher() -> str | None:
    pids = set(matching_pids("collector\\server.py") + matching_pids("collector/server.py"))
    pid = our_watcher_pid()
    if pid:
        pids.add(pid)
    for item in pids:
        stop_pid(item)
    PID_FILE.unlink(missing_ok=True)
    if local_port_open() and our_watcher_pid():
        return "The watcher did not stop."
    return None


def our_wallpaper_pid() -> int:
    pid = read_pid(WALLPAPER_PID)
    if pid_alive(pid):
        return pid
    for item in matching_pids("wallpaper_win.py"):
        if pid_alive(item):
            WALLPAPER_PID.write_text(str(item), encoding="utf-8")
            return item
    return 0


def wallpaper_running() -> bool:
    return bool(our_wallpaper_pid())


def current_page() -> str:
    if read_mode() == "linux":
        return LINK.page
    return PAGE


def uses_local_watcher() -> bool:
    return read_mode() != "linux"


def start_wallpaper() -> str | None:
    if wallpaper_running():
        WALLPAPER_FLAG.write_text("on", encoding="utf-8")
        return None
    error = ensure_source()
    if error:
        return error
    STATE.mkdir(parents=True, exist_ok=True)
    log = open(WALLPAPER_LOG, "ab")
    env = os.environ.copy()
    env["NV_WALLPAPER_URL"] = current_page() + "/?wallpaper=1"
    proc = subprocess.Popen(
        [python_exe(), str(WALLPAPER)],
        cwd=str(ROOT),
        stdout=log,
        stderr=log,
        env=env,
        creationflags=CREATE_NO_WINDOW,
    )
    WALLPAPER_PID.write_text(str(proc.pid), encoding="utf-8")
    for _ in range(40):
        if wallpaper_running():
            WALLPAPER_FLAG.write_text("on", encoding="utf-8")
            return None
        if proc.poll() is not None:
            return "The desktop background stopped right after starting."
        time.sleep(0.1)
    return "The desktop background did not become ready."


def stop_wallpaper() -> None:
    pids = set(matching_pids("wallpaper_win.py"))
    pid = our_wallpaper_pid()
    if pid:
        pids.add(pid)
    for item in pids:
        stop_pid(item)
    WALLPAPER_PID.unlink(missing_ok=True)
    WALLPAPER_FLAG.unlink(missing_ok=True)


def read_float_place() -> dict:
    data = {"layer": "above"}
    try:
        raw = json.loads(FLOAT_PLACE.read_text(encoding="utf-8"))
    except Exception:
        return data
    if isinstance(raw, dict) and raw.get("layer") in dict(FLOAT_LAYERS):
        data["layer"] = raw["layer"]
    return data


def write_float_layer(layer: str) -> None:
    if layer not in dict(FLOAT_LAYERS):
        layer = "above"
    STATE.mkdir(parents=True, exist_ok=True)
    current = {}
    try:
        raw = json.loads(FLOAT_PLACE.read_text(encoding="utf-8"))
        if isinstance(raw, dict):
            current = raw
    except Exception:
        current = {}
    current["layer"] = layer
    FLOAT_PLACE.write_text(json.dumps(current), encoding="utf-8")


def our_float_pid() -> int:
    pid = read_pid(FLOAT_PID)
    if pid_alive(pid):
        return pid
    for item in matching_pids("float_win.py"):
        if pid_alive(item):
            FLOAT_PID.write_text(str(item), encoding="utf-8")
            return item
    return 0


def float_running() -> bool:
    return bool(our_float_pid())


def start_float() -> str | None:
    if float_running():
        return None
    error = ensure_source()
    if error:
        return error
    STATE.mkdir(parents=True, exist_ok=True)
    log = open(FLOAT_LOG, "ab")
    env = os.environ.copy()
    env["NV_FLOAT_URL"] = current_page() + "/"
    proc = subprocess.Popen(
        [python_exe(), str(FLOAT)],
        cwd=str(ROOT),
        stdout=log,
        stderr=log,
        env=env,
        creationflags=CREATE_NO_WINDOW,
    )
    FLOAT_PID.write_text(str(proc.pid), encoding="utf-8")
    for _ in range(40):
        if float_running():
            return None
        if proc.poll() is not None:
            return "The floating skyline stopped right after starting."
        time.sleep(0.1)
    return "The floating skyline did not become ready."


def stop_float() -> None:
    pids = set(matching_pids("float_win.py"))
    pid = our_float_pid()
    if pid:
        pids.add(pid)
    for item in pids:
        stop_pid(item)
    FLOAT_PID.unlink(missing_ok=True)


def restart_float_if_open() -> None:
    if not float_running():
        return
    stop_float()
    start_float()


def proxy_ready() -> bool:
    try:
        with urllib.request.urlopen(LINK.page + "/api/status", timeout=2) as response:
            return response.status == 200
    except Exception:
        return False


def ensure_linux() -> str | None:
    saved = load_connect(CONNECT_FILE)
    try:
        LINK.configure(saved["address"], saved["password"])
    except ValueError as exc:
        return str(exc)
    if not proxy_ready():
        LINK.stop()
    return LINK.start()


def apply_local_source() -> str | None:
    payload = {"dataSource": "public" if read_mode() == "public" else "local"}
    if save_settings(payload) is None:
        return "Could not switch the local watcher to this source."
    return None


def ensure_source() -> str | None:
    if read_mode() == "linux":
        stop_watcher()
        return ensure_linux()
    LINK.stop()
    error = start_watcher()
    if error:
        return error
    return apply_local_source()


def source_running() -> bool:
    if read_mode() == "linux":
        return LINK.connected() or port_open(8766)
    return watcher_running()


def fetch_settings() -> dict:
    if read_mode() == "linux":
        return LINK.fetch_settings()
    try:
        with urllib.request.urlopen(SETTINGS_URL, timeout=1.5) as response:
            data = json.loads(response.read().decode("utf-8"))
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def save_settings(payload: dict) -> dict | None:
    if read_mode() == "linux":
        return LINK.save_settings(payload)
    body = json.dumps(payload).encode("utf-8")
    request = urllib.request.Request(
        SETTINGS_URL,
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=1.5) as response:
            data = json.loads(response.read().decode("utf-8"))
        return data if isinstance(data, dict) else None
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError):
        return None


def lan_address() -> str:
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sock.connect(("1.1.1.1", 80))
        return sock.getsockname()[0]
    except OSError:
        return "this computer"
    finally:
        sock.close()


def remote_help_text() -> str:
    password_path = STATE / "remote-password"
    try:
        password = password_path.read_text(encoding="utf-8").strip()
    except OSError:
        password = ""
    if not password:
        return "Start this computer's watcher, then open Settings again to see the other-computer address and password."
    return f"On the other computer, open http://{lan_address()}:{PORT} and enter this password: {password}"


def pythonw_exe() -> str:
    exe = Path(sys.executable)
    if exe.name.lower() == "python.exe":
        candidate = exe.with_name("pythonw.exe")
        if candidate.exists():
            return str(candidate)
    return str(exe)


def autostart_enabled() -> bool:
    return AUTOSTART_LINK.exists()


def set_autostart(enabled: bool) -> str | None:
    if not enabled:
        AUTOSTART_LINK.unlink(missing_ok=True)
        return None
    AUTOSTART_LINK.parent.mkdir(parents=True, exist_ok=True)
    script = ROOT / "tray" / "windows_tray.py"
    command = (
        "$s = (New-Object -ComObject WScript.Shell).CreateShortcut([string]$env:NV_LINK); "
        "$s.TargetPath = [string]$env:NV_TARGET; "
        "$s.Arguments = [string]$env:NV_ARGS; "
        "$s.WorkingDirectory = [string]$env:NV_WORKDIR; "
        "$s.WindowStyle = 7; "
        "$s.Save()"
    )
    env = os.environ.copy()
    env["NV_LINK"] = str(AUTOSTART_LINK)
    env["NV_TARGET"] = pythonw_exe()
    env["NV_ARGS"] = f'"{script}" --autostart'
    env["NV_WORKDIR"] = str(ROOT)
    try:
        subprocess.check_call(
            ["powershell", "-NoProfile", "-Command", command],
            env=env,
            creationflags=CREATE_NO_WINDOW,
        )
    except Exception:
        return "Could not add Node Visualizer to Windows startup."
    if not AUTOSTART_LINK.exists():
        return "Could not add Node Visualizer to Windows startup."
    return None


def wait_for_source(seconds: float = 120.0) -> str | None:
    deadline = time.time() + seconds
    last = "The local network PC is not answering."
    while time.time() < deadline:
        last = ensure_source()
        if not last:
            return None
        time.sleep(3)
    return last


def already_running() -> bool:
    STATE.mkdir(parents=True, exist_ok=True)
    if LOCK_FILE.exists():
        pid = read_pid(LOCK_FILE)
        if pid_alive(pid):
            return True
    LOCK_FILE.write_text(str(os.getpid()), encoding="utf-8")
    return False


class SettingsWindow:
    def __init__(self, tray: "TrayApp") -> None:
        self.tray = tray
        self.win = tk.Toplevel()
        self.win.title("Node Visualizer Settings")
        self.win.geometry("560x860")
        self.win.protocol("WM_DELETE_WINDOW", self.close)
        canvas = tk.Canvas(self.win, highlightthickness=0)
        scroll = ttk.Scrollbar(self.win, orient="vertical", command=canvas.yview)
        self.body = ttk.Frame(canvas, padding=16)
        self.body.bind("<Configure>", lambda _e: canvas.configure(scrollregion=canvas.bbox("all")))
        canvas.create_window((0, 0), window=self.body, anchor="nw")
        canvas.configure(yscrollcommand=scroll.set)
        canvas.pack(side="left", fill="both", expand=True)
        scroll.pack(side="right", fill="y")

        self._heading("What you are seeing")
        for line in (
            "Small burst: this node cast a vote.",
            "Medium burst: this node proposed a block.",
            "Grand burst: this node won a block proposal.",
            "Red antenna light: a new block was created.",
            "Blue windows: network votes arrived on the network.",
            "Amber windows: a block proposal arrived on the network.",
            "Sailboat: no-block chance. Left is 100%, right is 1%. It sinks at 0%.",
            "Heart moon: this node sent a heartbeat. It stays for one minute.",
            "Ducks: one duck for each block this node won. Every fifth duck is a mallard.",
        ):
            ttk.Label(self.body, text=line, wraplength=440).pack(anchor="w")

        self._heading("Where the node data comes from")
        self.mode = tk.StringVar(value=read_mode())
        mode_row = ttk.Frame(self.body)
        mode_row.pack(fill="x", pady=4)
        ttk.Radiobutton(mode_row, text="This computer", value="local", variable=self.mode, command=self.on_mode).pack(side="left", padx=(0, 12))
        ttk.Radiobutton(mode_row, text="Local network PC", value="linux", variable=self.mode, command=self.on_mode).pack(side="left", padx=(0, 12))
        ttk.Radiobutton(mode_row, text="Public address", value="public", variable=self.mode, command=self.on_mode).pack(side="left")

        self.linux_box = ttk.Frame(self.body)
        self.linux_box.pack(fill="x", pady=6)
        saved = load_connect(CONNECT_FILE)
        ttk.Label(self.linux_box, text="Local network PC address").pack(anchor="w")
        self.address = ttk.Entry(self.linux_box)
        self.address.insert(0, saved["address"])
        self.address.pack(fill="x")
        ttk.Label(self.linux_box, text="Password from the local network PC").pack(anchor="w", pady=(8, 0))
        self.password = ttk.Entry(self.linux_box, show="*")
        self.password.insert(0, saved["password"])
        self.password.pack(fill="x")
        ttk.Button(self.linux_box, text="Connect", command=self.on_connect).pack(anchor="w", pady=8)
        self.linux_status = ttk.Label(self.linux_box, text=LINK.status_text(), wraplength=440)
        self.linux_status.pack(anchor="w")

        self.public_box = ttk.Frame(self.body)
        ttk.Label(self.public_box, text="Algorand address. Separate more than one address with a comma.").pack(anchor="w")
        self.public_addresses = ttk.Entry(self.public_box)
        self.public_addresses.pack(fill="x", pady=(4, 0))
        self.public_addresses.bind("<Return>", lambda _event: self.on_public_addresses())
        self.public_addresses.bind("<FocusOut>", lambda _event: self.save_public_addresses(open_page=False))
        ttk.Button(self.public_box, text="Use these addresses", command=self.on_public_addresses).pack(anchor="w", pady=8)
        self.public_box.pack(fill="x", pady=6)

        self.local_node_box = ttk.Frame(self.body)
        ttk.Label(self.local_node_box, text="Node folder").pack(anchor="w")
        ttk.Label(
            self.local_node_box,
            text="Leave this on automatic search unless the node files are in a different folder.",
            wraplength=440,
        ).pack(anchor="w")
        self.node_dir = ttk.Entry(self.local_node_box)
        self.node_dir.pack(fill="x", pady=(4, 0))
        node_buttons = ttk.Frame(self.local_node_box)
        node_buttons.pack(fill="x", pady=6)
        ttk.Button(node_buttons, text="Choose folder", command=self.on_choose_node_dir).pack(side="left")
        ttk.Button(node_buttons, text="Use this folder", command=self.on_node_dir).pack(side="left", padx=(8, 0))
        ttk.Button(node_buttons, text="Use automatic search", command=self.on_node_dir_auto).pack(side="left", padx=(8, 0))
        self.node_dir_note = ttk.Label(self.local_node_box, text="", wraplength=440)
        self.node_dir_note.pack(anchor="w")
        self.local_node_box.pack(fill="x", pady=6)

        self.after_source = self._heading("Desktop background")
        ttk.Label(
            self.body,
            text="Put the live skyline behind your windows and desktop icons. After sleep or a display change, turn it on again if it disappears.",
            wraplength=440,
        ).pack(anchor="w")
        self.background_button = ttk.Button(self.body, text="Use as desktop background", command=self.on_background)
        self.background_button.pack(anchor="w", pady=6)
        self._heading("Floating skyline")
        ttk.Label(
            self.body,
            text="Open the skyline in a borderless window. Drag it to move it, and drag an edge to resize it. It stays open until you close it.",
            wraplength=440,
        ).pack(anchor="w")
        self.float_layer = tk.StringVar(value=read_float_place()["layer"])
        self._choices(FLOAT_LAYERS, self.float_layer, self.on_float_layer)
        self.float_button = ttk.Button(self.body, text="Open floating skyline", command=self.on_float)
        self.float_button.pack(anchor="w", pady=6)
        self.autostart = tk.BooleanVar(value=autostart_enabled())
        ttk.Checkbutton(
            self.body,
            text="Start when this PC starts",
            variable=self.autostart,
            command=self.on_autostart,
        ).pack(anchor="w", pady=(8, 0))
        ttk.Label(
            self.body,
            text="After you log in, reconnect to the local network PC and put that skyline back on the desktop. That computer needs to stay on.",
            wraplength=440,
        ).pack(anchor="w")

        self.local_share = ttk.Frame(self.body)
        self.local_share.pack(fill="x")
        self._heading("Other computer", parent=self.local_share)
        self.share_note = ttk.Label(self.local_share, text=remote_help_text(), wraplength=440)
        self.share_note.pack(anchor="w")

        self._heading("Style")
        self.style = tk.StringVar()
        self._choices(STYLES, self.style, self.on_style)
        self._heading("Aspect Ratio")
        self.view = tk.StringVar()
        self._choices(VIEWS, self.view, self.on_view)
        self._heading("Color scheme")
        ttk.Label(self.body, text="Keep one scheme, or let the colors follow the time of day. Times use this computer's clock.", wraplength=440).pack(anchor="w")
        self.scheme_mode = tk.StringVar()
        self._choices(SCHEME_MODES, self.scheme_mode, self.on_scheme_mode)
        self.scheme = tk.StringVar()
        self._choices(SCHEMES, self.scheme, self.on_scheme)
        self.time_box = ttk.Frame(self.body)
        self.time_box.pack(fill="x", pady=4)
        self.time_entries = {}
        for value, label in SCHEMES:
            row = ttk.Frame(self.time_box)
            row.pack(fill="x", pady=2)
            ttk.Label(row, text=label, width=10).pack(side="left")
            start = ttk.Entry(row, width=7)
            end = ttk.Entry(row, width=7)
            start.pack(side="left")
            ttk.Label(row, text=" to ").pack(side="left")
            end.pack(side="left")
            start.bind("<FocusOut>", self.on_scheme_times)
            end.bind("<FocusOut>", self.on_scheme_times)
            start.bind("<Return>", self.on_scheme_times)
            end.bind("<Return>", self.on_scheme_times)
            self.time_entries[value] = (start, end)
        self.time_note = ttk.Label(self.time_box, text="Each scheme needs a start and end, like 06:00. A range can cross midnight.", wraplength=440)
        self.time_note.pack(anchor="w")

        self.frame_rate_heading = self._heading("Frame rate")
        ttk.Label(self.body, text="Lower is easier on the computer. 120 only helps if the screen can show it.", wraplength=440).pack(anchor="w")
        self.fps = tk.StringVar()
        self._choices(tuple((str(v), lab) for v, lab in FPS_CHOICES), self.fps, self.on_fps)
        self._heading("Particles")
        ttk.Label(self.body, text="How many sparks appear in the fireworks.", wraplength=440).pack(anchor="w")
        self.particles = tk.StringVar()
        self._choices(PARTICLE_CHOICES, self.particles, self.on_particles)
        self._heading("Reflections")
        ttk.Label(self.body, text="The mirrored skyline and lights on the water.", wraplength=440).pack(anchor="w")
        self.reflections = tk.StringVar()
        self._choices(REFLECTION_CHOICES, self.reflections, self.on_reflections)
        self._heading("Ducks")
        ttk.Label(
            self.body,
            text="Each duck is one block this node won over the selected time frame. Every fifth duck is a mallard. 24h resets every day at the time entered below (24 hour time). 7D resets every Monday at the set time. Month resets on the 1st at the set time.",
            wraplength=440,
        ).pack(anchor="w")
        self.duck_window = tk.StringVar()
        self._choices(DUCK_WINDOWS, self.duck_window, self.on_duck_window)
        reset_row = ttk.Frame(self.body)
        reset_row.pack(fill="x", pady=4)
        ttk.Label(reset_row, text="Reset time").pack(side="left")
        self.duck_reset = ttk.Entry(reset_row, width=7)
        self.duck_reset.pack(side="left", padx=(8, 0))
        self.duck_reset.bind("<FocusOut>", self.on_duck_reset)
        self.duck_reset.bind("<Return>", self.on_duck_reset)
        self.duck_reset_note = ttk.Label(self.body, text="Use a time like 00:00.")
        self.duck_reset_note.pack(anchor="w")
        ttk.Button(self.body, text="Test Block Win Animation", command=self.on_test).pack(anchor="w", pady=(12, 4))
        ttk.Button(self.body, text="Test Heartbeat Animation", command=self.on_heartbeat_test).pack(anchor="w")
        self.refresh_choices()
        self._toggle_mode_boxes()

    def _heading(self, text: str, parent: tk.Misc | None = None) -> ttk.Label:
        label = ttk.Label(parent or self.body, text=text, font=("Segoe UI", 11, "bold"))
        label.pack(anchor="w", pady=(14, 4))
        return label

    def _choices(self, choices: tuple, variable: tk.StringVar, command) -> None:
        row = ttk.Frame(self.body)
        row.pack(fill="x", pady=2)
        for value, label in choices:
            ttk.Radiobutton(row, text=label, value=str(value), variable=variable, command=command).pack(side="left", padx=(0, 8))

    def _toggle_mode_boxes(self) -> None:
        mode = self.mode.get()
        if mode == "linux":
            self.linux_box.pack(fill="x", pady=6, before=self.after_source)
            self.public_box.pack_forget()
            self.local_node_box.pack_forget()
            self.local_share.pack_forget()
        elif mode == "public":
            self.linux_box.pack_forget()
            self.public_box.pack(fill="x", pady=6, before=self.after_source)
            self.local_node_box.pack_forget()
            self.local_share.pack_forget()
        else:
            self.linux_box.pack_forget()
            self.public_box.pack_forget()
            self.local_node_box.pack(fill="x", pady=6, before=self.after_source)
            self.local_share.pack(fill="x")
            self.share_note.configure(text=remote_help_text())

    def refresh_choices(self) -> None:
        data = fetch_settings()
        self.style.set(data.get("style") if data.get("style") in dict(STYLES) else "default")
        view = shown_view(data.get("view"))
        self.view.set(view or "")
        self.fps.set(str(data.get("fps") if data.get("fps") in dict(FPS_CHOICES) else 30))
        self.particles.set(data.get("particles") if data.get("particles") in dict(PARTICLE_CHOICES) else "normal")
        self.reflections.set(data.get("reflections") if data.get("reflections") in dict(REFLECTION_CHOICES) else "full")
        self.duck_window.set(data.get("duckWindow") if data.get("duckWindow") in dict(DUCK_WINDOWS) else "24h")
        if self.win.focus_get() is not self.duck_reset:
            self.duck_reset.delete(0, "end")
            self.duck_reset.insert(0, str(data.get("duckReset") or "00:00"))
        self.scheme_mode.set(data.get("schemeMode") if data.get("schemeMode") in dict(SCHEME_MODES) else "manual")
        self.scheme.set(data.get("scheme") if data.get("scheme") in dict(SCHEMES) else "twilight")
        times = data.get("schemeTimes") if isinstance(data.get("schemeTimes"), dict) else DEFAULT_SCHEME_TIMES
        for value, (start, end) in self.time_entries.items():
            span = times.get(value) if isinstance(times.get(value), dict) else DEFAULT_SCHEME_TIMES[value]
            if self.win.focus_get() not in (start, end):
                start.delete(0, "end")
                start.insert(0, str(span.get("start") or DEFAULT_SCHEME_TIMES[value]["start"]))
                end.delete(0, "end")
                end.insert(0, str(span.get("end") or DEFAULT_SCHEME_TIMES[value]["end"]))
        if self.scheme_mode.get() == "clock":
            self.time_box.pack(fill="x", pady=4, before=self.frame_rate_heading)
        else:
            self.time_box.pack_forget()
        self.background_button.configure(text="Stop desktop background" if wallpaper_running() else "Use as desktop background")
        self.float_button.configure(text="Close floating skyline" if float_running() else "Open floating skyline")
        self.float_layer.set(read_float_place()["layer"])
        self.autostart.set(autostart_enabled())
        self.linux_status.configure(text=LINK.status_text())
        self.mode.set(read_mode())
        if self.win.focus_get() is not self.public_addresses:
            saved = str(data.get("publicAddresses") or "")
            if saved or not self.public_addresses.get().strip():
                self.public_addresses.delete(0, "end")
                self.public_addresses.insert(0, saved)
        if self.win.focus_get() is not self.node_dir:
            shown = str(data.get("nodeDir") or data.get("nodeDirFound") or "")
            self.node_dir.delete(0, "end")
            self.node_dir.insert(0, shown)
        if data.get("nodeDir") and not data.get("nodeDirSavedOk"):
            self.node_dir_note.configure(text="That chosen folder was not found. Choose the folder that holds the node files.")
        elif data.get("nodeDirOk"):
            found = str(data.get("nodeDirFound") or "")
            if data.get("nodeDir"):
                self.node_dir_note.configure(text=f"Using the chosen folder: {found}")
            else:
                self.node_dir_note.configure(text=f"Found automatically: {found}")
        else:
            self.node_dir_note.configure(text="No node folder was found. Choose the folder that holds the node files.")
        self._toggle_mode_boxes()

    def on_mode(self) -> None:
        keep_background = wallpaper_running() or WALLPAPER_FLAG.exists()
        write_mode(self.mode.get())
        stop_wallpaper()
        error = ensure_source()
        if error:
            self.tray.notify("Could not switch", error)
        else:
            if keep_background:
                background_error = start_wallpaper()
                if background_error:
                    self.tray.notify("Could not use desktop background", background_error)
            if self.mode.get() == "public":
                webbrowser.open(current_page())
        restart_float_if_open()
        self.refresh_choices()
        self.tray.refresh()

    def on_connect(self) -> None:
        save_connect(CONNECT_FILE, self.address.get().strip(), self.password.get())
        write_mode("linux")
        self.mode.set("linux")
        keep_background = wallpaper_running() or WALLPAPER_FLAG.exists()
        stop_wallpaper()
        stop_watcher()
        error = ensure_linux()
        if error:
            self.tray.notify("Could not connect", error)
        else:
            self.tray.notify("Node Visualizer", "Connected to the local network PC.")
            webbrowser.open(LINK.page)
            if keep_background:
                background_error = start_wallpaper()
                if background_error:
                    self.tray.notify("Could not use desktop background", background_error)
        restart_float_if_open()
        self.refresh_choices()
        self.tray.refresh()

    def _save(self, payload: dict) -> bool:
        if save_settings(payload) is None:
            self.tray.notify("Could not save", "Start or connect, then try Settings again.")
            return False
        self.refresh_choices()
        return True

    def on_style(self) -> None:
        self._save({"style": self.style.get()})

    def on_view(self) -> None:
        self._save({"view": stored_view(self.view.get())})

    def save_public_addresses(self, open_page: bool = True) -> None:
        if self.mode.get() != "public" and not open_page:
            return
        addresses = self.public_addresses.get().strip()
        if not addresses:
            return
        write_mode("public")
        self.mode.set("public")
        keep_background = wallpaper_running() or WALLPAPER_FLAG.exists()
        error = ensure_source()
        if error:
            self.tray.notify("Could not start", error)
            return
        if not self._save({"dataSource": "public", "publicAddresses": addresses}):
            self.tray.notify("Could not use those addresses", "Check the Algorand address, then try again.")
            return
        if keep_background and not wallpaper_running():
            background_error = start_wallpaper()
            if background_error:
                self.tray.notify("Could not use desktop background", background_error)
        restart_float_if_open()
        if open_page:
            webbrowser.open(current_page())

    def on_public_addresses(self) -> None:
        self.save_public_addresses(open_page=True)

    def restart_local_watcher(self) -> str | None:
        stop_watcher()
        return start_watcher()

    def on_choose_node_dir(self) -> None:
        chosen = filedialog.askdirectory(parent=self.win, title="Choose the node folder")
        if not chosen:
            return
        self.node_dir.delete(0, "end")
        self.node_dir.insert(0, chosen)
        self.on_node_dir()

    def on_node_dir(self) -> None:
        if save_settings({"nodeDir": self.node_dir.get().strip()}) is None:
            self.tray.notify("Could not use that folder", "Choose the folder that holds the node files, then try again.")
            return
        error = self.restart_local_watcher()
        if error:
            self.tray.notify("Could not start", error)
            return
        self.refresh_choices()

    def on_node_dir_auto(self) -> None:
        self.node_dir.delete(0, "end")
        if save_settings({"nodeDir": ""}) is None:
            self.tray.notify("Could not save", "Start the watcher, then try Settings again.")
            return
        error = self.restart_local_watcher()
        if error:
            self.tray.notify("Could not start", error)
            return
        self.refresh_choices()

    def on_fps(self) -> None:
        self._save({"fps": int(self.fps.get())})

    def on_particles(self) -> None:
        self._save({"particles": self.particles.get()})

    def on_reflections(self) -> None:
        self._save({"reflections": self.reflections.get()})

    def on_duck_window(self) -> None:
        self._save({"duckWindow": self.duck_window.get()})

    def on_duck_reset(self, _event=None) -> None:
        reset = clean_clock(self.duck_reset.get())
        if not reset:
            self.duck_reset_note.configure(text="Use a time like 00:00.")
            return
        if save_settings({"duckReset": reset}) is None:
            self.tray.notify("Could not save", "Start or connect, then try Settings again.")
            return
        self.duck_reset_note.configure(text="Use a time like 00:00.")

    def on_scheme_mode(self) -> None:
        self._save({"schemeMode": self.scheme_mode.get()})

    def on_scheme(self) -> None:
        self._save({"scheme": self.scheme.get(), "schemeMode": "manual"})

    def on_scheme_times(self, _event=None) -> None:
        times = {}
        for value, (start, end) in self.time_entries.items():
            start_text = clean_clock(start.get())
            end_text = clean_clock(end.get())
            if not start_text or not end_text or start_text == end_text:
                self.time_note.configure(text="Use times like 06:00, and make each start different from its end.")
                return
            times[value] = {"start": start_text, "end": end_text}
        if save_settings({"schemeTimes": times}) is None:
            self.tray.notify("Could not save", "Start or connect, then try Settings again.")
            return
        self.time_note.configure(text="Each scheme needs a start and end, like 06:00. A range can cross midnight.")

    def on_float_layer(self) -> None:
        write_float_layer(self.float_layer.get())

    def on_float(self) -> None:
        if float_running():
            stop_float()
            self.refresh_choices()
            return
        write_float_layer(self.float_layer.get())
        error = start_float()
        if error:
            self.tray.notify("Could not open floating skyline", error)
        self.refresh_choices()

    def on_background(self) -> None:
        if wallpaper_running():
            stop_wallpaper()
        else:
            error = start_wallpaper()
            if error:
                self.tray.notify("Could not use desktop background", error)
                return
        self.refresh_choices()

    def on_autostart(self) -> None:
        enabled = bool(self.autostart.get())
        error = set_autostart(enabled)
        if error:
            self.autostart.set(autostart_enabled())
            self.tray.notify("Could not change startup", error)
            return
        if enabled:
            WALLPAPER_FLAG.write_text("on", encoding="utf-8")
            if not wallpaper_running():
                start_wallpaper()
            self.tray.notify("Node Visualizer", "This PC will start the skyline after you log in.")
        else:
            self.tray.notify("Node Visualizer", "This PC will not start the skyline by itself.")
        self.refresh_choices()

    def on_test(self) -> None:
        if save_settings({"test": True}) is None:
            self.tray.notify("Could not play", "Open the skyline, then try again.")

    def on_heartbeat_test(self) -> None:
        if save_settings({"heartbeatTest": True}) is None:
            self.tray.notify("Could not play", "Open the skyline, then try again.")

    def close(self) -> None:
        self.tray.settings = None
        self.win.destroy()


def clean_clock(value: str) -> str | None:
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


class TrayApp:
    def __init__(self) -> None:
        self.settings: SettingsWindow | None = None
        self.root = tk.Tk()
        self.root.withdraw()
        image = Image.open(ICON)
        self.icon = pystray.Icon(
            "node-visualizer",
            image,
            "Node Visualizer",
            menu=pystray.Menu(
                pystray.MenuItem(lambda _item: self.status_label(), None, enabled=False),
                pystray.MenuItem("Open skyline", self.on_open),
                pystray.MenuItem("Start", self.on_start),
                pystray.MenuItem("Stop", self.on_stop),
                pystray.MenuItem("Settings", self.on_settings),
                pystray.Menu.SEPARATOR,
                pystray.MenuItem("Close tray", self.on_quit),
            ),
        )

    def status_label(self) -> str:
        if read_mode() == "linux":
            return LINK.status_text()
        return "Running" if watcher_running() else "Stopped"

    def notify(self, title: str, body: str) -> None:
        try:
            self.icon.notify(body, title)
        except Exception:
            pass

    def refresh(self) -> None:
        try:
            self.icon.update_menu()
        except Exception:
            pass

    def on_start(self, _icon=None, _item=None) -> None:
        error = ensure_source()
        self.refresh()
        if error:
            self.notify("Could not start", error)
        else:
            self.notify("Node Visualizer", "Ready.")

    def on_stop(self, _icon=None, _item=None) -> None:
        stop_wallpaper()
        if read_mode() == "linux":
            LINK.stop()
            self.notify("Node Visualizer", "Disconnected from the local network PC.")
        else:
            error = stop_watcher()
            if error:
                self.notify("Could not stop", error)
            else:
                self.notify("Node Visualizer", "Watcher stopped.")
        self.refresh()

    def on_settings(self, _icon=None, _item=None) -> None:
        error = ensure_source()
        if error and read_mode() != "linux":
            self.notify("Could not start", error)
            return
        self.root.after(0, self._show_settings)

    def _show_settings(self) -> None:
        if self.settings is not None:
            self.settings.win.lift()
            self.settings.refresh_choices()
            return
        self.settings = SettingsWindow(self)

    def on_open(self, _icon=None, _item=None) -> None:
        error = ensure_source()
        if error:
            self.notify("Could not open", error)
            if read_mode() in {"linux", "public"}:
                self.root.after(0, self._show_settings)
            return
        webbrowser.open(current_page())

    def on_quit(self, _icon=None, _item=None) -> None:
        stop_wallpaper()
        stop_float()
        LINK.stop()
        self.icon.stop()
        self.root.after(0, self.root.destroy)

    def run(self) -> None:
        self.icon.run_detached()
        self.root.mainloop()


def retry_wallpaper() -> None:
    while True:
        if not WALLPAPER_FLAG.exists():
            return
        if not ensure_source() and not start_wallpaper():
            return
        time.sleep(5)


def main() -> None:
    autostart = "--autostart" in sys.argv
    error = wait_for_source() if autostart else ensure_source()
    if already_running():
        if not error and not autostart:
            webbrowser.open(current_page())
        return
    app = TrayApp()
    if error:
        app.notify("Node Visualizer", error)
        if not autostart:
            app.root.after(200, app._show_settings)
    elif not autostart:
        webbrowser.open(current_page())
    try:
        if WALLPAPER_FLAG.exists() and not error:
            start_wallpaper()
        elif autostart and error:
            threading.Thread(target=retry_wallpaper, daemon=True).start()
        app.run()
    finally:
        try:
            if LOCK_FILE.read_text(encoding="utf-8").strip() == str(os.getpid()):
                LOCK_FILE.unlink(missing_ok=True)
        except Exception:
            pass
        LINK.stop()


if __name__ == "__main__":
    main()
