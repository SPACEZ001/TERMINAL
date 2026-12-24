#!/usr/bin/env python3
"""Builds data/econ.json -- the economic calendar the site reads (same-origin, no API key).

2026-12-04 (owner's choice "ข"): built ONLY from official, public schedules and public-domain numbers.
The old source (the Faireconomy / ForexFactory weekly feed) is no longer used.

  * US release dates   - FRED release calendars (St. Louis Fed), one page per release, this year + next.
                         The dates are the agencies' own published schedules (BLS, BEA, Census, Fed, DOL).
  * FOMC decisions     - the Federal Reserve's FOMC calendar page (fallback: data/brain_ext.json events.next.fomc).
  * ECB / BoE / BoJ / BOT decision days - the published 2026-2027 meeting calendars of each central bank
                         (checked 2026-12-04, see CB_DATES); add the next year when they publish it.
  * "actual" / "prev"  - the released figure from FRED (public-domain series from BLS / BEA / Census / Fed / DOL),
                         filled once the release time has passed and FRED has the new period. Later revisions
                         show up too, so a figure can differ from the first print.
  * No "forecast" (consensus) figures: those belong to private data companies.

Output keeps the shape the site, the Market Brain and the Worker alerts already read:
{generated_at, source, economicCalendar:[{event, event_th, country, impact, estimate, actual, prev, time, unit, src}]}
time = UTC "YYYY-MM-DD HH:MM:SS".
"""
import json
import re
import sys
import urllib.request
from datetime import date, datetime, timedelta, timezone

try:
    from zoneinfo import ZoneInfo
except ImportError:  # pragma: no cover
    ZoneInfo = None

# 2026-12-16: FRED refuses the old "Mozilla/5.0 (spacez-terminal economic calendar)" string (every release page timed out since
# 2026-12-11); this one, the same as fetch_brain.py, is answered at once
UA = {"User-Agent": "Mozilla/5.0 (compatible; SPACEZ-TERMINAL/1.0; +https://spacez001.github.io/TERMINAL/)"}
TODAY = datetime.now(timezone.utc).date()
WIN_FROM = TODAY - timedelta(days=28)
WIN_TO = TODAY + timedelta(days=75)
MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september",
          "october", "november", "december"]


def _get(url, timeout=40):
    """GET with one retry (2026-12-15: FRED timed out from the GitHub runners for days; a second, longer try helps)"""
    last = None
    for t in (timeout, timeout + 35):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=t) as r:
                return r.read().decode("utf-8", "ignore")
        except Exception as e:  # noqa: BLE001
            last = e
    raise last


def _old_events():
    """the events of the file already published (kept for a release whose calendar could not be read this time)"""
    try:
        with open("data/econ.json", encoding="utf-8") as fh:
            return json.load(fh).get("economicCalendar") or []
    except Exception:  # noqa: BLE001
        return []


def utc(d, hh, mm, tz):
    """local release time -> UTC string"""
    if ZoneInfo is None:
        raise RuntimeError("zoneinfo missing")
    dt = datetime(d.year, d.month, d.day, hh, mm, tzinfo=ZoneInfo(tz)).astimezone(timezone.utc)
    return dt.strftime("%Y-%m-%d %H:%M:%S")


# ------------------------------------------------------------------ FRED numbers
_SERIES = {}


def series(sid):
    """[(date, value)] from FRED's public csv (no key)."""
    if sid in _SERIES:
        return _SERIES[sid]
    start = (TODAY - timedelta(days=900)).isoformat()
    raw = _get("https://fred.stlouisfed.org/graph/fredgraph.csv?id=%s&cosd=%s" % (sid, start))
    out = []
    for line in raw.splitlines()[1:]:
        p = line.split(",")
        if len(p) != 2 or p[1].strip() in ("", "."):
            continue
        try:
            out.append((date.fromisoformat(p[0].strip()), float(p[1])))
        except ValueError:
            continue
    _SERIES[sid] = out
    return out


def month_back(d, n):
    y, m = d.year, d.month - n
    while m <= 0:
        m += 12
        y -= 1
    return date(y, m, 1)


def ref_period(rel, d):
    """the observation date FRED uses for the period a release on day d reports"""
    lag = rel.get("lag", 1)
    if lag == "q":
        q0 = (d.month - 1) // 3 * 3 + 1            # first month of the release's quarter
        return month_back(date(d.year, q0, 1), 3)  # the quarter before
    if lag == "w":
        return d - timedelta(days=5)               # claims: week ending the Saturday before
    return month_back(d, lag)


def value_at(sid, obs, how):
    """the released figure for period obs, and the one before"""
    s = series(sid)
    if not s:
        return None, None
    idx = {t: i for i, (t, _) in enumerate(s)}
    i = idx.get(obs)
    if i is None and how == "lvl_w":               # weekly: the nearest obs within 3 days
        for k, (t, _) in enumerate(s):
            if abs((t - obs).days) <= 3:
                i = k
    if i is None:
        return None, None

    def at(k):
        if k < 1 and how in ("mm", "diff"):
            return None
        if k < 12 and how == "yy":
            return None
        v = s[k][1]
        if how == "mm":
            return round((v / s[k - 1][1] - 1) * 100, 1)
        if how == "yy":
            t = s[k][0]
            prev = [x for x in s if x[0] == date(t.year - 1, t.month, 1)]
            return round((v / prev[0][1] - 1) * 100, 1) if prev else None
        if how == "diff":
            return round(v - s[k - 1][1])
        if how in ("lvl_k", "lvl_w"):
            return round(v / 1000.0) if how == "lvl_w" else round(v)
        if how == "lvl_m":
            return round(v / 1000.0, 2)
        return round(v, 2)
    return at(i), (at(i - 1) if i >= 1 else None)


# ------------------------------------------------------------------ what to show
# rid = FRED release id; kw = a word its calendar page must contain (guards against a wrong id)
RELEASES = [
    {"rid": 10, "kw": "Consumer Price", "src": "BLS", "t": (8, 30), "lag": 1, "items": [
        ("CPI m/m", "เงินเฟ้อ CPI เทียบเดือนก่อน", "high", "CPIAUCSL", "mm", "%"),
        ("CPI y/y", "เงินเฟ้อ CPI เทียบปีก่อน", "high", "CPIAUCSL", "yy", "%"),
        ("Core CPI m/m", "เงินเฟ้อพื้นฐาน (Core CPI) เทียบเดือนก่อน", "high", "CPILFESL", "mm", "%")]},
    {"rid": 50, "kw": "Employment Situation", "src": "BLS", "t": (8, 30), "lag": 1, "items": [
        ("Non-Farm Employment Change", "การจ้างงานนอกภาคเกษตร (Non-Farm Payrolls)", "high", "PAYEMS", "diff", "K"),
        ("Unemployment Rate", "อัตราว่างงาน", "high", "UNRATE", "lvl", "%"),
        ("Average Hourly Earnings m/m", "ค่าจ้างรายชั่วโมงเฉลี่ย เทียบเดือนก่อน", "medium", "CES0500000003", "mm", "%")]},
    {"rid": 46, "kw": "Producer Price", "src": "BLS", "t": (8, 30), "lag": 1, "items": [
        ("PPI m/m", "ดัชนีราคาผู้ผลิต (PPI) เทียบเดือนก่อน", "medium", "PPIFIS", "mm", "%")]},
    {"rid": 9, "kw": "Retail", "src": "Census", "t": (8, 30), "lag": 1, "items": [
        ("Retail Sales m/m", "ยอดค้าปลีก เทียบเดือนก่อน", "high", "RSAFS", "mm", "%")]},
    {"rid": 54, "kw": "Personal Income", "src": "BEA", "t": (8, 30), "lag": 1, "items": [
        ("Core PCE Price Index m/m", "ดัชนีราคา PCE พื้นฐาน เทียบเดือนก่อน", "high", "PCEPILFE", "mm", "%"),
        ("PCE Price Index y/y", "ดัชนีราคา PCE เทียบปีก่อน", "medium", "PCEPI", "yy", "%"),
        ("Personal Spending m/m", "การใช้จ่ายส่วนบุคคล เทียบเดือนก่อน", "medium", "PCE", "mm", "%")]},
    {"rid": 53, "kw": "Gross Domestic Product", "src": "BEA", "t": (8, 30), "lag": "q", "items": [
        ("GDP q/q (annualised)", "GDP รายไตรมาส (ปรับเป็นอัตราต่อปี)", "high", "A191RL1Q225SBEA", "lvl", "%")]},
    {"rid": 27, "kw": "Housing", "src": "Census", "t": (8, 30), "lag": 1, "items": [
        ("Housing Starts", "บ้านเริ่มสร้าง (ล้านหลังต่อปี)", "medium", "HOUST", "lvl_m", "M")]},
    {"rid": 180, "kw": "Claims", "src": "DOL", "t": (8, 30), "lag": "w", "items": [
        ("Unemployment Claims", "คนขอรับสวัสดิการว่างงานรายใหม่", "medium", "ICSA", "lvl_w", "K")]},
    {"rid": 192, "kw": "Job Openings", "src": "BLS", "t": (10, 0), "lag": 2, "items": [
        ("JOLTS Job Openings", "ตำแหน่งงานว่าง (JOLTS)", "medium", "JTSJOL", "lvl_m", "M")]},
    {"rid": 13, "kw": "Industrial Production", "src": "Federal Reserve", "t": (9, 15), "lag": 1, "items": [
        ("Industrial Production m/m", "การผลิตภาคอุตสาหกรรม เทียบเดือนก่อน", "low", "INDPRO", "mm", "%")]},
]

# published meeting calendars (decision days), checked 2026-12-04 on each bank's own site
CB_DATES = {
    "ECB": {"country": "EU", "tz": "Europe/Berlin", "t": (14, 15),
            "event": "ECB Main Refinancing Rate", "th": "ผลประชุม ECB: ดอกเบี้ยนโยบาย",
            "dates": ["2026-12-17", "2027-02-04", "2027-03-18", "2027-04-29", "2027-06-10", "2027-07-22",
                      "2027-09-09", "2027-10-28", "2027-12-16"]},
    "BOE": {"country": "GB", "tz": "Europe/London", "t": (12, 0),
            "event": "BOE Official Bank Rate", "th": "ผลประชุมธนาคารกลางอังกฤษ (BoE): ดอกเบี้ยนโยบาย",
            "dates": ["2026-12-17", "2027-02-04", "2027-03-18", "2027-04-29", "2027-06-17", "2027-07-29",
                      "2027-09-16", "2027-11-04", "2027-12-16"]},
    "BOJ": {"country": "JP", "tz": "Asia/Tokyo", "t": (12, 0),
            "event": "BOJ Policy Rate (time varies)", "th": "ผลประชุมธนาคารกลางญี่ปุ่น (BoJ) · เวลาประกาศไม่แน่นอน",
            "dates": ["2026-12-18", "2027-01-22", "2027-03-18", "2027-04-28", "2027-06-11", "2027-07-22",
                      "2027-09-22", "2027-10-29", "2027-12-17"]},
    "BOT": {"country": "TH", "tz": "Asia/Bangkok", "t": (14, 0),
            "event": "BOT Policy Rate (MPC decision)", "th": "ผลประชุม กนง. (ธปท.): ดอกเบี้ยนโยบาย",
            "dates": ["2026-12-23", "2027-03-03", "2027-04-28", "2027-06-23", "2027-08-25", "2027-10-27",
                      "2027-12-22"]},
}


# 2026-12-25: FRED opens a new year's calendar late (on 24 Dec it still had no 2027 dates), so until it does, use the
# dates each agency has published itself. Read 2026-12-25 on bls.gov/schedule/2027, census.gov/economic-indicators and
# bea.gov/news/schedule/next-year. Add 2028 when they publish it.
PUBLISHED = {
    50: "2027-01-08 2027-02-05 2027-03-05 2027-04-02 2027-05-07 2027-06-04 2027-07-02 2027-08-06 2027-09-03 2027-10-08 2027-11-05 2027-12-03",
    10: "2027-01-13 2027-02-11 2027-03-10 2027-04-13 2027-05-12 2027-06-10 2027-07-14 2027-08-11 2027-09-14 2027-10-14 2027-11-10 2027-12-10",
    46: "2027-01-14 2027-02-12 2027-03-12 2027-04-14 2027-05-13 2027-06-11 2027-07-15 2027-08-10 2027-09-10 2027-10-15 2027-11-12 2027-12-15",
    192: "2027-01-05 2027-02-02 2027-03-09 2027-03-30 2027-05-04 2027-06-02 2027-06-29 2027-08-03 2027-08-31 2027-10-05 2027-11-02 2027-12-01",
    9: "2027-01-15 2027-02-17 2027-03-16 2027-04-16 2027-05-14 2027-06-16 2027-07-16 2027-08-16 2027-09-16 2027-10-15 2027-11-16 2027-12-15",
    27: "2027-01-20 2027-02-18 2027-03-17 2027-04-20 2027-05-18 2027-06-17 2027-07-20 2027-08-17 2027-09-21 2027-10-19 2027-11-17 2027-12-16",
    54: "2027-01-28 2027-02-25 2027-03-31 2027-04-29 2027-05-27 2027-06-25 2027-07-29 2027-08-25 2027-09-30 2027-10-28 2027-11-24 2027-12-22",
    53: "2027-01-28 2027-02-25 2027-04-29 2027-05-27 2027-07-29 2027-08-25 2027-10-28 2027-11-24",
}


def fred_cal(rid, kw):
    out = set()
    for y in (TODAY.year, TODAY.year + 1):
        h = _get("https://fred.stlouisfed.org/releases/calendar?rid=%d&y=%d" % (rid, y))
        if kw.lower() not in h.lower():
            raise ValueError("rid %d page does not mention %r" % (rid, kw))
        for s in re.findall(r"\w+day (\w+ \d{1,2}, \d{4})</span>", h):
            try:
                out.add(datetime.strptime(s, "%B %d, %Y").date())
            except ValueError:
                pass
    pub = {date.fromisoformat(x) for x in PUBLISHED.get(rid, "").split()}
    have = {d.year for d in out}
    return out | {d for d in pub if d.year not in have}


def fomc_days():
    page = _get("https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm")
    txt = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", page))
    days = set()
    for ym in re.finditer(r"(20\d\d) FOMC Meetings(.*?)(?=20\d\d FOMC Meetings|$)", txt):
        yr = int(ym.group(1))
        for mm in re.finditer(r"\b(January|February|March|April|May|June|July|August|September|October|November|December)"
                              r"(?:/(January|February|March|April|May|June|July|August|September|October|November|December))? "
                              r"(\d{1,2})-(\d{1,2})\b", ym.group(2)):
            mon = mm.group(2) or mm.group(1)
            try:
                days.add(date(yr, MONTHS.index(mon.lower()) + 1, int(mm.group(4))))
            except ValueError:
                pass
    out = []
    for d in sorted(days):                       # "January 26-27" style -> one decision day
        if out and (d - out[-1]).days < 5:
            out[-1] = d
        else:
            out.append(d)
    return set(out)


def refs_for(rel, days):
    """reference period per release day; when a monthly release appears twice for the same period (catch-up
    schedules), the earlier day gets the period before (GDP estimates and weekly claims are left as they are)"""
    ref = {d: ref_period(rel, d) for d in days}
    if rel["lag"] in ("q", "w"):
        return ref
    used = set()
    for d in sorted(days, reverse=True):
        r = ref[d]
        while r in used:
            r = month_back(r, 1)
        ref[d] = r
        used.add(r)
    return ref


def main():
    out, errs, now = [], [], datetime.now(timezone.utc)
    old = _old_events()

    def add(ev):
        if WIN_FROM <= date.fromisoformat(ev["time"][:10]) <= WIN_TO:
            out.append(ev)

    for rel in RELEASES:
        try:
            days = fred_cal(rel["rid"], rel["kw"])
        except Exception as e:  # noqa: BLE001
            errs.append("rid%d:%s" % (rel["rid"], type(e).__name__))
            # 2026-12-15: keep this release's dates from the last good file instead of dropping them (the island
            # countdown in SPACEZ Chart and the site calendar need them); figures stay as they were
            names = {it[0] for it in rel["items"]}
            for ev in old:
                if ev.get("country") == "US" and ev.get("event") in names:
                    try:
                        add(ev)
                    except Exception:  # noqa: BLE001
                        pass
            continue
        refs = refs_for(rel, days)
        for d in sorted(days):
            if not (WIN_FROM <= d <= WIN_TO):
                continue
            t = utc(d, rel["t"][0], rel["t"][1], "America/New_York")
            released = datetime.strptime(t, "%Y-%m-%d %H:%M:%S").replace(tzinfo=timezone.utc) <= now
            for name, th, imp, sid, how, unit in rel["items"]:
                act = prev = None
                try:
                    obs = refs[d]
                    a, p = value_at(sid, obs, how)
                    if released and a is not None:
                        act, prev = a, p
                    else:                          # not out yet (or FRED not updated): last period's figure as "previous"
                        po = obs - timedelta(days=7) if rel["lag"] == "w" else month_back(obs, 3 if rel["lag"] == "q" else 1)
                        prev, _ = value_at(sid, po, how)
                except Exception as e:  # noqa: BLE001
                    errs.append("%s:%s" % (sid, type(e).__name__))
                add({"event": name, "event_th": th, "country": "US", "impact": imp, "estimate": None,
                     "actual": act, "prev": prev, "time": t, "unit": unit, "src": rel["src"]})

    # FOMC decisions (statement 14:00 New York time); the fed funds target upper bound before / after
    try:
        fomc = fomc_days()
    except Exception as e:  # noqa: BLE001
        errs.append("fomc:%s" % type(e).__name__)
        fomc = set()
        try:
            with open("data/brain_ext.json", encoding="utf-8") as fh:
                fomc = {date.fromisoformat(x) for x in json.load(fh)["events"]["next"]["fomc"]}
        except Exception:  # noqa: BLE001
            pass
    try:
        ff = series("DFEDTARU")
    except Exception as e:  # noqa: BLE001
        errs.append("DFEDTARU:%s" % type(e).__name__)
        ff = []
    ffd = dict(ff)
    for d in sorted(fomc):
        if not (WIN_FROM <= d <= WIN_TO):
            continue
        t = utc(d, 14, 0, "America/New_York")
        before = [v for k, v in ff if k <= d]
        after = ffd.get(d + timedelta(days=1))
        released = datetime.strptime(t, "%Y-%m-%d %H:%M:%S").replace(tzinfo=timezone.utc) <= now
        add({"event": "Federal Funds Rate", "event_th": "ผลประชุมเฟด: ดอกเบี้ยนโยบาย (ขอบบน)", "country": "US",
             "impact": "high", "estimate": None, "actual": after if released else None,
             "prev": before[-1] if before else None, "time": t, "unit": "%", "src": "Federal Reserve"})

    for bank, cb in CB_DATES.items():
        for ds in cb["dates"]:
            d = date.fromisoformat(ds)
            add({"event": cb["event"], "event_th": cb["th"], "country": cb["country"], "impact": "high",
                 "estimate": None, "actual": None, "prev": None, "time": utc(d, cb["t"][0], cb["t"][1], cb["tz"]),
                 "unit": "%", "src": bank})

    if len(out) < 5:
        print("too few events (%d); keeping the existing file. errors: %s" % (len(out), errs), file=sys.stderr)
        return 0
    out.sort(key=lambda e: (e["time"], e["country"], e["event"]))
    doc = {"generated_at": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
           "source": "official schedules: FRED release calendars (BLS, BEA, Census, DOL, Federal Reserve), "
                     "Federal Reserve FOMC calendar, ECB / Bank of England / Bank of Japan / Bank of Thailand "
                     "meeting calendars; released figures from FRED (St. Louis Fed). No consensus forecasts.",
           "errors": errs, "economicCalendar": out}
    with open("data/econ.json", "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, separators=(",", ":"))
    print("events:", len(out), "errors:", errs)
    return 0


if __name__ == "__main__":
    sys.exit(main())
