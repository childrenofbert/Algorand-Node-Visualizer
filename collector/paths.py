"""Where Node Visualizer keeps its files and finds the local node."""

from __future__ import annotations

import json
import os
import re
from pathlib import Path


def state_dir() -> Path:
    if os.name == "nt":
        root = Path(os.environ.get("LOCALAPPDATA") or Path.home() / "AppData" / "Local")
        return root / "node-visualizer"
    return Path.home() / ".local/share/node-visualizer"


def infopanel_plugin_dir() -> Path:
    if os.name == "nt":
        root = Path(os.environ.get("LOCALAPPDATA") or Path.home() / "AppData" / "Local")
        return root / "InfoPanel" / "plugins"
    return Path.home() / ".local/share/InfoPanel/plugins"


def looks_like_data(folder: Path) -> bool:
    if not folder.is_dir():
        return False
    return any((folder / name).is_file() for name in ("algod.token", "algod.admin.token", "algod.net"))


def follow_pointer(root: Path) -> Path:
    pointer = root / "algorand.data"
    try:
        text = pointer.read_text(encoding="utf-8").strip()
    except OSError:
        return root
    return Path(text) if text else root


def resolve_node_dir(raw: str) -> Path | None:
    text = (raw or "").strip().strip('"')
    if not text:
        return None
    path = Path(text).expanduser()
    if looks_like_data(path):
        return path
    nested = path / "algorand"
    if looks_like_data(nested):
        return nested
    return None


def saved_node_dir() -> str:
    try:
        raw = (state_dir() / "settings.json").read_text(encoding="utf-8")
        data = json.loads(raw)
    except Exception:
        return ""
    if not isinstance(data, dict):
        return ""
    value = data.get("nodeDir")
    return value.strip() if isinstance(value, str) else ""


def find_node_dir() -> Path:
    override = resolve_node_dir(saved_node_dir())
    if override is not None:
        return override

    env_data = os.environ.get("ALGORAND_DATA", "").strip()
    if env_data and looks_like_data(Path(env_data)):
        return Path(env_data)

    func_root = Path(os.environ.get("FUNC_DATA_DIR") or "")
    if not str(func_root):
        if os.name == "nt":
            func_root = Path(os.environ.get("ProgramData") or r"C:\ProgramData") / "func"
        else:
            func_root = Path("/usr/share/func")
    func_root = follow_pointer(func_root)
    nested = func_root / "algorand"
    if looks_like_data(nested):
        return nested
    if looks_like_data(func_root):
        return func_root

    if os.name != "nt":
        linux_default = Path("/usr/share/func/algorand")
        if looks_like_data(linux_default) or linux_default.is_dir():
            return linux_default
        home = Path.home()
        for candidate in (
            home / ".algorand",
            home / "node" / "data",
            home / "algorand" / "data",
            Path("/var/lib/algorand"),
        ):
            if looks_like_data(candidate):
                return candidate
        return linux_default

    program_data = Path(os.environ.get("ProgramData") or r"C:\ProgramData")
    for candidate in (
        program_data / "FUNC" / "algorand",
        program_data / "Algorand",
        Path.home() / "AppData" / "Roaming" / "Austs One-Click Node" / "data" / "algorand.mainnet",
        Path(r"C:\AlgorandNode\data"),
    ):
        if looks_like_data(candidate):
            return candidate
    return nested


def node_port(data_dir: Path) -> int:
    try:
        config = (data_dir / "config.json").read_text(encoding="utf-8")
        match = re.search(r'"EndpointAddress"\s*:\s*"([^"]+)"', config)
        if match:
            port = _port_from(match.group(1))
            if port:
                return port
    except OSError:
        pass
    try:
        port = _port_from((data_dir / "algod.net").read_text(encoding="utf-8").strip())
        if port:
            return port
    except OSError:
        pass
    return 8081 if os.name != "nt" else 8080


def _port_from(endpoint: str) -> int:
    if ":" not in endpoint:
        return 0
    tail = endpoint.rsplit(":", 1)[-1]
    if tail.isdigit():
        port = int(tail)
        if 0 < port <= 65535:
            return port
    return 0
