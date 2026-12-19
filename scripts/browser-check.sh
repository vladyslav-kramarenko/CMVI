#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
cache="${XDG_CACHE_HOME:-$HOME/.cache}/cmvi-browser"
mkdir -p "$cache"
if [[ ! -x "$cache/python/bin/python" ]]; then
  python3 -m venv "$cache/python"
fi
python="$cache/python/bin/python"
if ! "$python" -c 'from importlib.metadata import version; assert version("playwright") == "1.56.0"' 2>/dev/null; then
  "$python" -m pip install --disable-pip-version-check 'playwright==1.56.0'
fi
if [[ -z "${CHROME_BIN:-}" ]]; then
  for bin in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" google-chrome google-chrome-stable chromium chromium-browser; do
    if location=$(command -v "$bin") && "$location" --version >/dev/null 2>&1; then
      export CHROME_BIN="$location"
      break
    fi
  done
fi
if [[ -z "${CHROME_BIN:-}" ]]; then
  "$python" -m playwright install chromium --only-shell
fi
exec "$python" tests/browser.py
