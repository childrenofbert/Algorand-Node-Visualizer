"""Read public Algorand data for one or more participation addresses.

This talks only to a public node. It does not read a local node file or token.
"""

from __future__ import annotations

import base64
import hashlib
import json
import time
import urllib.error
import urllib.request
from typing import Any

PUBLIC_ALGOD = "https://mainnet-api.4160.nodely.dev"
USER_AGENT = "NodeVisualizer/1.0"
ADDRESS_ALPHABET = set("ABCDEFGHIJKLMNOPQRSTUVWXYZ234567")


def public_get(path: str, timeout: float = 6.0) -> tuple[int | None, bytes]:
    request = urllib.request.Request(
        PUBLIC_ALGOD + path,
        headers={"User-Agent": USER_AGENT},
    )
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return response.status, response.read()
    except urllib.error.HTTPError as exc:
        return exc.code, exc.read() if exc.fp else b""
    except Exception:
        return None, b""


def encode_address(public_key: bytes) -> str:
    checksum = hashlib.new("sha512_256", public_key).digest()[-4:]
    return base64.b32encode(public_key + checksum).decode("ascii").rstrip("=")


def valid_address(value: str) -> bool:
    text = (value or "").strip().upper()
    if len(text) != 58 or any(ch not in ADDRESS_ALPHABET for ch in text):
        return False
    padded = text + ("=" * ((8 - len(text) % 8) % 8))
    try:
        raw = base64.b32decode(padded)
    except Exception:
        return False
    if len(raw) != 36:
        return False
    public_key, checksum = raw[:32], raw[32:]
    return hashlib.new("sha512_256", public_key).digest()[-4:] == checksum


def parse_addresses(raw: str) -> tuple[list[str], str | None]:
    parts = [piece.strip().upper() for piece in (raw or "").replace(";", ",").split(",")]
    addresses: list[str] = []
    for piece in parts:
        if not piece:
            continue
        if not valid_address(piece):
            return [], f"This does not look like an Algorand address: {piece}"
        if piece not in addresses:
            addresses.append(piece)
    if not addresses:
        return [], "Enter at least one Algorand address."
    return addresses, None


def format_addresses(addresses: list[str]) -> str:
    return ", ".join(addresses)


class MsgPack:
    def __init__(self, data: bytes) -> None:
        self.data = data
        self.pos = 0

    def unpack(self) -> Any:
        marker = self._u8()
        if marker <= 0x7F:
            return marker
        if marker >= 0xE0:
            return marker - 0x100
        if 0x80 <= marker <= 0x8F:
            return self._map(marker & 0x0F)
        if 0x90 <= marker <= 0x9F:
            return self._array(marker & 0x0F)
        if 0xA0 <= marker <= 0xBF:
            return self._read(marker & 0x1F)
        if marker == 0xC0:
            return None
        if marker == 0xC2:
            return False
        if marker == 0xC3:
            return True
        if marker == 0xC4:
            return self._read(self._u8())
        if marker == 0xC5:
            return self._read(int.from_bytes(self._read(2), "big"))
        if marker == 0xC6:
            return self._read(int.from_bytes(self._read(4), "big"))
        if marker == 0xC7:
            size = self._u8()
            self._u8()
            return self._read(size)
        if marker == 0xC8:
            size = int.from_bytes(self._read(2), "big")
            self._u8()
            return self._read(size)
        if marker == 0xC9:
            size = int.from_bytes(self._read(4), "big")
            self._u8()
            return self._read(size)
        if marker == 0xCA:
            self._read(4)
            return 0.0
        if marker == 0xCB:
            self._read(8)
            return 0.0
        if marker == 0xCC:
            return self._u8()
        if marker == 0xCD:
            return int.from_bytes(self._read(2), "big")
        if marker == 0xCE:
            return int.from_bytes(self._read(4), "big")
        if marker == 0xCF:
            return int.from_bytes(self._read(8), "big")
        if marker == 0xD0:
            return int.from_bytes(self._read(1), "big", signed=True)
        if marker == 0xD1:
            return int.from_bytes(self._read(2), "big", signed=True)
        if marker == 0xD2:
            return int.from_bytes(self._read(4), "big", signed=True)
        if marker == 0xD3:
            return int.from_bytes(self._read(8), "big", signed=True)
        if marker == 0xD9:
            return self._read(self._u8())
        if marker == 0xDA:
            return self._read(int.from_bytes(self._read(2), "big"))
        if marker == 0xDB:
            return self._read(int.from_bytes(self._read(4), "big"))
        if marker == 0xDC:
            return self._array(int.from_bytes(self._read(2), "big"))
        if marker == 0xDD:
            return self._array(int.from_bytes(self._read(4), "big"))
        if marker == 0xDE:
            return self._map(int.from_bytes(self._read(2), "big"))
        if marker == 0xDF:
            return self._map(int.from_bytes(self._read(4), "big"))
        raise ValueError("Unsupported public block data.")

    def _map(self, count: int) -> dict[Any, Any]:
        out: dict[Any, Any] = {}
        for _ in range(count):
            key = self.unpack()
            if isinstance(key, bytes):
                try:
                    key = key.decode("utf-8")
                except Exception:
                    pass
            out[key] = self.unpack()
        return out

    def _array(self, count: int) -> list[Any]:
        return [self.unpack() for _ in range(count)]

    def _u8(self) -> int:
        if self.pos >= len(self.data):
            raise ValueError("Public block data ended early.")
        value = self.data[self.pos]
        self.pos += 1
        return value

    def _read(self, size: int) -> bytes:
        end = self.pos + size
        if end > len(self.data):
            raise ValueError("Public block data ended early.")
        chunk = self.data[self.pos:end]
        self.pos = end
        return chunk


def _as_address(value: Any) -> str:
    if isinstance(value, str) and valid_address(value):
        return value.upper()
    if isinstance(value, bytes) and len(value) == 32:
        return encode_address(value)
    return ""


def read_public_block(round_number: int) -> dict[str, Any] | None:
    code, body = public_get(f"/v2/blocks/{int(round_number)}?format=msgpack", timeout=8.0)
    if code != 200 or not body:
        return None
    try:
        packed = MsgPack(body).unpack()
    except Exception:
        return None
    if not isinstance(packed, dict):
        return None
    block = packed.get("block") if isinstance(packed.get("block"), dict) else {}
    cert = packed.get("cert") if isinstance(packed.get("cert"), dict) else {}
    voters: set[str] = set()
    for vote in cert.get("vote") or []:
        if not isinstance(vote, dict):
            continue
        address = _as_address(vote.get("snd"))
        if address:
            voters.add(address)
    proposer = _as_address(block.get("prp"))
    return {
        "round": int(block.get("rnd") or round_number),
        "proposer": proposer,
        "voters": voters,
        "votes": len(voters),
        "payout": block.get("pp"),
        "bonus": block.get("bi"),
        "fees": block.get("fc"),
    }


def read_public_account(address: str) -> dict[str, Any] | None:
    code, body = public_get(f"/v2/accounts/{address}")
    if code != 200:
        return None
    try:
        data = json.loads(body.decode("utf-8"))
    except Exception:
        return None
    return data if isinstance(data, dict) else None


def read_public_status() -> dict[str, Any] | None:
    code, body = public_get("/v2/status")
    if code != 200:
        return None
    try:
        data = json.loads(body.decode("utf-8"))
    except Exception:
        return None
    return data if isinstance(data, dict) else None


def read_public_supply() -> dict[str, Any] | None:
    code, body = public_get("/v2/ledger/supply")
    if code != 200:
        return None
    try:
        data = json.loads(body.decode("utf-8"))
    except Exception:
        return None
    return data if isinstance(data, dict) else None


def read_public_block_json(round_number: int) -> dict[str, Any] | None:
    code, body = public_get(f"/v2/blocks/{int(round_number)}?format=json")
    if code != 200:
        return None
    try:
        data = json.loads(body.decode("utf-8"))
    except Exception:
        return None
    block = data.get("block") if isinstance(data, dict) else None
    return block if isinstance(block, dict) else None


class PublicFeed:
    def __init__(self) -> None:
        self.last_round = 0
        self.last_accounts = 0.0
        self.addresses: list[str] = []
        self.stake = 0
        self.online = 0
        self.last_proposed = 0
        self.last_heartbeat = 0

    def follow(self, address_text: str, hooks: dict[str, Any]) -> None:
        addresses, error = parse_addresses(address_text)
        set_status = hooks["set_status"]
        publish = hooks["publish"]
        if error:
            set_status(
                source="public",
                sync="Waiting",
                safety="warn",
                safetyNote=error,
                banner="Enter an Algorand address in Settings.",
            )
            return
        if addresses != self.addresses:
            self.addresses = addresses
            self.last_round = 0
            self.last_accounts = 0.0
            self.last_proposed = 0
            self.last_heartbeat = 0
        status = read_public_status()
        if not status:
            set_status(
                source="public",
                sync="Stopped",
                safety="warn",
                safetyNote="The public Algorand service is not answering.",
            )
            return
        current = int(status.get("last-round") or 0)
        set_status(
            round=current,
            sync="Public",
            source="public",
            infopanel=False,
            safety="ok",
            safetyNote="Using public Algorand data for the saved address.",
            banner=None,
        )
        now = time.time()
        if now - self.last_accounts >= 12.0 or not self.last_accounts:
            self._refresh_accounts(hooks)
            self.last_accounts = now
        if current <= 0:
            return
        if self.last_round <= 0:
            self.last_round = current
            self._publish_round(current, hooks)
            return
        start = self.last_round + 1
        if current - self.last_round > 3:
            start = current
        for rnd in range(start, current + 1):
            self._publish_round(rnd, hooks)
        self.last_round = current

    def _refresh_accounts(self, hooks: dict[str, Any]) -> None:
        stake = 0
        heartbeat = 0
        proposed = 0
        for address in self.addresses:
            account = read_public_account(address)
            if not account:
                continue
            if str(account.get("status") or "") == "Online":
                stake += int(account.get("amount") or 0)
            heartbeat = max(heartbeat, int(account.get("last-heartbeat") or 0))
            proposed = max(proposed, int(account.get("last-proposed") or 0))
        supply = read_public_supply() or {}
        self.stake = stake
        self.online = int(supply.get("online-stake") or supply.get("online-money") or 0)
        if proposed > self.last_proposed:
            self.last_proposed = proposed
            hooks["note_created"](proposed)
        if heartbeat > 0:
            if self.last_heartbeat <= 0:
                self.last_heartbeat = heartbeat
                hooks["set_status"](lastHeartbeat=heartbeat)
            elif heartbeat > self.last_heartbeat:
                self.last_heartbeat = heartbeat
                hooks["note_heartbeat"](heartbeat)
        chance = hooks["no_block"](self.stake, self.online, int(hooks["round"]() or 0), self.last_proposed or hooks["created"]())
        hooks["set_status"](noBlock=None if chance is None else round(chance, 2))

    def _publish_round(self, round_number: int, hooks: dict[str, Any]) -> None:
        block = read_public_block(round_number)
        if not block:
            return
        watched = set(self.addresses)
        our_vote = bool(watched & set(block["voters"]))
        won = block["proposer"] in watched
        hooks["publish"]({"kind": "round", "round": round_number})
        hooks["publish"](
            {
                "kind": "public-block",
                "round": round_number,
                "votes": int(block["votes"] or 0),
                "ourVote": our_vote,
                "won": won,
            }
        )
        if won:
            hooks["note_created"](round_number)
            self.last_proposed = max(self.last_proposed, round_number)
            record = hooks.get("record_win")
            if record:
                record(round_number, block["proposer"])
            hooks["publish"]({"kind": "won-block", "round": round_number, "sender": block["proposer"]})
            hooks["announce_win"](round_number)
