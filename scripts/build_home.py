"""data/home.json for the new look (assets/nl, 31 Dec 2026): small packed lines so the first page opens fast.

  assets  2 years of daily closes of the seven market tiles (from data/brain_ext.json px.*.hist_d, prices only, no forecasts)
  lines   about 84 weekly closes per stock (from data/market.json), adjusted so the last point is today's price
  macro   official US figures, last 60 points (from data/brain.json, government series only)
  radar   how often each warning gauge was right (from data/backtest.json)

A line is packed as two characters per point (4,096 steps between lo and hi). Everything else on the page comes from
data/market_lite.json and data/econ.json. Called by fetch_market.py; it stages its own file because workflow files cannot be changed from here."""
import datetime
import json
import math
import os
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "home.json")
A64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
ASSETS = {"spx": 2, "ndx": 2, "set": 2, "gold": 2, "btc": 0, "oil": 2, "usdthb": 2}
MACRO = ["cpi", "core_pce", "unrate", "ff", "y10", "gdp", "retail", "indpro", "claims"]


def rd(name):
    with open(os.path.join(ROOT, "data", name), encoding="utf-8") as f:
        return json.load(f)


def sig(x, n=5):
    if x is None or (isinstance(x, float) and not math.isfinite(x)):
        return None
    return float(f"{x:.{n}g}")


def pack(v):
    lo, hi = min(v), max(v)
    r = (hi - lo) or 1
    out = []
    for x in v:
        k = round((x - lo) / r * 4095)
        out.append(A64[k >> 6] + A64[k & 63])
    return "".join(out), sig(lo, 7), sig(hi, 7)


def build():
    m, x, b, bt = rd("market.json"), rd("brain_ext.json"), rd("brain.json"), rd("backtest.json")
    day = datetime.date.fromisoformat
    res = {"at": m["generated_at"], "assets": {}, "lines": {}, "macro": {}, "radar": []}
    for k, dp in ASSETS.items():
        h = [(r[0], r[1]) for r in x["px"][k]["hist_d"] if r[1]][-520:]
        if len(h) < 60:
            continue
        s, lo, hi = pack([p for _, p in h])
        gap = "".join(chr(48 + min(74, (day(h[i][0]) - day(h[i - 1][0])).days)) if i else "0" for i in range(len(h)))
        res["assets"][k] = {"dp": dp, "d": h[0][0], "dt": gap, "s": s, "lo": lo, "hi": hi}
    for t, s in m["stocks"].items():
        c = s.get("c") or []
        c = c.split(",") if isinstance(c, str) else c
        c = [float(q) for q in c if q not in ("", None) and float(q) > 0]
        if not s.get("price") or len(c) < 60:
            continue
        k = s["price"] / c[-1]
        res["lines"][t] = list(pack([q * k for q in c[-420:][::-1][::5][::-1]]))
    for k in MACRO:
        q = b.get("macro", {}).get(k)
        if q and q.get("hist"):
            res["macro"][k] = {i: q.get(i) for i in ("th", "en", "unit", "t", "v", "m3")}
            res["macro"][k]["h"] = [sig(p[1], 4) for p in q["hist"][-60:]]
    for q in bt.get("gauges", []):
        h = (q.get("h") or {}).get("126") or {}
        nm = q.get("t") or {}
        if h.get("beat_base") is not None:
            res["radar"].append([q.get("th") or nm.get("th"), q.get("en") or nm.get("en"), h.get("beat_base"), h.get("n")])
    if len(res["assets"]) < 5 or len(res["lines"]) < 300:
        raise RuntimeError(f"thin result: {len(res['assets'])} assets, {len(res['lines'])} stocks")
    return res


def main():
    res = build()
    txt = json.dumps(res, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(txt)
    if os.environ.get("GITHUB_ACTIONS"):
        subprocess.run(["git", "add", "data/home.json"], cwd=ROOT, check=False)
    print(f"home.json: {len(res['assets'])} assets, {len(res['lines'])} stocks, {len(txt) // 1024} KB")


if __name__ == "__main__":
    main()
