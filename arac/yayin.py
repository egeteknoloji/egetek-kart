#!/usr/bin/env python3
"""Yeni sürüm: python3 arac/yayin.py 1.29 "kısa not" "kısa not"
index.html, sw.js ve surum.json içindeki sürümü birlikte yükseltir."""
import datetime, json, pathlib, re, sys
if len(sys.argv) < 3 or not re.fullmatch(r"\d+\.\d+", sys.argv[1]):
    sys.exit(__doc__)
v, notes = sys.argv[1], sys.argv[2:]
root = pathlib.Path(__file__).resolve().parent.parent
old = json.loads((root / "surum.json").read_text("utf-8"))["surum"]
if tuple(map(int, v.split("."))) <= tuple(map(int, old.split("."))):
    sys.exit(f"Sürüm {old} değerinden büyük olmalı.")
out = {}
for f in ("index.html", "sw.js"):
    s, n = re.subn(r'const VER="[\d.]+"', f'const VER="{v}"', (root / f).read_text("utf-8"))
    if n != 1:
        sys.exit(f"{f}: VER satırı {n} kez bulundu, 1 olmalı. Hiçbir dosya değişmedi.")
    out[f] = s
for f, s in out.items():
    (root / f).write_text(s, "utf-8")
(root / "surum.json").write_text(json.dumps({"surum": v, "tarih": datetime.date.today().isoformat(), "notlar": notes}, ensure_ascii=False) + "\n", "utf-8")
print(f"{old} -> {v}")
