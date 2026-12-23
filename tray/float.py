#!/usr/bin/env python3
"""Show the Node Visualizer as a floating skyline window.

This window only displays the skyline. It does not touch the Algorand node.
"""

from __future__ import annotations

import ctypes
import ctypes.util
import json
import os
import signal
from pathlib import Path

import gi

gi.require_version("Gtk", "3.0")
gi.require_version("Gdk", "3.0")
gi.require_version("WebKit2", "4.1")
from gi.repository import Gdk, GLib, Gtk, WebKit2

STATE = Path.home() / ".local/share/node-visualizer"
GEOM_FILE = STATE / "float-window.json"
LAYER_FILE = STATE / "float-layer"
PAGE = os.environ.get("NV_FLOAT_URL") or "http://127.0.0.1:8765"
LAYERS = ("normal", "above", "top")
EDGE = 8
MIN_WIDTH = 320
MIN_HEIGHT = 180
DEFAULT_WIDTH = 960
DEFAULT_HEIGHT = 540


def read_layer() -> str:
    try:
        layer = LAYER_FILE.read_text(encoding="utf-8").strip()
    except OSError:
        layer = ""
    if layer in LAYERS:
        return layer
    env_layer = os.environ.get("NV_FLOAT_LAYER", "").strip()
    if env_layer in LAYERS:
        return env_layer
    saved = load_saved()
    layer = saved.get("layer")
    return layer if layer in LAYERS else "normal"


class XClientMessageEvent(ctypes.Structure):
    _fields_ = [
        ("type", ctypes.c_int),
        ("serial", ctypes.c_ulong),
        ("send_event", ctypes.c_int),
        ("display", ctypes.c_void_p),
        ("window", ctypes.c_ulong),
        ("message_type", ctypes.c_ulong),
        ("format", ctypes.c_int),
        ("data", ctypes.c_long * 5),
    ]


class X11:
    def __init__(self) -> None:
        self.lib = ctypes.cdll.LoadLibrary(ctypes.util.find_library("X11"))
        self.lib.XOpenDisplay.restype = ctypes.c_void_p
        self.lib.XDefaultRootWindow.argtypes = [ctypes.c_void_p]
        self.lib.XDefaultRootWindow.restype = ctypes.c_ulong
        self.lib.XInternAtom.argtypes = [ctypes.c_void_p, ctypes.c_char_p, ctypes.c_int]
        self.lib.XInternAtom.restype = ctypes.c_ulong
        self.lib.XSendEvent.argtypes = [
            ctypes.c_void_p,
            ctypes.c_ulong,
            ctypes.c_int,
            ctypes.c_long,
            ctypes.c_void_p,
        ]
        self.lib.XFlush.argtypes = [ctypes.c_void_p]
        self.display = self.lib.XOpenDisplay(None)
        self.root = self.lib.XDefaultRootWindow(self.display) if self.display else 0

    def atom(self, name: bytes) -> int:
        return self.lib.XInternAtom(self.display, name, 0)

    def set_above(self, window: int, above: bool) -> None:
        if not self.display or not window:
            return
        event = XClientMessageEvent()
        event.type = 33
        event.window = window
        event.message_type = self.atom(b"_NET_WM_STATE")
        event.format = 32
        event.data[0] = 1 if above else 0
        event.data[1] = self.atom(b"_NET_WM_STATE_ABOVE")
        event.data[2] = 0
        event.data[3] = 1
        message = ctypes.cast(ctypes.pointer(event), ctypes.c_void_p)
        self.lib.XSendEvent(self.display, self.root, 0, (1 << 20) | (1 << 19), message)
        self.lib.XFlush(self.display)


X11_DISPLAY = X11()


def load_saved() -> dict:
    try:
        data = json.loads(GEOM_FILE.read_text(encoding="utf-8"))
    except Exception:
        return {}
    return data if isinstance(data, dict) else {}


def save_saved(data: dict) -> None:
    STATE.mkdir(parents=True, exist_ok=True)
    current = load_saved()
    current.update(data)
    GEOM_FILE.write_text(json.dumps(current), encoding="utf-8")


def monitor_rects() -> list[tuple[int, int, int, int]]:
    display = Gdk.Display.get_default()
    rects: list[tuple[int, int, int, int]] = []
    if display is None:
        return rects
    for index in range(display.get_n_monitors()):
        geo = display.get_monitor(index).get_geometry()
        rects.append((geo.x, geo.y, geo.width, geo.height))
    return rects


def place_on_screen(x: int, y: int, width: int, height: int) -> tuple[int, int, int, int]:
    width = max(MIN_WIDTH, width)
    height = max(MIN_HEIGHT, height)
    rects = monitor_rects()
    if not rects:
        return x, y, width, height
    visible = False
    for mx, my, mw, mh in rects:
        if x + 40 < mx + mw and x + width - 40 > mx and y + 40 < my + mh and y + height - 40 > my:
            visible = True
            break
    if visible:
        return x, y, width, height
    mx, my, mw, mh = rects[0]
    width = min(width, max(MIN_WIDTH, mw - 80))
    height = min(height, max(MIN_HEIGHT, mh - 80))
    return mx + 40, my + 40, width, height


class FloatWindow(Gtk.Window):
    def __init__(self) -> None:
        super().__init__(title="Node Visualizer")
        self.layer = read_layer()
        self.save_source = 0
        self.set_decorated(False)
        self.set_resizable(True)
        self.set_skip_taskbar_hint(False)
        self.set_icon_from_file(str(Path(__file__).resolve().parent / "icon.png"))

        saved = load_saved()
        width = int(saved.get("width") or DEFAULT_WIDTH)
        height = int(saved.get("height") or DEFAULT_HEIGHT)
        x = int(saved.get("x") or 80)
        y = int(saved.get("y") or 80)
        x, y, width, height = place_on_screen(x, y, width, height)
        self.set_default_size(width, height)
        self.move(x, y)
        self.set_size_request(MIN_WIDTH, MIN_HEIGHT)

        overlay = Gtk.Overlay()
        self.view = WebKit2.WebView()
        self.view.connect("load-failed", self.on_load_failed)
        self.view.load_uri(PAGE)
        overlay.add(self.view)

        catcher = Gtk.EventBox()
        catcher.set_visible_window(False)
        catcher.add_events(
            Gdk.EventMask.BUTTON_PRESS_MASK
            | Gdk.EventMask.BUTTON_RELEASE_MASK
            | Gdk.EventMask.POINTER_MOTION_MASK
        )
        catcher.connect("button-press-event", self.on_press)
        catcher.connect("motion-notify-event", self.on_motion)
        overlay.add_overlay(catcher)

        self.menu = Gtk.Menu()
        close_item = Gtk.MenuItem(label="Close")
        close_item.connect("activate", lambda *_args: self.close())
        self.menu.append(close_item)
        self.menu.show_all()

        self.add(overlay)
        self.connect("destroy", self.on_destroy)
        self.connect("configure-event", self.on_configure)
        self.connect("key-press-event", self.on_key)
        self.connect("realize", self.on_realize)
        self.apply_layer()
        self.show_all()
        GLib.timeout_add(400, self.watch_layer)
        if self.layer == "top":
            GLib.timeout_add(500, self.stay_front)

    def on_realize(self, _widget) -> None:
        self.apply_layer()

    def own_xid(self) -> int | None:
        window = self.get_window()
        if window is None:
            return None
        try:
            return int(window.get_xid())
        except Exception:
            return None

    def apply_layer(self) -> None:
        above = self.layer in {"above", "top"}
        if self.layer == "top":
            self.set_type_hint(Gdk.WindowTypeHint.NOTIFICATION)
        else:
            self.set_type_hint(Gdk.WindowTypeHint.NORMAL)
        self.set_keep_above(above)
        xid = self.own_xid()
        if xid is not None:
            X11_DISPLAY.set_above(xid, above)
        if self.layer == "top":
            self.stay_front()

    def stay_front(self) -> bool:
        if self.layer != "top":
            return False
        self.set_keep_above(True)
        window = self.get_window()
        if window is not None:
            window.raise_()
        return True

    def watch_layer(self) -> bool:
        layer = read_layer()
        if layer != self.layer:
            self.layer = layer
            self.apply_layer()
            if self.layer == "top":
                GLib.timeout_add(500, self.stay_front)
        return True

    def edge_at(self, x: float, y: float) -> Gdk.WindowEdge | None:
        width, height = self.get_size()
        left = x <= EDGE
        right = x >= width - EDGE
        top = y <= EDGE
        bottom = y >= height - EDGE
        if top and left:
            return Gdk.WindowEdge.NORTH_WEST
        if top and right:
            return Gdk.WindowEdge.NORTH_EAST
        if bottom and left:
            return Gdk.WindowEdge.SOUTH_WEST
        if bottom and right:
            return Gdk.WindowEdge.SOUTH_EAST
        if left:
            return Gdk.WindowEdge.WEST
        if right:
            return Gdk.WindowEdge.EAST
        if top:
            return Gdk.WindowEdge.NORTH
        if bottom:
            return Gdk.WindowEdge.SOUTH
        return None

    def cursor_for_edge(self, edge: Gdk.WindowEdge | None) -> str:
        names = {
            Gdk.WindowEdge.NORTH: "n-resize",
            Gdk.WindowEdge.SOUTH: "s-resize",
            Gdk.WindowEdge.WEST: "w-resize",
            Gdk.WindowEdge.EAST: "e-resize",
            Gdk.WindowEdge.NORTH_WEST: "nw-resize",
            Gdk.WindowEdge.NORTH_EAST: "ne-resize",
            Gdk.WindowEdge.SOUTH_WEST: "sw-resize",
            Gdk.WindowEdge.SOUTH_EAST: "se-resize",
        }
        return names.get(edge, "grab")

    def on_motion(self, widget: Gtk.EventBox, event: Gdk.EventMotion) -> bool:
        window = widget.get_window()
        if window is None:
            return False
        name = self.cursor_for_edge(self.edge_at(event.x, event.y))
        cursor = Gdk.Cursor.new_from_name(widget.get_display(), name)
        window.set_cursor(cursor)
        return False

    def on_press(self, _widget: Gtk.EventBox, event: Gdk.EventButton) -> bool:
        if event.button == 3:
            self.menu.popup_at_pointer(event)
            return True
        if event.button != 1:
            return False
        edge = self.edge_at(event.x, event.y)
        if edge is not None:
            self.begin_resize_drag(edge, event.button, int(event.x_root), int(event.y_root), event.time)
        else:
            self.begin_move_drag(event.button, int(event.x_root), int(event.y_root), event.time)
        return True

    def on_key(self, _widget: Gtk.Window, event: Gdk.EventKey) -> bool:
        if event.keyval == Gdk.KEY_Escape:
            self.close()
            return True
        return False

    def on_configure(self, _widget: Gtk.Window, _event: Gdk.EventConfigure) -> bool:
        if self.save_source:
            GLib.source_remove(self.save_source)
        self.save_source = GLib.timeout_add(250, self.save_geometry)
        return False

    def save_geometry(self) -> bool:
        self.save_source = 0
        x, y = self.get_position()
        width, height = self.get_size()
        save_saved({"x": x, "y": y, "width": width, "height": height, "layer": self.layer})
        return False

    def on_destroy(self, _window: Gtk.Window) -> None:
        if self.save_source:
            GLib.source_remove(self.save_source)
            self.save_source = 0
        self.save_geometry()
        Gtk.main_quit()

    def on_load_failed(self, _view, _event, _uri, _error) -> bool:
        GLib.timeout_add_seconds(2, self.reload)
        return True

    def reload(self) -> bool:
        self.view.load_uri(PAGE)
        return False


def main() -> None:
    window = FloatWindow()

    def stop(*_args) -> None:
        window.save_geometry()
        Gtk.main_quit()

    signal.signal(signal.SIGTERM, stop)
    Gtk.main()


if __name__ == "__main__":
    main()
