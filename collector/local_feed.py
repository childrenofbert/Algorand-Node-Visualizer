"""Read the local node directly when InfoPanel is not supplying status.

These are small localhost reads. They stay off while InfoPanel is providing
a fresh snapshot, so the visualizer does not ask the node for the same data twice.
"""

from __future__ import annotations

import json
import time
from typing import Any, Callable

NodeGet = Callable[[str], tuple[int | None, bytes]]

STATUS_EVERY = 2.0
DETAIL_EVERY = 4.0
DEFAULT_ROUND_SECONDS = 2.9


def _json(body: bytes) -> Any:
    try:
        return json.loads(body.decode("utf-8"))
    except Exception:
        return None


def key_life(keys: list[dict[str, int]], current_round: int, round_seconds: float) -> tuple[int | None, str | None]:
    active = None
    for key in keys:
        first = int(key.get("first") or 0)
        last = int(key.get("last") or 0)
        if current_round >= first and current_round <= last and (active is None or last > active["last"]):
            active = {"first": first, "last": last}
    if active is None or current_round <= 0 or round_seconds <= 0:
        return None, None
    left = active["last"] - current_round
    if left < 0:
        return 0, "Expired"
    days = left * round_seconds / 86400.0
    return int(days), "Soon" if days <= 5 else None


class LocalNodeFeed:
    def __init__(self) -> None:
        self.addresses: list[str] = []
        self.keys: list[dict[str, int]] = []
        self.stake = 0
        self.online = 0
        self.stake_known = False
        self.supply_known = False
        self.last_proposed = 0
        self.last_heartbeat = 0
        self.round_seconds = DEFAULT_ROUND_SECONDS
        self._pace_round = 0
        self._pace_at = 0.0
        self.last_detail = 0.0

    def note_pace(self, round_number: int) -> None:
        now = time.time()
        if self._pace_round and round_number > self._pace_round and self._pace_at:
            sample = (now - self._pace_at) / (round_number - self._pace_round)
            if 0.5 < sample < 10.0:
                self.round_seconds = sample
        if round_number and round_number != self._pace_round:
            self._pace_round = round_number
            self._pace_at = now

    def refresh_details(self, node_get: NodeGet, current_round: int) -> bool:
        code, body = node_get("/v2/participation")
        if code != 200:
            return False
        raw_keys = _json(body)
        if not isinstance(raw_keys, list):
            return False

        keys: list[dict[str, int]] = []
        addresses: list[str] = []
        seen: set[str] = set()
        proposed = 0
        for item in raw_keys:
            if not isinstance(item, dict):
                continue
            address = str(item.get("address") or "")
            if len(address) != 58:
                continue
            keys.append(
                {
                    "first": int(item.get("effective-first-valid") or 0),
                    "last": int(item.get("effective-last-valid") or 0),
                }
            )
            proposed = max(proposed, int(item.get("last-block-proposal") or 0))
            if address not in seen:
                seen.add(address)
                addresses.append(address)

        stake = 0
        heartbeat = 0
        stake_known = False
        for address in addresses:
            code, body = node_get("/v2/accounts/" + address)
            if code != 200:
                continue
            account = _json(body)
            if not isinstance(account, dict):
                continue
            stake_known = True
            stake += int(account.get("amount") or 0)
            heartbeat = max(heartbeat, int(account.get("last-heartbeat") or 0))
            proposed = max(proposed, int(account.get("last-proposed") or 0))

        online = 0
        supply_known = False
        code, body = node_get("/v2/ledger/supply")
        if code == 200:
            supply = _json(body)
            if isinstance(supply, dict):
                online = int(supply.get("online-money") or supply.get("online-stake") or 0)
                supply_known = online > 0

        self.keys = keys
        self.addresses = addresses
        self.stake = stake
        self.stake_known = stake_known
        self.online = online
        self.supply_known = supply_known
        if proposed > self.last_proposed:
            self.last_proposed = proposed
        if heartbeat > self.last_heartbeat:
            self.last_heartbeat = heartbeat
        self.last_detail = time.time()
        self.note_pace(current_round)
        return True

    def key_status(self, current_round: int) -> tuple[int | None, str | None]:
        return key_life(self.keys, current_round, self.round_seconds)
