#!/usr/bin/env python3
"""Desktop tray control for Node Visualizer.

Watches a node on this computer, or shows and controls another computer.
It does not change Algorand node settings.
"""

from __future__ import annotations

import json
import os
import signal
import socket
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
import webbrowser
from pathlib import Path

import gi

gi.require_version("Gtk", "3.0")
gi.require_version("AyatanaAppIndicator3", "0.1")
from gi.repository import AyatanaAppIndicator3, GLib, Gtk

sys.path.insert(0, str(Path(__file__).resolve().parent))
from remote_view import LinuxLink, load_connect, port_open as proxy_port_open, save_connect

ROOT = Path(__file__).resolve().parents[1]
RUN = ROOT / "run.sh"
ICON = ROOT / "tray" / "icon.png"
STATE = Path.home() / ".local/share/node-visualizer"
PID_FILE = STATE / "watcher.pid"
LOG_FILE = STATE / "watcher.log"
LOCK_FILE = STATE / "tray.lock"
WALLPAPER = ROOT / "tray" / "wallpaper.py"
WALLPAPER_PID = STATE / "wallpaper.pid"
WALLPAPER_FLAG = STATE / "wallpaper.on"
WALLPAPER_LOG = STATE / "wallpaper.log"
FLOAT = ROOT / "tray" / "float.py"
FLOAT_PID = STATE / "float.pid"
FLOAT_LOG = STATE / "float.log"
FLOAT_GEOM = STATE / "float-window.json"
FLOAT_LAYER = STATE / "float-layer"
FLOAT_LAYERS = (
    ("normal", "Normal window"),
    ("above", "Above normal windows"),
    ("top", "Above everything, including full-screen apps"),
)
MODE_FILE = STATE / "linux-mode.json"
CONNECT_FILE = STATE / "other-connect.json"
AUTOSTART_FILE = Path.home() / ".config/autostart/node-visualizer.desktop"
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
LINK = LinuxLink()
DEFAULT_SCHEME_TIMES = {
    "dawn": {"start": "06:00", "end": "09:00"},
    "daylight": {"start": "09:00", "end": "17:00"},
    "dusk": {"start": "17:00", "end": "20:00"},
    "twilight": {"start": "20:00", "end": "06:00"},
}


def watcher_pids() -> list[int]:
    found: list[int] = []
    for entry in Path("/proc").iterdir():
        if not entry.name.isdigit():
            continue
        try:
            cmd = (entry / "cmdline").read_bytes().replace(b"\0", b" ").decode("utf-8", "replace")
            cwd = Path(os.readlink(entry / "cwd"))
        except Exception:
            continue
        if "collector/server.py" not in cmd:
            continue
        if cwd == ROOT or str(ROOT / "collector" / "server.py") in cmd:
            found.append(int(entry.name))
    return found


def port_open() -> bool:
    try:
        with socket.create_connection((HOST, PORT), timeout=0.3):
            return True
    except OSError:
        return False


def running() -> bool:
    return bool(watcher_pids()) and port_open()


def start_watcher() -> str | None:
    if running():
        return None
    if port_open() and not watcher_pids():
        return "Port 8765 is already in use by another program."
    STATE.mkdir(parents=True, exist_ok=True)
    log = open(LOG_FILE, "ab")
    proc = subprocess.Popen(
        [str(RUN)],
        cwd=str(ROOT),
        stdout=log,
        stderr=log,
        start_new_session=True,
    )
    PID_FILE.write_text(str(proc.pid), encoding="utf-8")
    for _ in range(40):
        if running():
            return None
        if proc.poll() is not None:
            return "The watcher stopped right after starting. See watcher.log."
        time.sleep(0.1)
    return "The watcher did not become ready."


def stop_watcher() -> str | None:
    pids = watcher_pids()
    if not pids:
        PID_FILE.unlink(missing_ok=True)
        return None
    for pid in pids:
        try:
            os.kill(pid, signal.SIGTERM)
        except ProcessLookupError:
            pass
    for _ in range(30):
        if not watcher_pids():
            PID_FILE.unlink(missing_ok=True)
            return None
        time.sleep(0.1)
    for pid in watcher_pids():
        try:
            os.kill(pid, signal.SIGKILL)
        except ProcessLookupError:
            pass
    PID_FILE.unlink(missing_ok=True)
    if watcher_pids():
        return "The watcher did not stop."
    return None


def read_mode() -> str:
    try:
        data = json.loads(MODE_FILE.read_text(encoding="utf-8"))
        mode = data.get("mode")
        if mode in {"local", "other", "public"}:
            return mode
    except Exception:
        pass
    return "local"


def write_mode(mode: str) -> None:
    STATE.mkdir(parents=True, exist_ok=True)
    MODE_FILE.write_text(json.dumps({"mode": mode}), encoding="utf-8")


def current_page() -> str:
    if read_mode() == "other":
        return LINK.page
    return PAGE


def apply_local_source() -> None:
    save_settings({"dataSource": "public" if read_mode() == "public" else "local"})


def proxy_ready() -> bool:
    try:
        with urllib.request.urlopen(LINK.page + "/api/status", timeout=2) as response:
            return response.status == 200
    except Exception:
        return False


def ensure_other() -> str | None:
    saved = load_connect(CONNECT_FILE)
    try:
        LINK.configure(saved["address"], saved["password"])
    except ValueError as exc:
        return str(exc)
    if not proxy_ready():
        LINK.stop()
    return LINK.start()


def ensure_source() -> str | None:
    if read_mode() == "other":
        stop_watcher()
        return ensure_other()
    LINK.stop()
    error = start_watcher()
    if error:
        return error
    apply_local_source()
    if fetch_settings().get("dataSource") != ("public" if read_mode() == "public" else "local"):
        return "Could not switch the local watcher to this source."
    return None


def source_running() -> bool:
    if read_mode() == "other":
        return LINK.connected() or proxy_port_open(8766)
    return running()


def wait_for_source(seconds: float = 120.0) -> str | None:
    deadline = time.time() + seconds
    last = "The local network PC is not answering."
    while time.time() < deadline:
        last = ensure_source()
        if not last:
            return None
        time.sleep(3)
    return last


def autostart_enabled() -> bool:
    return AUTOSTART_FILE.exists()


def set_autostart(enabled: bool) -> str | None:
    if not enabled:
        AUTOSTART_FILE.unlink(missing_ok=True)
        return None
    AUTOSTART_FILE.parent.mkdir(parents=True, exist_ok=True)
    script = ROOT / "tray" / "tray.py"
    AUTOSTART_FILE.write_text(
        "\n".join(
            [
                "[Desktop Entry]",
                "Type=Application",
                "Name=Node Visualizer",
                f'Exec=python3 "{script}" --autostart',
                f"Path={ROOT}",
                "X-GNOME-Autostart-enabled=true",
                "",
            ]
        ),
        encoding="utf-8",
    )
    return None


def fetch_settings() -> dict:
    if read_mode() == "other":
        return LINK.fetch_settings()
    try:
        with urllib.request.urlopen(SETTINGS_URL, timeout=1.5) as response:
            data = json.loads(response.read().decode("utf-8"))
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def save_settings(payload: dict) -> dict | None:
    if read_mode() == "other":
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


def notify(title: str, body: str) -> None:
    subprocess.Popen(
        ["notify-send", "--app-name=Node Visualizer", title, body],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


class Tray:
    def __init__(self) -> None:
        self.indicator = AyatanaAppIndicator3.Indicator.new(
            "node-visualizer",
            str(ICON),
            AyatanaAppIndicator3.IndicatorCategory.APPLICATION_STATUS,
        )
        self.indicator.set_status(AyatanaAppIndicator3.IndicatorStatus.ACTIVE)
        self.indicator.set_title("Node Visualizer")
        self.menu = Gtk.Menu()

        self.status_item = Gtk.MenuItem(label="Stopped")
        self.status_item.set_sensitive(False)
        self.open_item = Gtk.MenuItem(label="Open skyline")
        self.start_item = Gtk.MenuItem(label="Start")
        self.stop_item = Gtk.MenuItem(label="Stop")
        self.settings_item = Gtk.MenuItem(label="Settings")
        quit_item = Gtk.MenuItem(label="Close tray")
        self.settings_window = None

        self.open_item.connect("activate", self.on_open)
        self.start_item.connect("activate", self.on_start)
        self.stop_item.connect("activate", self.on_stop)
        self.settings_item.connect("activate", self.on_settings)
        quit_item.connect("activate", self.on_quit)

        for item in (
            self.status_item,
            self.open_item,
            self.start_item,
            self.stop_item,
            self.settings_item,
            Gtk.SeparatorMenuItem(),
            quit_item,
        ):
            self.menu.append(item)
        self.menu.show_all()
        self.indicator.set_menu(self.menu)
        self.refresh()
        GLib.timeout_add_seconds(2, self.refresh)

    def refresh(self) -> bool:
        if read_mode() == "other":
            self.status_item.set_label(LINK.status_text())
            self.start_item.set_sensitive(not LINK.connected())
            self.stop_item.set_sensitive(LINK.connected() or proxy_port_open(8766))
            return True
        on = running()
        self.status_item.set_label("Running" if on else "Stopped")
        self.start_item.set_sensitive(not on)
        self.stop_item.set_sensitive(on)
        return True

    def on_start(self, _item: Gtk.MenuItem) -> None:
        error = ensure_source()
        self.refresh()
        if error:
            notify("Could not start", error)
        else:
            notify("Node Visualizer", "Ready.")

    def on_stop(self, _item: Gtk.MenuItem) -> None:
        stop_wallpaper()
        if read_mode() == "other":
            LINK.stop()
            notify("Node Visualizer", "Disconnected from the local network PC.")
        else:
            error = stop_watcher()
            if error:
                notify("Could not stop", error)
            else:
                notify("Node Visualizer", "Watcher stopped.")
        self.refresh()

    def on_settings(self, _item: Gtk.MenuItem) -> None:
        error = ensure_source()
        self.refresh()
        if error and read_mode() != "other":
            notify("Could not start", error)
            return
        if self.settings_window is not None:
            self.settings_window.present()
            return
        self.settings_window = SettingsWindow(self)

    def on_open(self, _item: Gtk.MenuItem) -> None:
        error = ensure_source()
        self.refresh()
        if error:
            notify("Could not open", error)
            return
        webbrowser.open(current_page())

    def on_quit(self, _item: Gtk.MenuItem) -> None:
        stop_wallpaper()
        LINK.stop()
        Gtk.main_quit()


class SettingsWindow(Gtk.Window):
    def __init__(self, tray: Tray) -> None:
        super().__init__(title="Node Visualizer Settings")
        self.tray = tray
        self.set_default_size(560, 920)
        self.set_icon_from_file(str(ICON))
        self.connect("destroy", self.on_destroy)

        scrolled = Gtk.ScrolledWindow()
        scrolled.set_policy(Gtk.PolicyType.NEVER, Gtk.PolicyType.AUTOMATIC)
        self.add(scrolled)

        box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=10)
        box.set_border_width(16)
        scrolled.add(box)

        box.pack_start(self.heading("What you are seeing"), False, False, 0)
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
            label = Gtk.Label(label=line, xalign=0)
            label.set_line_wrap(True)
            box.pack_start(label, False, False, 0)

        box.pack_start(self.heading("Where the node data comes from"), False, False, 0)
        mode_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
        self.local_mode = Gtk.RadioButton.new_with_label_from_widget(None, "This computer")
        self.other_mode = Gtk.RadioButton.new_with_label_from_widget(self.local_mode, "Local network PC")
        self.public_mode = Gtk.RadioButton.new_with_label_from_widget(self.local_mode, "Public address")
        if read_mode() == "other":
            self.other_mode.set_active(True)
        elif read_mode() == "public":
            self.public_mode.set_active(True)
        else:
            self.local_mode.set_active(True)
        self.local_mode.connect("toggled", self.on_mode)
        self.other_mode.connect("toggled", self.on_mode)
        self.public_mode.connect("toggled", self.on_mode)
        mode_row.pack_start(self.local_mode, False, False, 0)
        mode_row.pack_start(self.other_mode, False, False, 0)
        mode_row.pack_start(self.public_mode, False, False, 0)
        box.pack_start(mode_row, False, False, 0)

        self.other_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=6)
        saved = load_connect(CONNECT_FILE)
        self.other_box.pack_start(Gtk.Label(label="Local network PC address", xalign=0), False, False, 0)
        self.address = Gtk.Entry()
        self.address.set_text(saved["address"])
        self.other_box.pack_start(self.address, False, False, 0)
        self.other_box.pack_start(Gtk.Label(label="Password from the local network PC", xalign=0), False, False, 0)
        self.password = Gtk.Entry()
        self.password.set_visibility(False)
        self.password.set_text(saved["password"])
        self.other_box.pack_start(self.password, False, False, 0)
        connect = Gtk.Button(label="Connect")
        connect.connect("clicked", self.on_connect)
        self.other_box.pack_start(connect, False, False, 0)
        self.other_status = Gtk.Label(label=LINK.status_text(), xalign=0)
        self.other_status.set_line_wrap(True)
        self.other_box.pack_start(self.other_status, False, False, 0)
        box.pack_start(self.other_box, False, False, 0)

        self.public_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=6)
        public_note = Gtk.Label(label="Algorand address. Separate more than one address with a comma.", xalign=0)
        public_note.set_line_wrap(True)
        self.public_box.pack_start(public_note, False, False, 0)
        self.public_addresses = Gtk.Entry()
        self.public_addresses.connect("activate", self.on_public_addresses)
        self.public_addresses.connect("focus-out-event", self.on_public_focus)
        self.public_box.pack_start(self.public_addresses, False, False, 0)
        use_addresses = Gtk.Button(label="Use these addresses")
        use_addresses.connect("clicked", self.on_public_addresses)
        self.public_box.pack_start(use_addresses, False, False, 0)
        box.pack_start(self.public_box, False, False, 0)

        self.node_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=6)
        self.node_box.pack_start(Gtk.Label(label="Node folder", xalign=0), False, False, 0)
        node_note = Gtk.Label(
            label="Leave this on automatic search unless the node files are in a different folder.",
            xalign=0,
        )
        node_note.set_line_wrap(True)
        self.node_box.pack_start(node_note, False, False, 0)
        self.node_dir = Gtk.Entry()
        self.node_box.pack_start(self.node_dir, False, False, 0)
        node_buttons = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
        choose_folder = Gtk.Button(label="Choose folder")
        choose_folder.connect("clicked", self.on_choose_node_dir)
        use_folder = Gtk.Button(label="Use this folder")
        use_folder.connect("clicked", self.on_node_dir)
        use_auto = Gtk.Button(label="Use automatic search")
        use_auto.connect("clicked", self.on_node_dir_auto)
        node_buttons.pack_start(choose_folder, False, False, 0)
        node_buttons.pack_start(use_folder, False, False, 0)
        node_buttons.pack_start(use_auto, False, False, 0)
        self.node_box.pack_start(node_buttons, False, False, 0)
        self.node_dir_note = Gtk.Label(label="", xalign=0)
        self.node_dir_note.set_line_wrap(True)
        self.node_box.pack_start(self.node_dir_note, False, False, 0)
        box.pack_start(self.node_box, False, False, 0)

        box.pack_start(self.heading("Desktop background"), False, False, 0)
        background_note = Gtk.Label(
            label="Put the live skyline behind your windows and desktop icons. Your normal windows stay usable.",
            xalign=0,
        )
        background_note.set_line_wrap(True)
        box.pack_start(background_note, False, False, 0)
        self.background_button = Gtk.Button(label="Use as desktop background")
        self.background_button.connect("clicked", self.on_background)
        box.pack_start(self.background_button, False, False, 0)
        self.autostart = Gtk.CheckButton(label="Start when this computer starts")
        self.autostart.set_active(autostart_enabled())
        self.autostart.connect("toggled", self.on_autostart)
        box.pack_start(self.autostart, False, False, 0)
        autostart_note = Gtk.Label(
            label="After you log in, start the skyline again. If Local network PC is selected, reconnect and put that skyline back on the desktop.",
            xalign=0,
        )
        autostart_note.set_line_wrap(True)
        box.pack_start(autostart_note, False, False, 0)

        box.pack_start(self.heading("Floating skyline"), False, False, 0)
        float_note = Gtk.Label(
            label="Open the skyline in its own window with no title bar. Drag the window to move it. Drag an edge to resize it. Right-click the window and choose Close. It stays open until you close it. The last size and place are remembered.",
            xalign=0,
        )
        float_note.set_line_wrap(True)
        box.pack_start(float_note, False, False, 0)
        self.float_layer_buttons = {}
        saved_layer = read_float_layer()
        first_layer = None
        for value, label in FLOAT_LAYERS:
            button = Gtk.RadioButton.new_with_label_from_widget(first_layer, label)
            if first_layer is None:
                first_layer = button
            button.set_active(value == saved_layer)
            button.connect("toggled", self.on_float_layer, value)
            box.pack_start(button, False, False, 0)
            self.float_layer_buttons[value] = button
        self.float_button = Gtk.Button(label="Open floating skyline")
        self.float_button.connect("clicked", self.on_float)
        box.pack_start(self.float_button, False, False, 0)

        self.share_heading = self.heading("Share with another computer")
        box.pack_start(self.share_heading, False, False, 0)
        self.remote_note = Gtk.Label(label=remote_help_text(), xalign=0)
        self.remote_note.set_line_wrap(True)
        self.remote_note.set_selectable(True)
        box.pack_start(self.remote_note, False, False, 0)

        box.pack_start(self.heading("Style"), False, False, 0)
        self.style_buttons = self.choice_row(box, STYLES, self.on_style)

        box.pack_start(self.heading("Aspect Ratio"), False, False, 0)
        self.view_buttons = self.choice_row(box, VIEWS, self.on_view)

        box.pack_start(self.heading("Color scheme"), False, False, 0)
        scheme_note = Gtk.Label(
            label="Keep one scheme, or let the colors follow the time of day. Times use this computer's clock.",
            xalign=0,
        )
        scheme_note.set_line_wrap(True)
        box.pack_start(scheme_note, False, False, 0)
        self.scheme_mode_buttons = self.choice_row(box, SCHEME_MODES, self.on_scheme_mode)
        self.scheme_buttons = self.choice_row(box, SCHEMES, self.on_scheme)
        self.scheme_time_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=6)
        box.pack_start(self.scheme_time_box, False, False, 0)
        self.scheme_time_entries = {}
        for value, label in SCHEMES:
            row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
            name = Gtk.Label(label=label, xalign=0)
            name.set_size_request(80, -1)
            start = Gtk.Entry()
            start.set_width_chars(6)
            start.set_placeholder_text("06:00")
            end = Gtk.Entry()
            end.set_width_chars(6)
            end.set_placeholder_text("09:00")
            start.connect("activate", self.on_scheme_times)
            end.connect("activate", self.on_scheme_times)
            start.connect("focus-out-event", self.on_scheme_times_focus)
            end.connect("focus-out-event", self.on_scheme_times_focus)
            row.pack_start(name, False, False, 0)
            row.pack_start(start, False, False, 0)
            row.pack_start(Gtk.Label(label="to"), False, False, 0)
            row.pack_start(end, False, False, 0)
            self.scheme_time_box.pack_start(row, False, False, 0)
            self.scheme_time_entries[value] = (start, end)
        self.scheme_time_note = Gtk.Label(label="Each scheme needs a start and end, like 06:00. A range can cross midnight.", xalign=0)
        self.scheme_time_note.set_line_wrap(True)
        self.scheme_time_box.pack_start(self.scheme_time_note, False, False, 0)

        box.pack_start(self.heading("Frame rate"), False, False, 0)
        fps_note = Gtk.Label(label="Lower is easier on the computer. 120 only helps if the screen can show it.", xalign=0)
        fps_note.set_line_wrap(True)
        box.pack_start(fps_note, False, False, 0)
        self.fps_buttons = self.choice_row(box, FPS_CHOICES, self.on_fps)

        box.pack_start(self.heading("Particles"), False, False, 0)
        particle_note = Gtk.Label(label="How many sparks appear in the fireworks.", xalign=0)
        particle_note.set_line_wrap(True)
        box.pack_start(particle_note, False, False, 0)
        self.particle_buttons = self.choice_row(box, PARTICLE_CHOICES, self.on_particles)

        box.pack_start(self.heading("Reflections"), False, False, 0)
        reflection_note = Gtk.Label(label="The mirrored skyline and lights on the water.", xalign=0)
        reflection_note.set_line_wrap(True)
        box.pack_start(reflection_note, False, False, 0)
        self.reflection_buttons = self.choice_row(box, REFLECTION_CHOICES, self.on_reflections)

        box.pack_start(self.heading("Ducks"), False, False, 0)
        duck_note = Gtk.Label(
            label="Each duck is one block this node won over the selected time frame. Every fifth duck is a mallard. 24h resets every day at the time entered below (24 hour time). 7D resets every Monday at the set time. Month resets on the 1st at the set time.",
            xalign=0,
        )
        duck_note.set_line_wrap(True)
        box.pack_start(duck_note, False, False, 0)
        self.duck_buttons = self.choice_row(box, DUCK_WINDOWS, self.on_duck_window)
        reset_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
        reset_row.pack_start(Gtk.Label(label="Reset time"), False, False, 0)
        self.duck_reset = Gtk.Entry()
        self.duck_reset.set_width_chars(7)
        self.duck_reset.connect("activate", self.on_duck_reset)
        self.duck_reset.connect("focus-out-event", self.on_duck_reset_focus)
        reset_row.pack_start(self.duck_reset, False, False, 0)
        box.pack_start(reset_row, False, False, 0)
        self.duck_reset_note = Gtk.Label(label="Use a time like 00:00.", xalign=0)
        box.pack_start(self.duck_reset_note, False, False, 0)

        test = Gtk.Button(label="Test Block Win Animation")
        test.connect("clicked", self.on_test)
        box.pack_start(test, False, False, 6)

        heartbeat = Gtk.Button(label="Test Heartbeat Animation")
        heartbeat.connect("clicked", self.on_heartbeat_test)
        box.pack_start(heartbeat, False, False, 0)

        self.refresh_choices()
        self.show_all()
        self.refresh_choices()
        GLib.timeout_add_seconds(1, self.refresh_float_button)

    def refresh_float_button(self) -> bool:
        if not self.get_visible():
            return False
        self.float_button.set_label(
            "Close floating skyline" if float_running() else "Open floating skyline"
        )
        return True

    def heading(self, text: str) -> Gtk.Label:
        label = Gtk.Label(xalign=0)
        label.set_markup(f"<b>{text}</b>")
        return label

    def choice_row(self, box: Gtk.Box, choices: tuple, handler) -> dict:
        row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
        buttons = {}
        for value, label in choices:
            button = Gtk.ToggleButton(label=label)
            button.connect("toggled", handler, value)
            row.pack_start(button, True, True, 0)
            buttons[value] = button
        box.pack_start(row, False, False, 0)
        return buttons

    def refresh_choices(self) -> None:
        data = fetch_settings()
        style = data.get("style") if data.get("style") in dict(STYLES) else "default"
        view = shown_view(data.get("view"))
        fps = data.get("fps") if data.get("fps") in dict(FPS_CHOICES) else 30
        particles = data.get("particles") if data.get("particles") in dict(PARTICLE_CHOICES) else "normal"
        reflections = data.get("reflections") if data.get("reflections") in dict(REFLECTION_CHOICES) else "full"
        duck_window = data.get("duckWindow") if data.get("duckWindow") in dict(DUCK_WINDOWS) else "24h"
        duck_reset = data.get("duckReset") if isinstance(data.get("duckReset"), str) else "00:00"
        scheme_mode = data.get("schemeMode") if data.get("schemeMode") in dict(SCHEME_MODES) else "manual"
        scheme = data.get("scheme") if data.get("scheme") in dict(SCHEMES) else "twilight"
        scheme_times = data.get("schemeTimes") if isinstance(data.get("schemeTimes"), dict) else DEFAULT_SCHEME_TIMES
        for value, button in self.style_buttons.items():
            button.handler_block_by_func(self.on_style)
            button.set_active(value == style)
            button.handler_unblock_by_func(self.on_style)
        for value, button in self.view_buttons.items():
            button.handler_block_by_func(self.on_view)
            button.set_active(value == view)
            button.handler_unblock_by_func(self.on_view)
        for value, button in self.fps_buttons.items():
            button.handler_block_by_func(self.on_fps)
            button.set_active(value == fps)
            button.handler_unblock_by_func(self.on_fps)
        for value, button in self.particle_buttons.items():
            button.handler_block_by_func(self.on_particles)
            button.set_active(value == particles)
            button.handler_unblock_by_func(self.on_particles)
        for value, button in self.reflection_buttons.items():
            button.handler_block_by_func(self.on_reflections)
            button.set_active(value == reflections)
            button.handler_unblock_by_func(self.on_reflections)
        for value, button in self.duck_buttons.items():
            button.handler_block_by_func(self.on_duck_window)
            button.set_active(value == duck_window)
            button.handler_unblock_by_func(self.on_duck_window)
        if not self.duck_reset.has_focus():
            self.duck_reset.set_text(duck_reset)
        self.background_button.set_label(
            "Stop desktop background" if wallpaper_running() else "Use as desktop background"
        )
        saved_layer = read_float_layer()
        for value, button in self.float_layer_buttons.items():
            button.handler_block_by_func(self.on_float_layer)
            button.set_active(value == saved_layer)
            button.handler_unblock_by_func(self.on_float_layer)
        self.float_button.set_label(
            "Close floating skyline" if float_running() else "Open floating skyline"
        )
        self.autostart.handler_block_by_func(self.on_autostart)
        self.autostart.set_active(autostart_enabled())
        self.autostart.handler_unblock_by_func(self.on_autostart)
        self.other_status.set_text(LINK.status_text())
        self.remote_note.set_text(remote_help_text())
        mode = read_mode()
        if mode == "other":
            self.other_box.show_all()
            self.public_box.hide()
            self.node_box.hide()
            self.share_heading.hide()
            self.remote_note.hide()
        elif mode == "public":
            self.other_box.hide()
            self.public_box.show_all()
            self.node_box.hide()
            self.share_heading.hide()
            self.remote_note.hide()
        else:
            self.other_box.hide()
            self.public_box.hide()
            self.node_box.show_all()
            self.share_heading.show()
            self.remote_note.show()
        for value, button in self.scheme_mode_buttons.items():
            button.handler_block_by_func(self.on_scheme_mode)
            button.set_active(value == scheme_mode)
            button.handler_unblock_by_func(self.on_scheme_mode)
        for value, button in self.scheme_buttons.items():
            button.handler_block_by_func(self.on_scheme)
            button.set_active(value == scheme)
            button.set_sensitive(scheme_mode == "manual")
            button.handler_unblock_by_func(self.on_scheme)
        for value, (start, end) in self.scheme_time_entries.items():
            span = scheme_times.get(value) if isinstance(scheme_times.get(value), dict) else DEFAULT_SCHEME_TIMES[value]
            if not start.has_focus():
                start.set_text(str(span.get("start") or DEFAULT_SCHEME_TIMES[value]["start"]))
            if not end.has_focus():
                end.set_text(str(span.get("end") or DEFAULT_SCHEME_TIMES[value]["end"]))
        if scheme_mode == "clock":
            self.scheme_time_box.show_all()
        else:
            self.scheme_time_box.hide()
        if not self.public_addresses.has_focus():
            saved = str(data.get("publicAddresses") or "")
            if saved or not self.public_addresses.get_text().strip():
                self.public_addresses.set_text(saved)
        if not self.node_dir.has_focus():
            self.node_dir.set_text(str(data.get("nodeDir") or data.get("nodeDirFound") or ""))
        if data.get("nodeDir") and not data.get("nodeDirSavedOk"):
            self.node_dir_note.set_text("That chosen folder was not found. Choose the folder that holds the node files.")
        elif data.get("nodeDirOk"):
            found = str(data.get("nodeDirFound") or "")
            if data.get("nodeDir"):
                self.node_dir_note.set_text(f"Using the chosen folder: {found}")
            else:
                self.node_dir_note.set_text(f"Found automatically: {found}")
        else:
            self.node_dir_note.set_text("No node folder was found. Choose the folder that holds the node files.")

    def on_style(self, button: Gtk.ToggleButton, value: str) -> None:
        if not button.get_active():
            button.set_active(True)
            return
        if save_settings({"style": value}) is None:
            notify("Could not save", "Start or connect, then try Settings again.")
            return
        self.refresh_choices()

    def on_view(self, button: Gtk.ToggleButton, value: str) -> None:
        if not button.get_active():
            button.set_active(True)
            return
        if save_settings({"view": stored_view(value)}) is None:
            notify("Could not save", "Start or connect, then try Settings again.")
            return
        self.refresh_choices()

    def on_public_focus(self, _entry: Gtk.Entry, _event) -> bool:
        if read_mode() == "public" and self.public_addresses.get_text().strip():
            self.save_public_addresses(open_page=False)
        return False

    def save_public_addresses(self, open_page: bool = True) -> None:
        write_mode("public")
        self.local_mode.handler_block_by_func(self.on_mode)
        self.other_mode.handler_block_by_func(self.on_mode)
        self.public_mode.handler_block_by_func(self.on_mode)
        self.public_mode.set_active(True)
        self.local_mode.handler_unblock_by_func(self.on_mode)
        self.other_mode.handler_unblock_by_func(self.on_mode)
        self.public_mode.handler_unblock_by_func(self.on_mode)
        error = ensure_source()
        if error:
            notify("Could not start", error)
            return
        if save_settings({"dataSource": "public", "publicAddresses": self.public_addresses.get_text().strip()}) is None:
            notify("Could not use those addresses", "Check the Algorand address, then try again.")
            return
        if open_page:
            webbrowser.open(current_page())
        self.refresh_choices()
        self.tray.refresh()

    def on_public_addresses(self, _button=None) -> None:
        self.save_public_addresses(open_page=True)

    def restart_local_watcher(self) -> str | None:
        stop_watcher()
        return start_watcher()

    def on_choose_node_dir(self, _button: Gtk.Button) -> None:
        dialog = Gtk.FileChooserDialog(
            title="Choose the node folder",
            parent=self,
            action=Gtk.FileChooserAction.SELECT_FOLDER,
        )
        dialog.add_button("Cancel", Gtk.ResponseType.CANCEL)
        dialog.add_button("Choose", Gtk.ResponseType.OK)
        response = dialog.run()
        chosen = dialog.get_filename() if response == Gtk.ResponseType.OK else ""
        dialog.destroy()
        if not chosen:
            return
        self.node_dir.set_text(chosen)
        self.on_node_dir(None)

    def on_node_dir(self, _button: Gtk.Button | None) -> None:
        if save_settings({"nodeDir": self.node_dir.get_text().strip()}) is None:
            notify("Could not use that folder", "Choose the folder that holds the node files, then try again.")
            return
        error = self.restart_local_watcher()
        if error:
            notify("Could not start", error)
            return
        self.refresh_choices()

    def on_node_dir_auto(self, _button: Gtk.Button) -> None:
        self.node_dir.set_text("")
        if save_settings({"nodeDir": ""}) is None:
            notify("Could not save", "Start the watcher, then try Settings again.")
            return
        error = self.restart_local_watcher()
        if error:
            notify("Could not start", error)
            return
        self.refresh_choices()

    def on_fps(self, button: Gtk.ToggleButton, value: int) -> None:
        if not button.get_active():
            button.set_active(True)
            return
        if save_settings({"fps": value}) is None:
            notify("Could not save", "Start or connect, then try Settings again.")
            return
        self.refresh_choices()

    def on_particles(self, button: Gtk.ToggleButton, value: str) -> None:
        if not button.get_active():
            button.set_active(True)
            return
        if save_settings({"particles": value}) is None:
            notify("Could not save", "Start or connect, then try Settings again.")
            return
        self.refresh_choices()

    def on_scheme_mode(self, button: Gtk.ToggleButton, value: str) -> None:
        if not button.get_active():
            button.set_active(True)
            return
        if save_settings({"schemeMode": value}) is None:
            notify("Could not save", "Start or connect, then try Settings again.")
            return
        self.refresh_choices()

    def on_scheme(self, button: Gtk.ToggleButton, value: str) -> None:
        if not button.get_active():
            button.set_active(True)
            return
        if save_settings({"scheme": value, "schemeMode": "manual"}) is None:
            notify("Could not save", "Start or connect, then try Settings again.")
            return
        self.refresh_choices()

    def clean_clock(self, value: str) -> str | None:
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

    def on_scheme_times_focus(self, _entry: Gtk.Entry, _event) -> bool:
        self.on_scheme_times(_entry)
        return False

    def on_scheme_times(self, _entry: Gtk.Entry) -> None:
        times = {}
        for value, (start, end) in self.scheme_time_entries.items():
            start_text = self.clean_clock(start.get_text())
            end_text = self.clean_clock(end.get_text())
            if not start_text or not end_text or start_text == end_text:
                self.scheme_time_note.set_text("Use times like 06:00, and make each start different from its end.")
                return
            times[value] = {"start": start_text, "end": end_text}
        if save_settings({"schemeTimes": times}) is None:
            notify("Could not save", "Start or connect, then try Settings again.")
            return
        self.scheme_time_note.set_text("Each scheme needs a start and end, like 06:00. A range can cross midnight.")
        self.refresh_choices()

    def on_duck_window(self, button: Gtk.ToggleButton, value: str) -> None:
        if not button.get_active():
            button.set_active(True)
            return
        if save_settings({"duckWindow": value}) is None:
            notify("Could not save", "Start or connect, then try Settings again.")
            return
        self.refresh_choices()

    def on_duck_reset_focus(self, _entry: Gtk.Entry, _event) -> bool:
        self.on_duck_reset(_entry)
        return False

    def on_duck_reset(self, _entry: Gtk.Entry) -> None:
        reset = self.clean_clock(self.duck_reset.get_text())
        if not reset:
            self.duck_reset_note.set_text("Use a time like 00:00.")
            return
        if save_settings({"duckReset": reset}) is None:
            notify("Could not save", "Start or connect, then try Settings again.")
            return
        self.duck_reset_note.set_text("Use a time like 00:00.")
        self.refresh_choices()

    def on_reflections(self, button: Gtk.ToggleButton, value: str) -> None:
        if not button.get_active():
            button.set_active(True)
            return
        if save_settings({"reflections": value}) is None:
            notify("Could not save", "Start or connect, then try Settings again.")
            return
        self.refresh_choices()

    def on_mode(self, button: Gtk.RadioButton) -> None:
        if not button.get_active():
            return
        if self.public_mode.get_active():
            write_mode("public")
        elif self.other_mode.get_active():
            write_mode("other")
        else:
            write_mode("local")
        keep_background = wallpaper_running() or WALLPAPER_FLAG.exists()
        stop_wallpaper()
        error = ensure_source()
        if error:
            notify("Could not switch", error)
        else:
            if keep_background:
                background_error = start_wallpaper()
                if background_error:
                    notify("Could not use desktop background", background_error)
            if float_running():
                stop_float()
                float_error = start_float()
                if float_error:
                    notify("Could not open floating skyline", float_error)
            if read_mode() == "public":
                webbrowser.open(current_page())
        self.refresh_choices()
        self.tray.refresh()

    def on_connect(self, _button: Gtk.Button) -> None:
        save_connect(CONNECT_FILE, self.address.get_text().strip(), self.password.get_text())
        write_mode("other")
        self.local_mode.handler_block_by_func(self.on_mode)
        self.other_mode.handler_block_by_func(self.on_mode)
        self.public_mode.handler_block_by_func(self.on_mode)
        self.other_mode.set_active(True)
        self.local_mode.handler_unblock_by_func(self.on_mode)
        self.other_mode.handler_unblock_by_func(self.on_mode)
        self.public_mode.handler_unblock_by_func(self.on_mode)
        stop_wallpaper()
        error = ensure_source()
        if error:
            notify("Could not connect", error)
        else:
            notify("Node Visualizer", "Connected to the local network PC.")
            webbrowser.open(LINK.page)
        self.refresh_choices()
        self.tray.refresh()

    def on_autostart(self, _button: Gtk.CheckButton) -> None:
        enabled = self.autostart.get_active()
        error = set_autostart(enabled)
        if error:
            self.autostart.set_active(autostart_enabled())
            notify("Could not change startup", error)
            return
        if enabled:
            STATE.mkdir(parents=True, exist_ok=True)
            WALLPAPER_FLAG.write_text("on", encoding="utf-8")
            if not wallpaper_running():
                start_wallpaper()
            notify("Node Visualizer", "This computer will start the skyline after you log in.")
        else:
            notify("Node Visualizer", "This computer will not start the skyline by itself.")
        self.refresh_choices()

    def on_background(self, _button: Gtk.Button) -> None:
        if wallpaper_running():
            stop_wallpaper()
        else:
            error = start_wallpaper()
            if error:
                notify("Could not use desktop background", error)
                return
        self.refresh_choices()

    def on_float_layer(self, button: Gtk.RadioButton, value: str) -> None:
        if not button.get_active():
            return
        write_float_layer(value)
        if float_running():
            FLOAT_LAYER.write_text(value, encoding="utf-8")

    def on_float(self, _button: Gtk.Button) -> None:
        if float_running():
            stop_float()
        else:
            error = start_float()
            if error:
                notify("Could not open floating skyline", error)
                return
        self.refresh_choices()

    def on_test(self, _button: Gtk.Button) -> None:
        if save_settings({"test": True}) is None:
            notify("Could not play", "Open the skyline, then try again.")

    def on_heartbeat_test(self, _button: Gtk.Button) -> None:
        if save_settings({"heartbeatTest": True}) is None:
            notify("Could not play", "Open the skyline, then try again.")

    def on_destroy(self, _window: Gtk.Window) -> None:
        self.tray.settings_window = None


def read_float_layer() -> str:
    try:
        layer = FLOAT_LAYER.read_text(encoding="utf-8").strip()
    except OSError:
        layer = ""
    if layer in dict(FLOAT_LAYERS):
        return layer
    try:
        data = json.loads(FLOAT_GEOM.read_text(encoding="utf-8"))
        layer = data.get("layer")
    except Exception:
        layer = ""
    return layer if layer in dict(FLOAT_LAYERS) else "normal"


def write_float_layer(layer: str) -> None:
    if layer not in dict(FLOAT_LAYERS):
        layer = "normal"
    STATE.mkdir(parents=True, exist_ok=True)
    FLOAT_LAYER.write_text(layer, encoding="utf-8")
    try:
        data = json.loads(FLOAT_GEOM.read_text(encoding="utf-8"))
        if not isinstance(data, dict):
            data = {}
    except Exception:
        data = {}
    data["layer"] = layer
    FLOAT_GEOM.write_text(json.dumps(data), encoding="utf-8")


def float_pids() -> list[int]:
    found: list[int] = []
    for entry in Path("/proc").iterdir():
        if not entry.name.isdigit():
            continue
        try:
            cmd = (entry / "cmdline").read_bytes().replace(b"\0", b" ").decode("utf-8", "replace")
        except Exception:
            continue
        if "tray/float.py" in cmd:
            found.append(int(entry.name))
    return found


def float_running() -> bool:
    return bool(float_pids())


def start_float() -> str | None:
    if float_running():
        return None
    error = ensure_source()
    if error:
        return error
    STATE.mkdir(parents=True, exist_ok=True)
    write_float_layer(read_float_layer())
    log = open(FLOAT_LOG, "ab")
    env = os.environ.copy()
    env["NV_FLOAT_URL"] = current_page()
    env["NV_FLOAT_LAYER"] = read_float_layer()
    proc = subprocess.Popen(
        ["python3", str(FLOAT)],
        cwd=str(ROOT),
        stdout=log,
        stderr=log,
        env=env,
        start_new_session=True,
    )
    FLOAT_PID.write_text(str(proc.pid), encoding="utf-8")
    for _ in range(30):
        if float_running():
            return None
        if proc.poll() is not None:
            return "The floating skyline stopped right after starting."
        time.sleep(0.1)
    return "The floating skyline did not become ready."


def stop_float() -> None:
    for pid in float_pids():
        try:
            os.killpg(pid, signal.SIGTERM)
        except ProcessLookupError:
            pass
        except PermissionError:
            try:
                os.kill(pid, signal.SIGTERM)
            except ProcessLookupError:
                pass
    for _ in range(20):
        if not float_pids():
            break
        time.sleep(0.1)
    for pid in float_pids():
        try:
            os.killpg(pid, signal.SIGKILL)
        except ProcessLookupError:
            pass
        except PermissionError:
            try:
                os.kill(pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
    FLOAT_PID.unlink(missing_ok=True)


def wallpaper_pids() -> list[int]:
    found: list[int] = []
    for entry in Path("/proc").iterdir():
        if not entry.name.isdigit():
            continue
        try:
            cmd = (entry / "cmdline").read_bytes().replace(b"\0", b" ").decode("utf-8", "replace")
        except Exception:
            continue
        if "tray/wallpaper.py" in cmd:
            found.append(int(entry.name))
    return found


def wallpaper_running() -> bool:
    return bool(wallpaper_pids())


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
        ["python3", str(WALLPAPER)],
        cwd=str(ROOT),
        stdout=log,
        stderr=log,
        env=env,
        start_new_session=True,
    )
    WALLPAPER_PID.write_text(str(proc.pid), encoding="utf-8")
    for _ in range(30):
        if wallpaper_running():
            WALLPAPER_FLAG.write_text("on", encoding="utf-8")
            return None
        if proc.poll() is not None:
            return "The desktop background stopped right after starting."
        time.sleep(0.1)
    return "The desktop background did not become ready."


def stop_wallpaper() -> None:
    for pid in wallpaper_pids():
        try:
            os.killpg(pid, signal.SIGTERM)
        except ProcessLookupError:
            pass
        except PermissionError:
            try:
                os.kill(pid, signal.SIGTERM)
            except ProcessLookupError:
                pass
    for _ in range(20):
        if not wallpaper_pids():
            break
        time.sleep(0.1)
    for pid in wallpaper_pids():
        try:
            os.killpg(pid, signal.SIGKILL)
        except ProcessLookupError:
            pass
        except PermissionError:
            try:
                os.kill(pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
    WALLPAPER_PID.unlink(missing_ok=True)
    WALLPAPER_FLAG.unlink(missing_ok=True)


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
        return "Start the watcher, then open Settings again to see the other-computer address and password."
    return (
        f"On the other computer, open http://{lan_address()}:{PORT} and enter this password: {password}"
    )


def already_running() -> bool:
    STATE.mkdir(parents=True, exist_ok=True)
    if LOCK_FILE.exists():
        try:
            pid = int(LOCK_FILE.read_text(encoding="utf-8").strip())
            os.kill(pid, 0)
            return True
        except Exception:
            pass
    LOCK_FILE.write_text(str(os.getpid()), encoding="utf-8")
    return False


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
    try:
        if error and not autostart:
            notify("Could not start", error)
        elif not autostart:
            webbrowser.open(current_page())
        if WALLPAPER_FLAG.exists() and not error:
            start_wallpaper()
        elif autostart and error:
            threading.Thread(target=retry_wallpaper, daemon=True).start()
        tray = Tray()
        if error and not autostart and read_mode() == "other":
            tray.on_settings(tray.settings_item)
        Gtk.main()
    finally:
        try:
            if LOCK_FILE.read_text(encoding="utf-8").strip() == str(os.getpid()):
                LOCK_FILE.unlink(missing_ok=True)
        except Exception:
            pass
        LINK.stop()


if __name__ == "__main__":
    main()
