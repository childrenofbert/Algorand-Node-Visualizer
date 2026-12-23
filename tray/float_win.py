"""Show the Node Visualizer as a floating Windows window.

This window only displays the skyline. It does not touch the Algorand node.
"""

from __future__ import annotations

import ctypes
import json
import os
import sys
import threading
import time
from ctypes import wintypes
from pathlib import Path

PAGE = os.environ.get("NV_FLOAT_URL") or "http://127.0.0.1:8765/"
STATE = Path(os.environ.get("LOCALAPPDATA") or Path.home()) / "node-visualizer"
PLACE_FILE = STATE / "float-window.json"
LOG_FILE = STATE / "float-window.log"
LAYERS = {"normal", "above", "overlay"}

user32 = ctypes.windll.user32
GWL_STYLE = -16
WS_THICKFRAME = 0x00040000
HWND_TOPMOST = -1
HWND_NOTOPMOST = -2
SWP_NOSIZE = 0x0001
SWP_NOMOVE = 0x0002
SWP_NOACTIVATE = 0x0010
SWP_FRAMECHANGED = 0x0020
SWP_SHOWWINDOW = 0x0040


class RECT(ctypes.Structure):
    _fields_ = [
        ("left", ctypes.c_long),
        ("top", ctypes.c_long),
        ("right", ctypes.c_long),
        ("bottom", ctypes.c_long),
    ]


def log(message: str) -> None:
    try:
        STATE.mkdir(parents=True, exist_ok=True)
        with LOG_FILE.open("a", encoding="utf-8") as handle:
            handle.write(message + "\n")
    except OSError:
        pass


def read_place() -> dict:
    data = {"x": 80, "y": 80, "width": 960, "height": 420, "layer": "above"}
    try:
        raw = json.loads(PLACE_FILE.read_text(encoding="utf-8"))
    except Exception:
        return data
    if not isinstance(raw, dict):
        return data
    for key in ("x", "y", "width", "height"):
        try:
            data[key] = int(raw.get(key))
        except (TypeError, ValueError):
            pass
    layer = raw.get("layer")
    if layer in LAYERS:
        data["layer"] = layer
    data["width"] = max(320, data["width"])
    data["height"] = max(140, data["height"])
    return data


def write_place(data: dict) -> None:
    STATE.mkdir(parents=True, exist_ok=True)
    current = read_place()
    current.update(data)
    PLACE_FILE.write_text(json.dumps(current), encoding="utf-8")


def window_handle(window) -> int:
    native = getattr(window, "native", None)
    handle = getattr(native, "Handle", None)
    if handle is not None:
        return int(handle.ToInt32())
    return int(user32.FindWindowW(None, window.title) or 0)


def apply_frame(hwnd: int) -> None:
    if not hwnd:
        return
    style = user32.GetWindowLongW(hwnd, GWL_STYLE)
    user32.SetWindowLongW(hwnd, GWL_STYLE, style | WS_THICKFRAME)
    user32.SetWindowPos(
        hwnd,
        0,
        0,
        0,
        0,
        0,
        SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_FRAMECHANGED | SWP_SHOWWINDOW,
    )


def apply_layer(hwnd: int, layer: str) -> None:
    if not hwnd:
        return
    insert = HWND_NOTOPMOST if layer == "normal" else HWND_TOPMOST
    user32.SetWindowPos(hwnd, insert, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_SHOWWINDOW)


def save_geometry(hwnd: int) -> None:
    if not hwnd:
        return
    area = RECT()
    if not user32.GetWindowRect(hwnd, ctypes.byref(area)):
        return
    width = area.right - area.left
    height = area.bottom - area.top
    if width < 200 or height < 100:
        return
    write_place({"x": area.left, "y": area.top, "width": width, "height": height})


def main() -> None:
    import webview

    place = read_place()
    window = webview.create_window(
        "Node Visualizer",
        PAGE,
        width=place["width"],
        height=place["height"],
        x=place["x"],
        y=place["y"],
        frameless=True,
        easy_drag=True,
        resizable=True,
        on_top=place["layer"] != "normal",
        background_color="#05070c",
        min_size=(320, 140),
    )
    stop = threading.Event()

    def watch() -> None:
        last_layer = place["layer"]
        while not stop.wait(0.4):
            hwnd = window_handle(window)
            if not hwnd:
                continue
            layer = read_place()["layer"]
            if layer != last_layer or layer == "overlay":
                apply_layer(hwnd, layer)
                last_layer = layer
            save_geometry(hwnd)

    def ready() -> None:
        hwnd = 0
        for _ in range(30):
            hwnd = window_handle(window)
            if hwnd:
                break
            time.sleep(0.1)
        apply_frame(hwnd)
        apply_layer(hwnd, read_place()["layer"])
        threading.Thread(target=watch, daemon=True).start()
        log(f"Opened floating skyline {PAGE}")

    def on_loaded() -> None:
        try:
            window.evaluate_js(
                """
                (() => {
                  if (document.getElementById("nv-float-menu")) return;
                  const menu = document.createElement("div");
                  menu.id = "nv-float-menu";
                  menu.textContent = "Close window";
                  menu.style.cssText = "display:none;position:fixed;z-index:30;padding:6px 12px;background:#1b2430;color:#e8eef6;font:13px Segoe UI,sans-serif;border:1px solid #3a4a5c;cursor:pointer;";
                  const hide = () => { menu.style.display = "none"; };
                  menu.onclick = () => window.pywebview.api.close();
                  document.body.appendChild(menu);
                  window.addEventListener("contextmenu", (event) => {
                    event.preventDefault();
                    menu.style.display = "block";
                    menu.style.left = Math.min(event.clientX, window.innerWidth - 130) + "px";
                    menu.style.top = Math.min(event.clientY, window.innerHeight - 36) + "px";
                  });
                  window.addEventListener("click", hide);
                  window.addEventListener("keydown", (event) => {
                    if (event.key === "Escape") hide();
                  });
                })();
                """
            )
        except Exception as exc:
            log(f"Could not add the close menu: {exc}")

    def on_closed() -> None:
        stop.set()
        save_geometry(window_handle(window))

    class Bridge:
        def close(self) -> None:
            window.destroy()

    window.expose(Bridge().close)
    window.events.loaded += on_loaded
    window.events.closed += on_closed
    window.events.resized += lambda *_args: save_geometry(window_handle(window))
    window.events.moved += lambda *_args: save_geometry(window_handle(window))
    webview.start(ready)


if __name__ == "__main__":
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    main()
