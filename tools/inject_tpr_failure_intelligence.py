#!/usr/bin/env python3
"""Idempotently embed the TPR Failure Intelligence enhancement into the offline index.

Usage: python tools/inject_tpr_failure_intelligence.py
The application must work from a single locally-opened index.html, without fetch().
No changes are made to Test Performance FPY logic.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INDEX = ROOT / "index.html"
MODULE = ROOT / "modules" / "tpr-failure-intelligence.js"
START = "<!-- TPR FAILURE INTELLIGENCE V1: BEGIN -->"
END = "<!-- TPR FAILURE INTELLIGENCE V1: END -->"


def inject(index: str, addon: str) -> str:
    if "</script>" in addon.lower():
        raise ValueError("Addon cannot contain a literal </script> closing tag.")
    payload = (
        START
        + "\n<script id=\"smtinel-tpr-failure-intelligence-v1\">\n"
        + addon.rstrip()
        + "\n</script>\n"
        + END
        + "\n"
    )
    if START in index or END in index:
        if index.count(START) != 1 or index.count(END) != 1:
            raise ValueError("Partial or duplicate injection markers.")
        start = index.index(START)
        end = index.index(END, start) + len(END)
        if index[end:end + 1] == "\n":
            end += 1
        return index[:start] + payload + index[end:]
    close = index.lower().rfind("</body>")
    if close == -1:
        raise ValueError("index.html closing body tag was not found.")
    return index[:close] + payload + index[close:]


def main() -> None:
    index = INDEX.read_text(encoding="utf-8")
    addon = MODULE.read_text(encoding="utf-8")
    result = inject(index, addon)
    if result != index:
        INDEX.write_text(result, encoding="utf-8")
        print("Embedded TPR Failure Intelligence in index.html (offline safe).")
    else:
        print("TPR Failure Intelligence is already current.")


if __name__ == "__main__":
    main()
