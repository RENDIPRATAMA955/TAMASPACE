#!/usr/bin/env python3
"""Fetch the published JPY/IDR rate from Smiles Japan and update static JSON.

This reads the public Smiles exchange-rate page, not the private app transaction API.
It deliberately fails closed when the rate cannot be parsed.
"""
from __future__ import annotations

import json
import re
import sys
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import Request, urlopen

URL = "https://www.smileswallet.com/japan/exchange-rates/jpy-to-idr/"
OUTPUT = Path("data/smiles-jpy-idr.json")


class VisibleText(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []
        self.hidden = 0

    def handle_starttag(self, tag: str, attrs) -> None:
        if tag.lower() in {"script", "style", "noscript"}:
            self.hidden += 1

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() in {"script", "style", "noscript"} and self.hidden:
            self.hidden -= 1

    def handle_data(self, data: str) -> None:
        if not self.hidden:
            self.parts.append(data)


def main() -> int:
    request = Request(
        URL,
        headers={
            "User-Agent": "Mozilla/5.0 (compatible; PratamaSpaceRateBot/1.0)",
            "Accept": "text/html,application/xhtml+xml",
        },
    )
    try:
        with urlopen(request, timeout=30) as response:
            if response.status != 200:
                raise RuntimeError(f"Smiles HTTP {response.status}")
            html = response.read().decode("utf-8", errors="replace")
    except Exception as exc:
        print(f"ERROR: Could not fetch Smiles page: {exc}", file=sys.stderr)
        return 1

    parser = VisibleText()
    parser.feed(html)
    visible = re.sub(r"\s+", " ", " ".join(parser.parts)).strip()

    # The page's headline shows "JPY 1 ... IDR 114.30".
    match = re.search(
        r"\bJPY\s*1\b.{0,160}?\bIDR\s*([0-9][0-9.,]*)",
        visible,
        flags=re.IGNORECASE,
    )
    if not match:
        print("ERROR: Could not find the JPY 1 to IDR rate in Smiles page text.", file=sys.stderr)
        return 1

    raw_rate = match.group(1).replace(",", "")
    try:
        rate = float(raw_rate)
    except ValueError:
        print(f"ERROR: Invalid rate value: {raw_rate}", file=sys.stderr)
        return 1
    if not (1 <= rate <= 10000):
        print(f"ERROR: Rate outside expected sanity range: {rate}", file=sys.stderr)
        return 1

    updated_match = re.search(
        r"Last updated on:\s*([0-9]{4}\s+[A-Za-z]+\s+[0-9]{1,2},\s*[A-Za-z]+\s+[0-9]{1,2}:[0-9]{2})",
        visible,
        flags=re.IGNORECASE,
    )
    if not updated_match:
        updated_match = re.search(
            r"([0-9]{4}\s+[A-Za-z]+\s+[0-9]{1,2},\s*[A-Za-z]+\s+[0-9]{1,2}:[0-9]{2})",
            visible,
            flags=re.IGNORECASE,
        )
    source_updated = updated_match.group(1) if updated_match else "Waktu pembaruan tidak tercantum"

    previous = {}
    if OUTPUT.exists():
        try:
            previous = json.loads(OUTPUT.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            previous = {}

    rate_changed = (
        previous.get("rate") != rate
        or previous.get("source_updated") != source_updated
    )
    fetched_at = (
        datetime.now(timezone.utc).isoformat(timespec="seconds")
        if rate_changed or not previous.get("fetched_at_utc")
        else previous["fetched_at_utc"]
    )
    payload = {
        "rate": rate,
        "base": "JPY",
        "quote": "IDR",
        "source": "Smiles Japan",
        "source_url": URL,
        "source_updated": source_updated,
        "fetched_at_utc": fetched_at,
        "note": "Kurs publik Smiles; kurs transaksi final dapat berubah saat konfirmasi transfer di aplikasi.",
    }

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Updated Smiles JPY/IDR: 1 JPY = {rate} IDR ({source_updated})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
