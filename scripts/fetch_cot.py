#!/usr/bin/env python3
"""CFTC Commitments of Traders (COT) -> data/cot/<market>.json + data/cot/index.json

Source: CFTC Public Reporting Environment, https://publicreporting.cftc.gov (US government, public domain, no key).
  Legacy, Futures-and-Options Combined ........ jun7-fc8e   large speculators / commercials
  Disaggregated, Combined (metals, energy) .... kh3c-gbw2   managed money / producers / swap dealers
  Traders in Financial Futures, Combined ...... yw9f-hn96   leveraged funds / asset managers / dealers

Why the COMBINED reports: the charts of Elliott Wave International ("as % of total non-spreading open interest") only match
them. Checked 2026-12-25 on gold: 47.79 / -54.63 (as of 2026-12-16), 10.76 / -13.33 (2022-09-27), 13.52 / -16.10
(2022-11-01) and 13.91 (2023-10-10) all come out to the last digit with

    % = (long - short) / (total open interest - non-commercial spreading) * 100

The futures-only report gives 54.45 / -61.50 for the same day.

Two dates are kept for every report (no look-ahead):
  asOfDate     the day the positions were counted
  releaseDate  the day the public could read it (15:30 New York time)
Until 11 Dec 2026: Tuesday's positions on Friday. From 16 Dec 2026 (CFTC press release 9336-26): Monday's positions on
Wednesday and Wednesday's positions on Friday. Holidays, shutdowns and the 2023 ION outage come from the CFTC's release
schedule / historical special announcements pages. When a report turns up later than the calendar says, the real day is kept.

Nothing is ever overwritten with less data: a failed or thin download leaves the old files alone.
Run:  python scripts/fetch_cot.py [--full]
"""
import json
import os
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "cot")
API = "https://publicreporting.cftc.gov/resource/"
START = "2000-10-03"        # weekly publication began in 2000; before that the report came out every two weeks
LEG, DIS, TFF = "jun7-fc8e", "kh3c-gbw2", "yw9f-hn96"

# key: (contract code, second report, name in the CFTC file) - codes and names read from the CFTC API on 2026-12-25
MARKETS = {
    "gold": ("088691", "dis", "GOLD - COMMODITY EXCHANGE INC."),
    "silver": ("084691", "dis", "SILVER - COMMODITY EXCHANGE INC."),
    "copper": ("085692", "dis", "COPPER- #1 - COMMODITY EXCHANGE INC."),
    "plat": ("076651", "dis", "PLATINUM - NEW YORK MERCANTILE EXCHANGE"),
    "pall": ("075651", "dis", "PALLADIUM - NEW YORK MERCANTILE EXCHANGE"),
    "oil": ("067651", "dis", "WTI-PHYSICAL - NEW YORK MERCANTILE EXCHANGE"),
    "brent": ("06765T", "dis", "BRENT LAST DAY - NEW YORK MERCANTILE EXCHANGE"),
    "gas": ("023651", "dis", "NAT GAS NYME - NEW YORK MERCANTILE EXCHANGE"),
    "dxy": ("098662", "tff", "USD INDEX - ICE FUTURES U.S."),
    "eur": ("099741", "tff", "EURO FX - CHICAGO MERCANTILE EXCHANGE"),
    "gbp": ("096742", "tff", "BRITISH POUND - CHICAGO MERCANTILE EXCHANGE"),
    "jpy": ("097741", "tff", "JAPANESE YEN - CHICAGO MERCANTILE EXCHANGE"),
    "chf": ("092741", "tff", "SWISS FRANC - CHICAGO MERCANTILE EXCHANGE"),
    "cad": ("090741", "tff", "CANADIAN DOLLAR - CHICAGO MERCANTILE EXCHANGE"),
    "aud": ("232741", "tff", "AUSTRALIAN DOLLAR - CHICAGO MERCANTILE EXCHANGE"),
    "nzd": ("112741", "tff", "NZ DOLLAR - CHICAGO MERCANTILE EXCHANGE"),
    "mxn": ("095741", "tff", "MEXICAN PESO - CHICAGO MERCANTILE EXCHANGE"),
    "brl": ("102741", "tff", "BRAZILIAN REAL - CHICAGO MERCANTILE EXCHANGE"),
    "zar": ("122741", "tff", "SO AFRICAN RAND - CHICAGO MERCANTILE EXCHANGE"),
    "spx": ("13874A", "tff", "E-MINI S&P 500 - CHICAGO MERCANTILE EXCHANGE"),
    "ndx": ("209742", "tff", "NASDAQ MINI - CHICAGO MERCANTILE EXCHANGE"),
    "dow": ("124603", "tff", "DJIA x $5 - CHICAGO BOARD OF TRADE"),
    "btc": ("133741", "tff", "BITCOIN - CHICAGO MERCANTILE EXCHANGE"),
    "eth": ("146021", "tff", "ETHER CASH SETTLED - CHICAGO MERCANTILE EXCHANGE"),
}
L_COL = {"oi": "open_interest_all", "nl": "noncomm_positions_long_all", "ns": "noncomm_positions_short_all",
         "sp": "noncomm_postions_spread_all", "cl": "comm_positions_long_all", "cs": "comm_positions_short_all"}
# second report: a / b / c = the three groups shown, sp = every spreading column added up
D_COL = {"oi": "open_interest_all", "al": "m_money_positions_long_all", "as": "m_money_positions_short_all",
         "bl": "prod_merc_positions_long", "bs": "prod_merc_positions_short",
         "cl": "swap_positions_long_all", "cs": "swap__positions_short_all"}
D_SP = ["m_money_positions_spread", "swap__positions_spread_all", "other_rept_positions_spread"]
T_COL = {"oi": "open_interest_all", "al": "lev_money_positions_long", "as": "lev_money_positions_short",
         "bl": "asset_mgr_positions_long", "bs": "asset_mgr_positions_short",
         "cl": "dealer_positions_long_all", "cs": "dealer_positions_short_all"}
T_SP = ["lev_money_positions_spread", "asset_mgr_positions_spread", "dealer_positions_spread_all", "other_rept_positions_spread"]

# ---------------------------------------------------------------- release calendar
SEMI = date(2026, 12, 14)   # first as-of day of the twice-a-week schedule
OFFICIAL = {  # cftc.gov release schedule page, read 2026-12-25 (tentative through 2027)
    2026: {12: [16, 18, 23, 30]},
    2027: {1: [4, 6, 8, 13, 15, 20, 22, 27, 29], 2: [3, 5, 10, 12, 17, 19, 24, 26], 3: [3, 5, 10, 12, 17, 19, 24, 26, 31],
           4: [2, 7, 9, 14, 16, 21, 23, 28, 30], 5: [5, 7, 12, 14, 19, 21, 26, 28], 6: [2, 4, 9, 11, 16, 21, 23, 25, 30],
           7: [2, 7, 9, 14, 16, 21, 23, 28, 30], 8: [4, 6, 11, 13, 18, 20, 25, 27], 9: [1, 3, 8, 10, 15, 17, 22, 24, 29],
           10: [1, 6, 8, 13, 15, 20, 22, 27, 29], 11: [3, 5, 10, 15, 17, 19, 24, 29], 12: [1, 3, 8, 10, 15, 17, 22, 27, 29]},
}
OFF = sorted(date(y, m, d) for y, ms in OFFICIAL.items() for m, ds in ms.items() for d in ds)
LATE = {  # as-of day -> real release day
    # 2013 shutdown (press release 6745-13): the first on 25 Oct, two in the week of 28 Oct, the rest by 8 Nov (last day used)
    "2013-10-01": "2013-10-25", "2013-10-08": "2013-11-01", "2013-10-15": "2013-11-01", "2013-10-22": "2013-11-08",
    "2013-10-29": "2013-11-08", "2013-11-05": "2013-11-08",
    "2018-12-04": "2018-12-10",  # day of mourning
    # 2018-19 shutdown (press release 7864-19): one every Tuesday and Friday from 1 Feb 2019
    "2018-12-24": "2019-02-01", "2018-12-31": "2019-02-05", "2019-01-08": "2019-02-08", "2019-01-15": "2019-02-12",
    "2019-01-22": "2019-02-15", "2019-01-29": "2019-02-19", "2019-02-05": "2019-02-22", "2019-02-12": "2019-02-26",
    "2019-02-19": "2019-03-01", "2019-02-26": "2019-03-05", "2019-03-05": "2019-03-08",
    # ION cyber incident, 2023
    "2023-01-31": "2023-02-24", "2023-02-07": "2023-03-03", "2023-02-14": "2023-03-08", "2023-02-21": "2023-03-10",
    "2023-02-28": "2023-03-14", "2023-03-07": "2023-03-16", "2023-03-14": "2023-03-21",
    "2025-01-07": "2025-01-13",  # day of mourning
    # 2025 shutdown (notice of 9 Dec 2025) and the Christmas closure
    "2025-09-30": "2025-11-19", "2025-10-07": "2025-11-21", "2025-10-14": "2025-11-25", "2025-10-21": "2025-12-02",
    "2025-10-28": "2025-12-05", "2025-11-04": "2025-12-09", "2025-11-10": "2025-12-10", "2025-11-18": "2025-12-12",
    "2025-11-25": "2025-12-15", "2025-12-02": "2025-12-17", "2025-12-09": "2025-12-19", "2025-12-16": "2025-12-23",
    "2025-12-23": "2025-12-31",
}


def _nth(y, m, wd, n):
    d = date(y, m, 1)
    d += timedelta((wd - d.weekday()) % 7 + 7 * (n - 1))
    return d


def _last(y, m, wd):
    d = date(y + (m == 12), m % 12 + 1, 1) - timedelta(1)
    return d - timedelta((d.weekday() - wd) % 7)


def holidays(y):
    """US federal holidays as observed."""
    fixed = [date(y, 1, 1), date(y, 7, 4), date(y, 11, 11), date(y, 12, 25), date(y + 1, 1, 1)]
    if y >= 2021:
        fixed.append(date(y, 6, 19))
    out = set()
    for d in fixed:
        out.add(d - timedelta(1) if d.weekday() == 5 else d + timedelta(1) if d.weekday() == 6 else d)
    out |= {_nth(y, 1, 0, 3), _nth(y, 2, 0, 3), _last(y, 5, 0), _nth(y, 9, 0, 1), _nth(y, 10, 0, 2), _nth(y, 11, 3, 4)}
    return out


def add_business(d, n):
    while n > 0:
        d += timedelta(1)
        if d.weekday() < 5 and d not in holidays(d.year):
            n -= 1
    return d


def release_of(d):
    """Release day of a report by the CFTC's own calendar (LATE first)."""
    k = d.isoformat()
    if k in LATE:
        return date.fromisoformat(LATE[k])
    if d >= SEMI:
        for r in OFF:
            if r >= d + timedelta(2):
                return r if (r - d).days <= 7 else add_business(d, 2)
        return add_business(d, 2)
    # the old rule: the Friday of that week, one business day later for each federal holiday on its Wednesday - Friday
    fri = d + timedelta((4 - d.weekday()) % 7)
    if (fri - d).days == 0:
        fri = add_business(d, 3)
        return fri
    r, extra = fri, 0
    for i in range(3):
        if fri - timedelta(i) in holidays(fri.year):
            extra += 1
    while extra or r in holidays(r.year) or r.weekday() > 4:
        r += timedelta(1)
        if r.weekday() < 5 and r not in holidays(r.year) and extra:
            extra -= 1
    return r


# ---------------------------------------------------------------- download
def get(url, tries=4):
    err = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126 Safari/537.36"})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except Exception as e:  # noqa: BLE001
            err = e
            time.sleep(2 + 4 * i)
    raise err


def pull(ds, codes, cols, since):
    """All rows of one report for these contracts since a day: {code: {as-of: {field: int}}}"""
    sel = ["cftc_contract_market_code as c", "report_date_as_yyyy_mm_dd as d"] + ["%s as f%d" % (c, i) for i, c in enumerate(cols)]
    out, off = {}, 0
    while True:
        q = {"$select": ",".join(sel), "$where": "cftc_contract_market_code in (%s) and report_date_as_yyyy_mm_dd >= '%s'"
             % (",".join("'%s'" % c for c in codes), since), "$order": "report_date_as_yyyy_mm_dd,cftc_contract_market_code",
             "$limit": "20000", "$offset": str(off)}
        rows = get(API + ds + ".json?" + urllib.parse.urlencode(q))
        for r in rows:
            try:
                v = [int(float(r.get("f%d" % i, 0) or 0)) for i in range(len(cols))]
            except (TypeError, ValueError):
                continue
            if v[0] > 0:
                out.setdefault(r["c"].strip(), {})[r["d"][:10]] = v
        if len(rows) < 20000:
            return out
        off += 20000


def load(path):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:  # noqa: BLE001
        return None


def save(path, doc):
    txt = json.dumps(doc, ensure_ascii=False, separators=(",", ":"))
    try:
        with open(path, encoding="utf-8") as f:
            if f.read() == txt:
                return False
    except OSError:
        pass
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(txt)
    os.replace(tmp, path)
    return True


L_KEYS = ["oi", "nl", "ns", "sp", "cl", "cs"]
G_KEYS = ["oi", "al", "as", "bl", "bs", "cl", "cs", "sp"]


def to_rows(doc):
    """file -> {as-of: (legacy list, group list or None)}"""
    if not doc or not doc.get("asOfDate"):
        return {}
    L, G, g0 = doc["L"], doc.get("G") or {}, doc.get("g0", 0)
    out = {}
    for i, d in enumerate(doc["asOfDate"]):
        g = [G[k][i - g0] for k in G_KEYS] if G and i >= g0 else None
        out[d] = ([L[k][i] for k in L_KEYS], g if g and g[0] else None)
    return out


def pack(key, rows, rel):
    code, kind, name = MARKETS[key]
    ds = sorted(rows)
    g0 = next((i for i, d in enumerate(ds) if rows[d][1]), len(ds))
    doc = {"v": 1, "k": key, "code": code, "name": name, "g": kind, "asOfDate": ds, "releaseDate": [rel(d) for d in ds],
           "L": {k: [rows[d][0][j] for d in ds] for j, k in enumerate(L_KEYS)}, "g0": g0,
           "G": {k: [(rows[d][1] or [0] * 8)[j] for d in ds[g0:]] for j, k in enumerate(G_KEYS)}}
    return doc


def pct(net, oi, sp):
    return round(100.0 * net / (oi - sp), 3) if oi > sp else None


def stats(ds, v):
    """The same numbers the chart works out (3-year / 1-year position in the range, z-score, change over a week), newest report only.
    Only past reports are used, one per calendar week, so the twice-a-week schedule does not count double."""
    n = len(ds) - 1
    t = [date.fromisoformat(d) for d in ds]
    wk = [x.isocalendar()[:2] for x in t]
    use = [i for i in range(n + 1) if i == n or (wk[i] != wk[i + 1] and wk[i] != wk[n])]

    def win(days):
        return [v[i] for i in use if (t[n] - t[i]).days <= days and v[i] is not None]
    w3, w1, cur = win(1092), win(364), v[n]
    if cur is None or len(w3) < 100:
        return {}
    m = sum(w3) / len(w3)
    sd = (sum((x - m) ** 2 for x in w3) / len(w3)) ** 0.5
    back = [(abs((t[n] - t[i]).days - 7), i) for i in range(n) if 5 <= (t[n] - t[i]).days <= 10]
    pos = lambda w: round(100 * (cur - min(w)) / (max(w) - min(w))) if max(w) > min(w) else 50  # noqa: E731
    return {"i3": pos(w3), "i1": pos(w1), "z": round((cur - m) / sd, 2) if sd else 0,
            "w": round(cur - v[min(back)[1]], 2) if back else None}


def main():
    full = "--full" in sys.argv
    os.makedirs(OUT, exist_ok=True)
    idx_path = os.path.join(OUT, "index.json")
    idx = load(idx_path) or {}
    late = dict(idx.get("late") or {})
    old = {k: load(os.path.join(OUT, k + ".json")) for k in MARKETS}
    if any(v is None for v in old.values()):
        full = True
    since = START if full else (date.today() - timedelta(200)).isoformat()
    codes = {k: v[0] for k, v in MARKETS.items()}
    leg = pull(LEG, codes.values(), [L_COL[k] for k in L_KEYS], since)
    second = {}
    for kind, ds, col, sp in (("dis", DIS, D_COL, D_SP), ("tff", TFF, T_COL, T_SP)):
        want = [codes[k] for k in MARKETS if MARKETS[k][1] == kind]
        try:
            raw = pull(ds, want, [col[k] for k in G_KEYS[:-1]] + sp, since)
        except Exception as e:  # noqa: BLE001
            print("second report %s failed: %s" % (kind, e), file=sys.stderr)
            raw = {}
        for c, m in raw.items():
            second[c] = {d: v[:7] + [sum(v[7:])] for d, v in m.items()}

    # a report that appeared later than the calendar said keeps its real day (dataset time stamp of the CFTC)
    prev_last = max([v["asOfDate"][-1] for v in old.values() if v] or [""])
    new_last = max([max(m) for m in leg.values() if m] or [""])
    if prev_last and new_last > prev_last:
        try:
            up = datetime.fromtimestamp(get("https://publicreporting.cftc.gov/api/views/%s.json" % LEG)["rowsUpdatedAt"], timezone.utc)
            real = (up - timedelta(hours=5)).date()
            if release_of(date.fromisoformat(new_last)) < real <= date.today() and real - date.fromisoformat(new_last) < timedelta(90):
                late[new_last] = real.isoformat()
        except Exception as e:  # noqa: BLE001
            print("time stamp not read: %s" % e, file=sys.stderr)

    def rel(d):
        return late.get(d) or release_of(date.fromisoformat(d)).isoformat()

    changed, head = [], {}
    for k, (code, kind, name) in MARKETS.items():
        base = {} if full else to_rows(old[k])
        fresh = leg.get(code, {})
        for d, v in fresh.items():
            if d < START or v[1] + v[3] + v[4] > v[0] * 1.02:   # a broken row: longs above the open interest
                continue
            base[d] = (v, second.get(code, {}).get(d) or (base.get(d) or (None, None))[1])
        had = to_rows(old[k])
        if len(base) < 40 or len(base) < len(had) - 1 or (had and max(base) < max(had)):
            print("%s: thin answer (%d rows, had %d) - old file kept" % (k, len(base), len(had)), file=sys.stderr)
            base = had
        if not base:
            continue
        doc = pack(k, base, rel)
        if save(os.path.join(OUT, k + ".json"), doc):
            changed.append(k)
        L, n = doc["L"], len(doc["asOfDate"])
        sv = [pct(a - b, o, x) for a, b, o, x in zip(L["nl"], L["ns"], L["oi"], L["sp"])]
        cv = [pct(a - b, o, x) for a, b, o, x in zip(L["cl"], L["cs"], L["oi"], L["sp"])]
        head[k] = {"d": doc["asOfDate"][-1], "r": doc["releaseDate"][-1], "n": n, "s": sv[-1], "c": cv[-1]}
        head[k].update(stats(doc["asOfDate"], sv))
        head[k]["ci3"] = stats(doc["asOfDate"], cv).get("i3")
    if len(head) < 10:
        print("too little built - index not written", file=sys.stderr)
        sys.exit(1)
    doc = {"v": 1, "src": "CFTC Commitments of Traders, Futures-and-Options Combined (publicreporting.cftc.gov) - public domain",
           "formula": "(long - short) / (open interest - non-commercial spreading) * 100",
           "semi": SEMI.isoformat(), "cal": [d.isoformat() for d in OFF], "late": late, "mk": head}
    if save(idx_path, doc):
        changed.append("index")
    print("cot: %d markets, newest %s, changed: %s" % (len(head), max(h["d"] for h in head.values()), changed or "nothing"))
    # the brain-data workflow only adds its own files, so put these in its next commit from here
    if changed and os.environ.get("GITHUB_ACTIONS"):
        subprocess.run(["git", "add", "data/cot"], cwd=ROOT, check=False)


if __name__ == "__main__":
    main()
