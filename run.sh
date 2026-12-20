#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
# Lower priority than algod. This watcher must never compete with the node.
exec nice -n 10 ionice -c3 python3 collector/server.py
