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
shell32 = ctypes.windll.shell32
dwmapi = ctypes.windll.dwmapi
GWL_STYLE = -16
WS_THICKFRAME = 0x00040000
WS_CAPTION = 0x00C00000
WS_BORDER = 0x00800000
HWND_TOPMOST = -1
HWND_NOTOPMOST = -2
SWP_NOSIZE = 0x0001
SWP_NOMOVE = 0x0002
SWP_NOZORDER = 0x0004
SWP_NOACTIVATE = 0x0010
SWP_FRAMECHANGED = 0x0020
SWP_SHOWWINDOW = 0x0040
HTLEFT = 10
HTRIGHT = 11
HTTOP = 12
HTTOPLEFT = 13
HTTOPRIGHT = 14
HTBOTTOM = 15
HTBOTTOMLEFT = 16
HTBOTTOMRIGHT = 17
RESIZE_HITS = {
    HTLEFT,
    HTRIGHT,
    HTTOP,
    HTTOPLEFT,
    HTTOPRIGHT,
    HTBOTTOM,
    HTBOTTOMLEFT,
    HTBOTTOMRIGHT,
}
VK_LBUTTON = 0x01
DWMWA_NCRENDERING_POLICY = 2
DWMNCRP_DISABLED = 1
DWMWA_BORDER_COLOR = 34
DWMWA_COLOR_NONE = 0xFFFFFFFE
MIN_WIDTH = 320
MIN_HEIGHT = 140
ICON_PATH = Path(__file__).resolve().parent / "icon.png"
_HWND = 0
_RESIZE = None
_RESIZE_LOCK = threading.Lock()

user32.FindWindowW.restype = wintypes.HWND
SM_XVIRTUALSCREEN = 76
SM_YVIRTUALSCREEN = 77
SM_CXVIRTUALSCREEN = 78
SM_CYVIRTUALSCREEN = 79


class RECT(ctypes.Structure):
    _fields_ = [
        ("left", ctypes.c_long),
        ("top", ctypes.c_long),
        ("right", ctypes.c_long),
        ("bottom", ctypes.c_long),
    ]


class POINT(ctypes.Structure):
    _fields_ = [("x", ctypes.c_long), ("y", ctypes.c_long)]


RESIZE_SCRIPT = """
(() => {
  if (document.getElementById("nv-float-resize")) return;
  const mark = document.createElement("div");
  mark.id = "nv-float-resize";
  mark.style.display = "none";
  document.body.appendChild(mark);
  const EDGE = 10;
  const cursors = {
    10: "ew-resize", 11: "ew-resize", 12: "ns-resize", 15: "ns-resize",
    13: "nwse-resize", 17: "nwse-resize", 14: "nesw-resize", 16: "nesw-resize"
  };
  let resizing = false;
  const edgeHit = (event) => {
    const x = event.clientX;
    const y = event.clientY;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const left = x <= EDGE;
    const right = w - x <= EDGE;
    const top = y <= EDGE;
    const bottom = h - y <= EDGE;
    if (top && left) return 13;
    if (top && right) return 14;
    if (bottom && left) return 16;
    if (bottom && right) return 17;
    if (left) return 10;
    if (right) return 11;
    if (top) return 12;
    if (bottom) return 15;
    return 0;
  };
  const setCursor = (hit) => {
    const cursor = hit ? cursors[hit] : "";
    document.documentElement.style.cursor = cursor;
    if (document.body) document.body.style.cursor = cursor;
  };
  window.addEventListener("mousemove", (event) => {
    if (!resizing) setCursor(edgeHit(event));
  }, true);
  window.addEventListener("mousedown", (event) => {
    if (event.button !== 0) return;
    const hit = edgeHit(event);
    if (!hit || !window.pywebview || !window.pywebview.api) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    resizing = true;
    setCursor(hit);
    window.pywebview.api.begin_edge_resize(hit);
  }, true);
  window.addEventListener("mouseup", () => {
    resizing = false;
  }, true);
})();
"""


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
    data["width"] = max(MIN_WIDTH, data["width"])
    data["height"] = max(MIN_HEIGHT, data["height"])
    return data


def write_place(data: dict) -> None:
    STATE.mkdir(parents=True, exist_ok=True)
    current = read_place()
    current.update(data)
    PLACE_FILE.write_text(json.dumps(current), encoding="utf-8")


def dpi_scale() -> float:
    try:
        dpi = int(user32.GetDpiForSystem())
    except Exception:
        dpi = 96
    return max(dpi, 96) / 96.0


def screen_bounds() -> tuple[int, int, int, int]:
    left = int(user32.GetSystemMetrics(SM_XVIRTUALSCREEN))
    top = int(user32.GetSystemMetrics(SM_YVIRTUALSCREEN))
    width = int(user32.GetSystemMetrics(SM_CXVIRTUALSCREEN))
    height = int(user32.GetSystemMetrics(SM_CYVIRTUALSCREEN))
    return left, top, left + width, top + height


def fit_place(place: dict) -> dict:
    left, top, right, bottom = screen_bounds()
    fitted = dict(place)
    fitted["width"] = min(max(MIN_WIDTH, int(fitted["width"])), max(MIN_WIDTH, right - left - 40))
    fitted["height"] = min(max(MIN_HEIGHT, int(fitted["height"])), max(MIN_HEIGHT, bottom - top - 40))
    visible_w = min(fitted["x"] + fitted["width"], right) - max(fitted["x"], left)
    visible_h = min(fitted["y"] + fitted["height"], bottom) - max(fitted["y"], top)
    if visible_w < 80 or visible_h < 40:
        fitted["x"] = left + 80
        fitted["y"] = top + 60
    if fitted["x"] + fitted["width"] > right:
        fitted["x"] = max(left, right - fitted["width"])
    if fitted["y"] + fitted["height"] > bottom:
        fitted["y"] = max(top, bottom - fitted["height"])
    fitted["x"] = min(max(fitted["x"], left), right - 80)
    fitted["y"] = min(max(fitted["y"], top), bottom - 40)
    return fitted


def ensure_on_screen(hwnd: int) -> None:
    if not hwnd:
        return
    area = RECT()
    if not user32.GetWindowRect(hwnd, ctypes.byref(area)):
        return
    place = fit_place(
        {
            "x": area.left,
            "y": area.top,
            "width": area.right - area.left,
            "height": area.bottom - area.top,
            "layer": read_place()["layer"],
        }
    )
    if (place["x"], place["y"], place["width"], place["height"]) != (
        area.left,
        area.top,
        area.right - area.left,
        area.bottom - area.top,
    ):
        user32.SetWindowPos(
            hwnd,
            0,
            place["x"],
            place["y"],
            place["width"],
            place["height"],
            SWP_NOZORDER | SWP_NOACTIVATE | SWP_SHOWWINDOW,
        )
        save_geometry(hwnd)


def window_handle(window) -> int:
    native = getattr(window, "native", None)
    handle = getattr(native, "Handle", None)
    if handle is not None:
        return int(handle.ToInt64())
    return int(user32.FindWindowW(None, window.title) or 0)


def icon_file() -> str:
    STATE.mkdir(parents=True, exist_ok=True)
    ico = STATE / "float-icon.ico"
    try:
        from PIL import Image

        image = Image.open(ICON_PATH).convert("RGBA")
        image.save(ico, sizes=[(16, 16), (32, 32), (48, 48), (256, 256)])
        return str(ico)
    except Exception as exc:
        log(f"Could not prepare the window icon: {exc}")
        return str(ICON_PATH)


def hide_border(hwnd: int) -> None:
    policy = ctypes.c_int(DWMNCRP_DISABLED)
    dwmapi.DwmSetWindowAttribute(hwnd, DWMWA_NCRENDERING_POLICY, ctypes.byref(policy), 4)
    color = ctypes.c_uint(DWMWA_COLOR_NONE)
    dwmapi.DwmSetWindowAttribute(hwnd, DWMWA_BORDER_COLOR, ctypes.byref(color), 4)


def keep_borderless(hwnd: int) -> None:
    if not hwnd:
        return
    style = user32.GetWindowLongW(hwnd, GWL_STYLE)
    wanted = style & ~WS_THICKFRAME & ~WS_CAPTION & ~WS_BORDER
    if wanted != style:
        user32.SetWindowLongW(hwnd, GWL_STYLE, wanted)
        user32.SetWindowPos(
            hwnd,
            0,
            0,
            0,
            0,
            0,
            SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_FRAMECHANGED | SWP_SHOWWINDOW,
        )
    hide_border(hwnd)


def begin_resize(hwnd: int, hit: int) -> None:
    global _RESIZE
    point = POINT()
    area = RECT()
    if not hwnd or not user32.GetCursorPos(ctypes.byref(point)):
        return
    if not user32.GetWindowRect(hwnd, ctypes.byref(area)):
        return
    _RESIZE = (hit, point.x, point.y, area.left, area.top, area.right, area.bottom)


def continue_resize(hwnd: int) -> None:
    if _RESIZE is None or not hwnd:
        return
    hit, start_x, start_y, left, top, right, bottom = _RESIZE
    point = POINT()
    if not user32.GetCursorPos(ctypes.byref(point)):
        return
    dx = point.x - start_x
    dy = point.y - start_y
    if hit in (HTLEFT, HTTOPLEFT, HTBOTTOMLEFT):
        left += dx
    if hit in (HTRIGHT, HTTOPRIGHT, HTBOTTOMRIGHT):
        right += dx
    if hit in (HTTOP, HTTOPLEFT, HTTOPRIGHT):
        top += dy
    if hit in (HTBOTTOM, HTBOTTOMLEFT, HTBOTTOMRIGHT):
        bottom += dy
    if right - left < MIN_WIDTH:
        if hit in (HTLEFT, HTTOPLEFT, HTBOTTOMLEFT):
            left = right - MIN_WIDTH
        else:
            right = left + MIN_WIDTH
    if bottom - top < MIN_HEIGHT:
        if hit in (HTTOP, HTTOPLEFT, HTTOPRIGHT):
            top = bottom - MIN_HEIGHT
        else:
            bottom = top + MIN_HEIGHT
    user32.SetWindowPos(
        hwnd,
        0,
        left,
        top,
        right - left,
        bottom - top,
        SWP_NOZORDER | SWP_NOACTIVATE,
    )


def poll_resize(hwnd: int) -> None:
    global _RESIZE
    try:
        while _RESIZE is not None and (user32.GetAsyncKeyState(VK_LBUTTON) & 0x8000):
            continue_resize(hwnd)
            time.sleep(0.01)
    finally:
        _RESIZE = None
        save_geometry(hwnd)


def start_edge_resize(hit: int) -> None:
    try:
        hit = int(hit)
    except (TypeError, ValueError):
        return
    if hit not in RESIZE_HITS:
        return
    hwnd = _HWND
    if not hwnd:
        return
    with _RESIZE_LOCK:
        if _RESIZE is not None:
            return
        begin_resize(hwnd, hit)
        if _RESIZE is None:
            return
        threading.Thread(target=poll_resize, args=(hwnd,), daemon=True).start()


def apply_layer(hwnd: int, layer: str) -> None:
    if not hwnd:
        return
    insert = HWND_NOTOPMOST if layer == "normal" else HWND_TOPMOST
    user32.SetWindowPos(hwnd, insert, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_SHOWWINDOW)
    hide_border(hwnd)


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


def install_page_controls(window) -> None:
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
    window.evaluate_js(RESIZE_SCRIPT)


def main() -> None:
    global _HWND
    import webview

    try:
        user32.SetProcessDPIAware()
    except Exception:
        pass
    try:
        shell32.SetCurrentProcessExplicitAppUserModelID("NodeVisualizer.FloatingSkyline")
    except Exception as exc:
        log(f"Could not set the taskbar identity: {exc}")

    place = fit_place(read_place())
    write_place(place)
    scale = dpi_scale()
    window = webview.create_window(
        "Node Visualizer",
        PAGE,
        width=max(MIN_WIDTH, int(round(place["width"] / scale))),
        height=max(MIN_HEIGHT, int(round(place["height"] / scale))),
        x=int(round(place["x"] / scale)),
        y=int(round(place["y"] / scale)),
        frameless=True,
        easy_drag=True,
        resizable=True,
        on_top=place["layer"] != "normal",
        shadow=False,
        background_color="#05070c",
        min_size=(MIN_WIDTH, MIN_HEIGHT),
    )
    stop = threading.Event()

    def watch() -> None:
        global _HWND
        last_layer = place["layer"]
        while not stop.wait(0.4):
            hwnd = window_handle(window)
            if not hwnd:
                continue
            _HWND = hwnd
            keep_borderless(hwnd)
            layer = read_place()["layer"]
            if layer != last_layer or layer == "overlay":
                apply_layer(hwnd, layer)
                last_layer = layer
            if _RESIZE is None:
                save_geometry(hwnd)
            try:
                ready = window.evaluate_js(
                    'Boolean(document.getElementById("nv-float-menu") && document.getElementById("nv-float-resize") && window.pywebview && window.pywebview.api && window.pywebview.api.begin_edge_resize)'
                )
                if not ready:
                    install_page_controls(window)
            except Exception:
                pass

    def ready() -> None:
        global _HWND
        hwnd = 0
        for _ in range(30):
            hwnd = window_handle(window)
            if hwnd:
                break
            time.sleep(0.1)
        _HWND = hwnd
        keep_borderless(hwnd)
        ensure_on_screen(hwnd)
        apply_layer(hwnd, read_place()["layer"])
        threading.Thread(target=watch, daemon=True).start()
        log(f"Opened floating skyline {PAGE}")

    def on_loaded() -> None:
        try:
            install_page_controls(window)
        except Exception as exc:
            log(f"Could not add the window controls: {exc}")

    def on_closed() -> None:
        stop.set()
        save_geometry(window_handle(window))

    class Bridge:
        def close(self) -> None:
            window.destroy()

        def begin_edge_resize(self, hit) -> None:
            start_edge_resize(hit)

    bridge = Bridge()
    window.expose(bridge.close, bridge.begin_edge_resize)
    window.events.loaded += on_loaded
    window.events.closed += on_closed
    window.events.resized += lambda *_args: save_geometry(window_handle(window))
    window.events.moved += lambda *_args: save_geometry(window_handle(window))
    webview.start(ready, icon=icon_file())


if __name__ == "__main__":
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    main()
