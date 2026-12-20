#!/usr/bin/env python3
"""Show the Node Visualizer as the Cinnamon desktop background.

This window only displays the skyline. It does not touch the Algorand node.
"""

from __future__ import annotations

import ctypes
import ctypes.util
import os
import signal

import gi

gi.require_version("Gtk", "3.0")
gi.require_version("Gdk", "3.0")
gi.require_version("WebKit2", "4.1")
from gi.repository import Gdk, GLib, Gtk, WebKit2

PAGE = os.environ.get("NV_WALLPAPER_URL") or "http://127.0.0.1:8765/?wallpaper=1"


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
        self.lib.XGetWindowProperty.argtypes = [
            ctypes.c_void_p,
            ctypes.c_ulong,
            ctypes.c_ulong,
            ctypes.c_long,
            ctypes.c_long,
            ctypes.c_int,
            ctypes.c_ulong,
            ctypes.POINTER(ctypes.c_ulong),
            ctypes.POINTER(ctypes.c_int),
            ctypes.POINTER(ctypes.c_ulong),
            ctypes.POINTER(ctypes.c_ulong),
            ctypes.POINTER(ctypes.POINTER(ctypes.c_ubyte)),
        ]
        self.lib.XFree.argtypes = [ctypes.c_void_p]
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

    def window_list(self) -> list[int]:
        if not self.display:
            return []
        actual_type = ctypes.c_ulong()
        actual_format = ctypes.c_int()
        nitems = ctypes.c_ulong()
        bytes_after = ctypes.c_ulong()
        prop = ctypes.POINTER(ctypes.c_ubyte)()
        status = self.lib.XGetWindowProperty(
            self.display,
            self.root,
            self.atom(b"_NET_CLIENT_LIST"),
            0,
            4096,
            0,
            0,
            ctypes.byref(actual_type),
            ctypes.byref(actual_format),
            ctypes.byref(nitems),
            ctypes.byref(bytes_after),
            ctypes.byref(prop),
        )
        if status != 0 or not prop:
            return []
        count = int(nitems.value)
        values = ctypes.cast(prop, ctypes.POINTER(ctypes.c_ulong))
        windows = [int(values[i]) for i in range(count)]
        self.lib.XFree(prop)
        return windows

    def is_desktop(self, window: int) -> bool:
        actual_type = ctypes.c_ulong()
        actual_format = ctypes.c_int()
        nitems = ctypes.c_ulong()
        bytes_after = ctypes.c_ulong()
        prop = ctypes.POINTER(ctypes.c_ubyte)()
        status = self.lib.XGetWindowProperty(
            self.display,
            window,
            self.atom(b"_NET_WM_WINDOW_TYPE"),
            0,
            16,
            0,
            0,
            ctypes.byref(actual_type),
            ctypes.byref(actual_format),
            ctypes.byref(nitems),
            ctypes.byref(bytes_after),
            ctypes.byref(prop),
        )
        if status != 0 or not prop:
            return False
        desktop = self.atom(b"_NET_WM_WINDOW_TYPE_DESKTOP")
        values = ctypes.cast(prop, ctypes.POINTER(ctypes.c_ulong))
        found = any(int(values[i]) == desktop for i in range(int(nitems.value)))
        self.lib.XFree(prop)
        return found

    def restack_below(self, window: int, sibling: int) -> None:
        if not self.display:
            return
        event = XClientMessageEvent()
        event.type = 33
        event.window = window
        event.message_type = self.atom(b"_NET_RESTACK_WINDOW")
        event.format = 32
        event.data[0] = 2
        event.data[1] = sibling
        event.data[2] = 1
        message = ctypes.cast(ctypes.pointer(event), ctypes.c_void_p)
        self.lib.XSendEvent(self.display, self.root, 0, (1 << 20) | (1 << 19), message)
        self.lib.XFlush(self.display)


X11_DISPLAY = X11()


class Wallpaper(Gtk.Window):
    def __init__(self) -> None:
        super().__init__(title="Node Visualizer Background")
        self.set_decorated(False)
        self.set_skip_taskbar_hint(True)
        self.set_skip_pager_hint(True)
        self.set_accept_focus(False)
        self.set_focus_on_map(False)
        self.set_keep_below(True)
        self.set_type_hint(Gdk.WindowTypeHint.DESKTOP)
        self.stick()

        display = Gdk.Display.get_default()
        monitor = display.get_primary_monitor() if display else None
        if monitor is None and display is not None and display.get_n_monitors() > 0:
            monitor = display.get_monitor(0)
        if monitor is not None:
            geo = monitor.get_geometry()
            self.set_default_size(geo.width, geo.height)
            self.move(geo.x, geo.y)
        else:
            self.set_default_size(3440, 1440)

        self.view = WebKit2.WebView()
        self.view.connect("load-failed", self.on_load_failed)
        self.view.load_uri(PAGE)
        self.add(self.view)
        self.connect("destroy", Gtk.main_quit)
        self.connect("realize", self.on_realize)
        self.show_all()
        self.fullscreen()
        GLib.timeout_add_seconds(2, self.stay_back)

    def on_realize(self, _widget) -> None:
        self.make_click_through()
        self.stay_back()

    def make_click_through(self) -> None:
        window = self.get_window()
        if window is None:
            return
        try:
            import cairo
        except ImportError:
            return
        window.input_shape_combine_region(cairo.Region(), 0, 0)

    def own_xid(self) -> int | None:
        window = self.get_window()
        if window is None:
            return None
        try:
            return int(window.get_xid())
        except Exception:
            return None

    def desktop_sibling(self) -> int | None:
        own = self.own_xid()
        for window in X11_DISPLAY.window_list():
            if own is not None and window == own:
                continue
            if X11_DISPLAY.is_desktop(window):
                return window
        return None

    def stay_back(self) -> bool:
        window = self.get_window()
        if window is not None:
            window.lower()
        own = self.own_xid()
        sibling = self.desktop_sibling()
        if own is not None and sibling is not None:
            X11_DISPLAY.restack_below(own, sibling)
        self.make_click_through()
        return True

    def on_load_failed(self, _view, _event, _uri, _error) -> bool:
        GLib.timeout_add_seconds(2, self.reload)
        return True

    def reload(self) -> bool:
        self.view.load_uri(PAGE)
        return False


def main() -> None:
    signal.signal(signal.SIGTERM, lambda *_args: Gtk.main_quit())
    Wallpaper()
    Gtk.main()


if __name__ == "__main__":
    main()
