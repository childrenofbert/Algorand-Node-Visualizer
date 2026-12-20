"""Show the Node Visualizer as the Windows desktop background.

This window only displays the skyline. It does not touch the Algorand node.
"""

from __future__ import annotations

import ctypes
import os
import sys
import time
from ctypes import wintypes
from pathlib import Path

PAGE = os.environ.get("NV_WALLPAPER_URL") or "http://127.0.0.1:8765/?wallpaper=1"
user32 = ctypes.windll.user32
GWL_STYLE = -16
WS_CHILD = 0x40000000
WS_POPUP = 0x80000000
WS_VISIBLE = 0x10000000
SWP_NOACTIVATE = 0x0010
SWP_SHOWWINDOW = 0x0040
SW_HIDE = 0
SW_SHOW = 5


class RECT(ctypes.Structure):
    _fields_ = [
        ("left", ctypes.c_long),
        ("top", ctypes.c_long),
        ("right", ctypes.c_long),
        ("bottom", ctypes.c_long),
    ]


def log(message: str) -> None:
    try:
        root = Path(os.environ.get("LOCALAPPDATA") or Path.home()) / "node-visualizer"
        root.mkdir(parents=True, exist_ok=True)
        with (root / "wallpaper.log").open("a", encoding="utf-8") as handle:
            handle.write(message + "\n")
    except OSError:
        pass


def desktop_parent() -> tuple[int, int]:
    """Return the wallpaper layer and the icon layer.

    Windows 11 24H2 and later keep the icons inside Progman and put the
    wallpaper layer in a WorkerW child. Older Windows put that layer behind
    a top-level WorkerW.
    """
    progman = user32.FindWindowW("Progman", None)
    if not progman:
        return 0, 0
    result = wintypes.DWORD()
    user32.SendMessageTimeoutW(progman, 0x052C, 0, 0, 0, 1000, ctypes.byref(result))
    defview = user32.FindWindowExW(progman, 0, "SHELLDLL_DefView", None)
    worker = user32.FindWindowExW(progman, 0, "WorkerW", None)
    if worker:
        return worker, defview

    found = 0

    @ctypes.WINFUNCTYPE(ctypes.c_bool, wintypes.HWND, wintypes.LPARAM)
    def enum_windows(hwnd: int, _lparam: int) -> bool:
        nonlocal found, defview
        shell = user32.FindWindowExW(hwnd, 0, "SHELLDLL_DefView", None)
        if shell:
            defview = shell
            found = user32.FindWindowExW(0, hwnd, "WorkerW", None)
        return True

    user32.EnumWindows(enum_windows, 0)
    return found or progman, defview


def window_handle(window) -> int:
    native = getattr(window, "native", None)
    handle = getattr(native, "Handle", None)
    if handle is not None:
        return int(handle.ToInt32())
    return int(user32.FindWindowW(None, window.title) or 0)


def attach_behind_icons(hwnd: int) -> bool:
    if not hwnd:
        log("No background window handle yet.")
        return False
    parent, defview = desktop_parent()
    if not parent:
        log("Could not find the desktop wallpaper layer.")
        return False
    style = user32.GetWindowLongW(hwnd, GWL_STYLE)
    user32.SetWindowLongW(hwnd, GWL_STYLE, (style | WS_CHILD | WS_VISIBLE) & ~WS_POPUP)
    if not user32.SetParent(hwnd, parent) and ctypes.get_last_error():
        log(f"SetParent failed: {ctypes.get_last_error()}")
        return False
    area = RECT()
    user32.GetClientRect(parent, ctypes.byref(area))
    width = max(1, area.right - area.left)
    height = max(1, area.bottom - area.top)
    user32.SetWindowPos(hwnd, 0, 0, 0, width, height, SWP_NOACTIVATE | SWP_SHOWWINDOW)
    if defview:
        user32.ShowWindow(defview, SW_HIDE)
        user32.ShowWindow(defview, SW_SHOW)
    log(f"Attached background {hwnd} to {parent} at {width}x{height}.")
    return True


def main() -> None:
    import webview

    screen_w = user32.GetSystemMetrics(0)
    screen_h = user32.GetSystemMetrics(1)
    window = webview.create_window(
        "Node Visualizer Background",
        PAGE,
        width=screen_w,
        height=screen_h,
        x=0,
        y=0,
        frameless=True,
        easy_drag=False,
        background_color="#05070c",
        hidden=True,
    )

    def ready() -> None:
        for _ in range(20):
            hwnd = window_handle(window)
            if hwnd and attach_behind_icons(hwnd):
                window.show()
                return
            time.sleep(0.1)
        log("The desktop background window never attached.")

    log(f"Opening {PAGE}")
    webview.start(ready)


if __name__ == "__main__":
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    main()
