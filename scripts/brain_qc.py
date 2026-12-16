#!/usr/bin/env python3
"""Honest quality check of the price model in brain_px.py (2026-12-16, for SPACEZ Chart 4.4.7).

The owner had three outside reviews of the Market Brain-in-the-chart; all three said the same first:
"prove that a 70 % really happens about 70 % of the time". This module answers that with the walk-forward
points brain_px.backtest() already makes (the model re-run every week since 2008 on the prices known then),
and adds nothing to the Brain page itself -- only a block "qc" that the chart reads.

Rules used everywhere here:
  * out-of-sample: anything that is fitted (a calibration, a band width, a quantile) for the forecasts of a
    year Y is fitted only on forecasts whose result was already known before 1 January of Y ("purged":
    a 12-month call made in June Y-1 is NOT used for Y). Before 150 such points exist nothing is fitted.
  * the numbers the chart uses live are fitted on every point (all of them are walk-forward forecasts).
  * a fitted correction is switched on only where it beat the uncorrected number out of sample.

Blocks (per asset):
  h[days].dir    chance-up calibration: Brier score of the raw Phi(e/s), of the past up-rate ("base rate"),
                 of a 2-parameter logistic (Platt) correction; reliability table; balanced accuracy.
  h[days].band   price ranges: normal x walk-forward factor (what the chart did) vs symmetric quantiles of
                 the real errors (fat tails) vs asymmetric quantiles (fat tails + skew); pinball loss and
                 coverage of each, and the quantiles of the chosen one.
  touch          "chance to touch a price within 1W / 1M / 3M": the drifted-random-walk formula the chart uses
                 vs what daily highs / lows really did, at 0.6 / 1.25 / 2 sigma above and below; Platt fix.
  race           "target before stop": the scale-function formula (theta = 2 mu / sigma^2 of the 3-month
                 forecast) vs which barrier the price really reached first (same day = stop first); Platt fix.
  regime         bull / bear / range / stress (rules known on the day: 50/200-day averages, 3-month move,
                 60-day efficiency ratio, volatility percentile), coverage and direction by regime, and a
                 tested-but-not-adopted variant (no mean reversion in trends, no momentum in ranges).
"""
import math

LV = (0.025, 0.16, 0.5, 0.84, 0.975)
ZN = (-1.959964, -0.994458, 0.0, 0.994458, 1.959964)
MIN_FIT = 150
ER_T = 0.18          # 60-day efficiency ratio above this = trending
TOUCH_K = (-2.0, -1.25, -0.6, 0.6, 1.25, 2.0)
TOUCH_H = (7, 30, 91)
RACE_K = ((0.5, 0.5), (1.0, 0.5), (0.5, 1.0), (1.0, 1.0), (1.5, 0.75), (0.75, 1.5), (2.0, 1.0), (1.0, 2.0))


def _r(v, n=3):
    return None if v is None else round(v, n)


def _phi(x):
    return 0.5 * (1 + math.erf(x / math.sqrt(2)))


def logit(p):
    p = min(1 - 1e-4, max(1e-4, p))
    return math.log(p / (1 - p))


def sigm(x):
    if x < -40:
        return 0.0
    if x > 40:
        return 1.0
    return 1 / (1 + math.exp(-x))


def platt_fit(pairs, l2=4.0, wt=1.0):
    """logit(q) = a + b * logit(p): logistic regression by Newton, with a small pull toward (0, 1) = no change.
    wt < 1 for overlapping forecasts (a weekly 3-month call shares 12 of its 13 weeks with the next one), so
    the pull counts against the number of independent results, not the number of rows."""
    a, b = 0.0, 1.0
    if len(pairs) < 20:
        return a, b
    X = [(logit(p), y) for p, y in pairs]
    for _ in range(40):
        ga = gb = haa = hab = hbb = 0.0
        for x, y in X:
            q = sigm(a + b * x)
            r, w = (q - y) * wt, q * (1 - q) * wt
            ga += r
            gb += r * x
            haa += w
            hab += w * x
            hbb += w * x * x
        ga += l2 * a
        gb += l2 * (b - 1)
        haa += l2
        hbb += l2
        det = haa * hbb - hab * hab
        if det <= 1e-12:
            break
        da = (hbb * ga - hab * gb) / det
        db = (-hab * ga + haa * gb) / det
        a -= da
        b -= db
        if abs(da) + abs(db) < 1e-8:
            break
    return a, max(0.05, min(3.0, b))


def platt(p, ab):
    return sigm(ab[0] + ab[1] * logit(p))


def brier(pairs):
    return sum((p - y) ** 2 for p, y in pairs) / len(pairs) if pairs else None


def reliab(pairs, edges):
    out = []
    for lo, hi in zip(edges, edges[1:]):
        b = [(p, y) for p, y in pairs if lo <= p < hi or (hi == 1 and p == 1)]
        if len(b) >= 8:
            out.append([_r(sum(p for p, _ in b) / len(b) * 100, 1), _r(sum(y for _, y in b) / len(b) * 100, 1), len(b)])
    return out


def quant(xs, q):
    """linear-interpolated quantile of a sorted list"""
    if not xs:
        return None
    k = (len(xs) - 1) * q
    i = int(math.floor(k))
    j = min(len(xs) - 1, i + 1)
    return xs[i] + (xs[j] - xs[i]) * (k - i)


def pinball(a, qs):
    """mean pinball loss of the 5 quantiles qs (log-return units) for outcome a"""
    s = 0.0
    for tau, q in zip(LV, qs):
        d = a - q
        s += max(tau * d, (tau - 1) * d)
    return s / len(LV)


def touch_p(b, e, s):
    """chance a drifted random walk (log move e, spread s over the horizon) touches log level b"""
    if not (s > 0):
        return None
    if abs(b) < 1e-12:
        return 1.0
    ex = lambda x: math.exp(max(-50.0, min(50.0, x)))
    if b > 0:
        p = _phi((-b + e) / s) + ex(2 * e * b / (s * s)) * _phi((-b - e) / s)
    else:
        p = _phi((b - e) / s) + ex(2 * e * b / (s * s)) * _phi((b + e) / s)
    return min(1.0, max(0.0, p))


def race_p(U, L, e, s):
    """chance of reaching log level U > 0 before L < 0 (scale function of a drifted random walk)"""
    if not (U > 0 and L < 0 and s > 0):
        return None
    th = 2 * e / (s * s)
    if abs(th) < 1e-6:
        return -L / (U - L)
    S = lambda x: math.exp(max(-50.0, min(50.0, -th * x)))
    return min(1.0, max(0.0, (1 - S(L)) / (S(U) - S(L))))


class Yearly:
    """fit once per calendar year on points whose result was known before that year"""

    def __init__(self, pts, fit, key_known=lambda r: r[0], key_made=lambda r: r[1]):
        self.pts = sorted(pts, key=key_known)
        self.fit = fit
        self.kk = key_known
        self.km = key_made
        self.cache = {}

    def at(self, made):
        y = made[:4]
        if y not in self.cache:
            cut = y + "-01-01"
            tr = [r for r in self.pts if self.kk(r) < cut]
            self.cache[y] = self.fit(tr) if len(tr) >= MIN_FIT else None
        return self.cache[y]


def regime_at(S, t):
    """bull / bear / range / stress with what is known on day t"""
    ppy = S.ppy
    if t < 260:
        return None
    ma50, ma200 = S.ma[50][t], S.ma[200][t]
    m3 = S.lp[t] - S.lp[t - int(ppy / 4)]
    n = 60
    move = abs(S.lp[t] - S.lp[t - n])
    path = sum(abs(S.ret[i]) for i in range(t - n + 1, t + 1)) or 1e-9
    er = move / path
    vp = S.volpct[t]
    if vp is not None and vp >= 0.9:
        return "stress", er, vp
    if er >= ER_T and ma50 and ma200:
        if ma50 > ma200 and m3 > 0:
            return "bull", er, vp
        if ma50 < ma200 and m3 < 0:
            return "bear", er, vp
    return "range", er, vp


def prep(S):
    """20-day volatility and its percentile in the past year, per day (every day, cheap running sums)"""
    n = len(S.p)
    v20 = [None] * n
    s1 = s2 = 0.0
    for i in range(n):
        x = S.ret[i]
        s1 += x
        s2 += x * x
        if i >= 20:
            y = S.ret[i - 20]
            s1 -= y
            s2 -= y * y
        if i >= 20:
            m = s1 / 20
            v20[i] = math.sqrt(max(0.0, s2 / 20 - m * m))
    vp = [None] * n
    for i in range(272, n):
        cur = v20[i]
        if cur is None:
            continue
        past = v20[i - 252:i:3]
        past = [v for v in past if v is not None]
        if past:
            vp[i] = sum(1 for v in past if v < cur) / len(past)
    S.v20 = v20
    S.volpct = vp


def quality(S, asset, pts, step_days=7):
    """pts: {days: [(t, j, a, e, s, cmom, cmr), ...]} from brain_px.backtest()"""
    prep(S)
    T = S.t
    out = {"v": 1, "h": {}}
    oos_from = None
    reg_t = {}
    for days, P in pts.items():
        for r in P:
            if r[0] not in reg_t:
                reg_t[r[0]] = regime_at(S, r[0])
    # ---- per horizon: direction + ranges
    band_live = {}
    for days, P in sorted(pts.items()):
        if len(P) < MIN_FIT + 50:
            continue
        rows = [(T[j], T[t], a, e, s, t) for (t, j, a, e, s, cm, cr) in P]
        # direction
        dpairs = [(T[j], T[t], _phi(e / s) if s > 0 else 0.5, 1 if a > 0 else 0) for (t, j, a, e, s, cm, cr) in P]
        wt = min(1.0, step_days / float(days))
        fitd = Yearly(dpairs, lambda tr: platt_fit([(p, y) for _, _, p, y in tr], 4.0, wt))
        base = Yearly(dpairs, lambda tr: sum(y for *_, y in tr) / len(tr))
        raw, cal, bas, ev = [], [], [], []
        for kn, mk, p, y in dpairs:
            ab, br = fitd.at(mk), base.at(mk)
            if ab is None or br is None:
                continue
            raw.append((p, y))
            cal.append((platt(p, ab), y))
            bas.append((br, y))
            ev.append(mk)
        if len(raw) < 100:
            continue
        if oos_from is None or ev[0] < oos_from:
            oos_from = ev[0]
        b_raw, b_cal, b_base = brier(raw), brier(cal), brier(bas)
        ab_all = platt_fit([(p, y) for _, _, p, y in dpairs], 4.0, wt)
        up = [(p, y) for p, y in raw if y == 1]
        dn = [(p, y) for p, y in raw if y == 0]
        ba = None
        if up and dn:
            ba = (sum(1 for p, _ in up if p >= 0.5) / len(up) + sum(1 for p, _ in dn if p < 0.5) / len(dn)) / 2 * 100
        edges = (0, 0.35, 0.45, 0.5, 0.55, 0.6, 0.65, 0.75, 1.0)
        use_cal = b_cal < b_raw * 0.995
        neff = max(1, int(round(len(raw) * step_days / max(step_days, days))))
        dirb = {"n": len(raw), "neff": neff, "from": ev[0], "b_raw": _r(b_raw, 4), "b_cal": _r(b_cal, 4), "b_base": _r(b_base, 4),
                "bss_raw": _r((1 - b_raw / b_base) * 100, 1) if b_base else None,
                "bss_cal": _r((1 - b_cal / b_base) * 100, 1) if b_base else None,
                "ba": _r(ba, 1), "ab": [_r(ab_all[0], 4), _r(ab_all[1], 4)], "use": use_cal,
                "rel": reliab(raw, edges), "relc": reliab(cal, edges),
                "up": _r(sum(y for _, y in raw) / len(raw) * 100, 1)}
        # ranges: three ways, fitted on known results only
        zrows = [(T[j], T[t], (a - e) / s if s > 0 else 0.0) for (t, j, a, e, s, cm, cr) in P]
        def fit_norm(tr):
            az = sorted(abs(z) for _, _, z in tr)
            c = quant(az, 0.6827)
            return [z * c for z in ZN]
        def fit_emps(tr):
            az = sorted(abs(z) for _, _, z in tr)
            c1, c2 = quant(az, 0.68), quant(az, 0.95)
            return [-c2, -c1, 0.0, c1, c2]
        def fit_emp(tr):
            zs = sorted(z for _, _, z in tr)
            return [quant(zs, q) for q in LV]
        meth = {"norm": fit_norm, "emps": fit_emps, "emp": fit_emp}
        fits = {k: Yearly(zrows, f) for k, f in meth.items()}
        score = {k: [0.0, 0, 0, 0, 0, 0] for k in meth}   # pinball, n, in68, in95, above95, below95
        breg = {}
        for (t, j, a, e, s, cm, cr) in P:
            mk = T[t]
            zqs = {k: fits[k].at(mk) for k in meth}
            if any(v is None for v in zqs.values()):
                continue
            rg = reg_t.get(t)
            for k, zq in zqs.items():
                qs = [e + z * s for z in zq]
                sc = score[k]
                sc[0] += pinball(a, qs)
                sc[1] += 1
                sc[2] += 1 if qs[1] <= a <= qs[3] else 0
                sc[3] += 1 if qs[0] <= a <= qs[4] else 0
                sc[4] += 1 if a > qs[4] else 0
                sc[5] += 1 if a < qs[0] else 0
                if rg:
                    g = breg.setdefault(k, {}).setdefault(rg[0], [0, 0, 0])
                    g[0] += 1
                    g[1] += 1 if qs[1] <= a <= qs[3] else 0
                    g[2] += 1 if qs[0] <= a <= qs[4] else 0
        if not score["norm"][1]:
            continue
        pin = {k: v[0] / v[1] for k, v in score.items()}
        best = min(pin, key=lambda k: pin[k])
        # keep the old way unless another is better by at least 0.5 %
        if pin[best] > pin["norm"] * 0.995:
            best = "norm"
        cov = {k: [_r(v[2] / v[1] * 100, 1), _r(v[3] / v[1] * 100, 1), _r(v[4] / v[1] * 100, 1), _r(v[5] / v[1] * 100, 1)] for k, v in score.items()}
        zq_live = meth[best]([(None, None, z) for _, _, z in zrows])
        band_live[days] = zq_live
        bandb = {"m": best, "zq": [_r(z, 3) for z in zq_live], "n": score["norm"][1],
                 "pin": {k: _r(v * 1e4, 1) for k, v in pin.items()}, "cov": cov,
                 "zall": {k: [_r(z, 3) for z in meth[k]([(None, None, z) for _, _, z in zrows])] for k in meth}}
        # by regime (direction + 68 % coverage of the chosen way)
        reg = {}
        for (t, j, a, e, s, cm, cr), (kn, mk, p, y) in zip(P, dpairs):
            rg = reg_t.get(t)
            ab = fitd.at(mk)
            if not rg or ab is None:
                continue
            g = reg.setdefault(rg[0], {"n": 0, "dir": 0, "up": 0, "bz": 0.0, "b": 0.0})
            g["n"] += 1
            g["dir"] += 1 if (e > 0) == (a > 0) else 0
            g["up"] += y
            g["bz"] += (a - e) / s if s > 0 else 0.0
            pc = platt(p, ab) if use_cal else p
            g["b"] += (pc - y) ** 2
        regb = {}
        for k, g in reg.items():
            if g["n"] < 15:
                continue
            c = breg.get(best, {}).get(k)
            regb[k] = {"n": g["n"], "dir": _r(g["dir"] / g["n"] * 100, 1), "up": _r(g["up"] / g["n"] * 100, 1),
                       "bias": _r(g["bz"] / g["n"], 2), "brier": _r(g["b"] / g["n"], 4),
                       "c68": _r(c[1] / c[0] * 100, 1) if c and c[0] else None, "c95": _r(c[2] / c[0] * 100, 1) if c and c[0] else None}
        # tested variant: drop mean reversion in trends, momentum in ranges (reported, not used)
        m0 = m1 = 0.0
        nv = 0
        for (t, j, a, e, s, cm, cr) in P:
            rg = reg_t.get(t)
            if not rg:
                continue
            e2 = e
            if rg[0] in ("bull", "bear"):
                e2 = e - cr
            elif rg[0] == "range":
                e2 = e - cm
            m0 += abs(math.exp(e) - math.exp(a))
            m1 += abs(math.exp(e2) - math.exp(a))
            nv += 1
        out["h"][str(days)] = {"dir": dirb, "band": bandb, "reg": regb,
                               "sw": [_r(m0 / nv * 100, 3), _r(m1 / nv * 100, 3)] if nv else None}
    # ---- touch + race (need the daily path after each forecast)
    H, Lo = S.hi, S.lo
    p3 = {r[0]: r for r in pts.get(91, [])}
    tpairs, tby = [], {}
    rpairs = []
    for days in TOUCH_H:
        P = pts.get(days) or []
        calf = Yearly([(T[j], T[t], abs((a - e) / s) if s > 0 else 0.0) for (t, j, a, e, s, cm, cr) in P],
                      lambda tr: quant(sorted(z for *_, z in tr), 0.6827))
        for (t, j, a, e, s, cm, cr) in P:
            c = calf.at(T[t])
            if c is None or j <= t:
                continue
            sv = s * c
            hmax = max(H[t + 1:j + 1])
            lmin = min(Lo[t + 1:j + 1])
            for k in TOUCH_K:
                b = k * sv
                pr = touch_p(b, e, sv)
                if pr is None:
                    continue
                y = 1 if (math.log(hmax / S.p[t]) >= b if b > 0 else math.log(lmin / S.p[t]) <= b) else 0
                kn = T[j]
                tpairs.append((kn, T[t], pr, y))
                tby.setdefault(str(days), []).append((pr, y))
    c91 = Yearly([(T[j], T[t], abs((a - e) / s) if s > 0 else 0.0) for (t, j, a, e, s, cm, cr) in pts.get(91, [])],
                 lambda tr: quant(sorted(z for *_, z in tr), 0.6827))
    n = len(T)
    for t, r in p3.items():
        _, j, a, e, s, cm, cr = r
        c = c91.at(T[t])
        if c is None:
            continue
        sv = s * c
        P0 = S.p[t]
        for ku, kd in RACE_K:
            U, L = ku * sv, -kd * sv
            pr = race_p(U, L, e, sv)
            if pr is None:
                continue
            up, dn = P0 * math.exp(U), P0 * math.exp(L)
            y = None
            end = min(n - 1, t + int(S.ppy * 1.0))
            for i in range(t + 1, end + 1):
                hitd = Lo[i] <= dn
                hitu = H[i] >= up
                if hitd:
                    y = 0
                    break
                if hitu:
                    y = 1
                    break
            if y is None:
                continue
            rpairs.append((T[i], T[t], pr, y))
    for name, prs, edges in (("touch", tpairs, (0, 0.1, 0.2, 0.35, 0.5, 0.65, 0.8, 0.9, 1.0)),
                             ("race", rpairs, (0, 0.2, 0.35, 0.45, 0.55, 0.65, 0.8, 1.0))):
        if len(prs) < MIN_FIT + 50:
            continue
        fit = Yearly(prs, lambda tr: platt_fit([(p, y) for _, _, p, y in tr], 8.0))
        raw, cal = [], []
        for kn, mk, p, y in prs:
            ab = fit.at(mk)
            if ab is None:
                continue
            raw.append((p, y))
            cal.append((platt(p, ab), y))
        if len(raw) < 100:
            continue
        ab_all = platt_fit([(p, y) for _, _, p, y in prs], 8.0)
        b_raw, b_cal = brier(raw), brier(cal)
        blk = {"n": len(raw), "ab": [_r(ab_all[0], 4), _r(ab_all[1], 4)], "use": b_cal < b_raw * 0.995,
               "b_raw": _r(b_raw, 4), "b_cal": _r(b_cal, 4), "rel": reliab(raw, edges), "relc": reliab(cal, edges),
               "pm": _r(sum(p for p, _ in raw) / len(raw) * 100, 1), "fm": _r(sum(y for _, y in raw) / len(raw) * 100, 1)}
        if name == "touch":
            blk["by"] = {k: [_r(sum(p for p, _ in v) / len(v) * 100, 1), _r(sum(y for _, y in v) / len(v) * 100, 1), len(v)] for k, v in tby.items() if v}
        out[name] = blk
    # ---- regime today
    t = len(T) - 1
    rg = regime_at(S, t)
    if rg:
        share = {}
        tot = 0
        for tt, v in reg_t.items():
            if v:
                share[v[0]] = share.get(v[0], 0) + 1
                tot += 1
        out["regime"] = {"now": rg[0], "er": _r(rg[1], 3), "volp": _r(rg[2] * 100 if rg[2] is not None else None, 0),
                         "ma50": _r(S.ma[50][t], 2), "ma200": _r(S.ma[200][t], 2),
                         "m3": _r((math.exp(S.lp[t] - S.lp[t - int(S.ppy / 4)]) - 1) * 100, 1),
                         "share": {k: _r(v / tot * 100, 0) for k, v in share.items()} if tot else {}, "er_t": ER_T}
    out["from"] = oos_from
    return out


def live_pup(q, h_qc):
    """chance up after the chosen correction (for the ledger)"""
    e, s = q["exp"], q["sig"] * (q.get("cal") or 1)
    p = _phi(e / s) if s > 0 else 0.5
    d = (h_qc or {}).get("dir") or {}
    if d.get("use") and d.get("ab"):
        p = platt(p, d["ab"])
    return p


def ledger_row(A):
    """one compact line per asset per day: date, price, then per horizon [e, q2.5, q16, q50, q84, q97.5] in
    basis points of log move + chance up in tenths of a percent (what the chart showed that day)."""
    qc = A.get("qc") or {}
    p0 = A["last"][1]
    hs = []
    for q in A["fc"]:
        hq = (qc.get("h") or {}).get(str(q["d"])) or {}
        zq = (hq.get("band") or {}).get("zq") or [z * (q.get("cal") or 1) for z in ZN]
        e = q["exp"] + (A.get("macro_live") or {}).get(str(q["d"]), 0.0)
        s = q["sig"]
        bp = [int(round(e * 1e4))] + [int(round((e + z * s) * 1e4)) for z in zq]
        hs.append(bp + [int(round(live_pup(dict(q, exp=e), hq) * 1000))])
    return [A["last"][0], p0, hs]


def ledger_merge(prev, assets, keep_daily=60, keep_days=400):
    """carry the ledger forward from the last file; one line per asset per price date; older than 60 days
    thinned to one per ISO week; nothing older than ~13 months (a 12-month call has matured by then). Lines are never rewritten."""
    from datetime import date
    led = {}
    if isinstance(prev, dict):
        for a, rows in prev.items():
            if isinstance(rows, list):
                led[a] = [r for r in rows if isinstance(r, list) and len(r) == 3]
    for a, A in assets.items():
        if not isinstance(A, dict) or not A.get("fc") or not A.get("last"):
            continue
        rows = led.setdefault(a, [])
        row = ledger_row(A)
        if not rows or rows[-1][0] < row[0]:
            rows.append(row)
        last = date.fromisoformat(rows[-1][0])
        kept, seen = [], set()
        for r in reversed(rows):
            d0 = date.fromisoformat(r[0])
            age = (last - d0).days
            if age > keep_days:
                continue
            if age > keep_daily:
                wk = d0.isocalendar()[:2]
                if wk in seen:
                    continue
                seen.add(wk)
            kept.append(r)
        led[a] = list(reversed(kept))
    return led


# ---------------------------------------------------------------------------------------------------------
# Gold macro piece: walk-forward test of the chart's rule (port of the chart's mbMacro = the Brain's
# o_px.js pxMacro + g_fc.js forecast). At each weekly forecast date only data known that day is used:
# daily market rates as of that day, unemployment one month late, core PCE two months late, and the
# betas re-estimated from monthly data of complete months before that day.
#   none  = price model only           old  = betas on the broad dollar (DTWEXBGS), as the chart had
#   dxy   = dollar beta on the dollar index the rule forecasts (DX-Y.NYB), from 2007
#   roll  = same, last 5 years only (betas move: central-bank buying since 2022)
# The chart switches the piece on only if one version beats "none" out of sample.
# ---------------------------------------------------------------------------------------------------------
import bisect
from datetime import date, timedelta


class _DS:
    def __init__(self, rows):
        rows = [r for r in rows if r[1] is not None]
        self.d = [r[0] for r in rows]
        self.v = [r[1] for r in rows]

    def at(self, d):
        i = bisect.bisect_right(self.d, d) - 1
        return self.v[i] if i >= 0 else None


def _weekly(rows):
    out, last = [], None
    for d0, v in rows:
        y, w, _ = date.fromisoformat(d0).isocalendar()
        if (y, w) == last:
            out[-1] = (d0, v)
        else:
            out.append((d0, v))
            last = (y, w)
    return out


def _mon(rows, how="last"):
    acc = {}
    for d0, v in rows:
        k = d0[:7]
        if how == "last":
            acc[k] = v
        else:
            s = acc.setdefault(k, [0.0, 0])
            s[0] += v
            s[1] += 1
    if how == "mean":
        acc = {k: s[0] / s[1] for k, s in acc.items()}
    return acc


def _ols3(y, X):
    k = 3
    XtX = [[sum(r[i] * r[j] for r in X) for j in range(k)] for i in range(k)]
    Xty = [sum(r[i] * yy for r, yy in zip(X, y)) for i in range(k)]
    M = [row[:] + [Xty[i]] for i, row in enumerate(XtX)]
    for c in range(k):
        piv = max(range(c, k), key=lambda r_: abs(M[r_][c]))
        M[c], M[piv] = M[piv], M[c]
        pv = M[c][c] or 1e-12
        M[c] = [v / pv for v in M[c]]
        for r_ in range(k):
            if r_ != c:
                f = M[r_][c]
                M[r_] = [a - f * b for a, b in zip(M[r_], M[c])]
    beta = [M[i][k] for i in range(k)]
    yhat = [sum(b * x for b, x in zip(beta, r)) for r in X]
    my = sum(y) / len(y)
    ss = sum((a - b) ** 2 for a, b in zip(y, yhat))
    st = sum((a - my) ** 2 for a in y)
    return beta, (1 - ss / st if st else 0.0)


def _std(a):
    if len(a) < 3:
        return None
    m = sum(a) / len(a)
    return math.sqrt(sum((x - m) ** 2 for x in a) / (len(a) - 1))


def _clamp(x, a, b):
    return max(a, min(b, x))


class Macro:
    def __init__(self, S, fred, dxy_rows):
        g = {k: fred(v) for k, v in (("ff", "DFF"), ("bill", "DGS3MO"), ("y2", "DGS2"), ("y10", "DGS10"), ("be5", "T5YIE"),
                                      ("real", "DFII10"), ("un", "UNRATE"), ("pce", "PCEPILFE"), ("dol", "DTWEXBGS"))}
        self.ds = {k: _DS(v) for k, v in g.items()}
        self.w10 = _weekly(g["y10"])
        self.w2 = _weekly(g["y2"])
        self.w10d = [r[0] for r in self.w10]
        self.w2d = [r[0] for r in self.w2]
        self.dxy = _DS(dxy_rows)
        self.pce = _mon(g["pce"])
        self.gm = _mon(list(zip(S.t, S.p)))
        self.realm = _mon(g["real"], "mean")
        self.dolm = _mon(g["dol"], "mean")
        self.dxym = _mon(dxy_rows, "mean")
        self.bcache = {}

    def beta(self, mk, kind):
        """betas from complete months before month mk (YYYY-MM): kind old / dxy / roll"""
        key = (mk, kind)
        if key in self.bcache:
            return self.bcache[key]
        dol = self.dolm if kind == "old" else self.dxym
        ks = sorted(k for k in self.gm if k in self.realm and k in dol and k < mk)
        y, X = [], []
        for a, b in zip(ks, ks[1:]):
            if b[:4] < "2007":
                continue
            if kind == "roll":
                yy, mm = int(mk[:4]), int(mk[5:7])
                lim = "%04d-%02d" % (yy - 5, mm)
                if b < lim:
                    continue
            y.append(math.log(self.gm[b] / self.gm[a]))
            X.append([1.0, self.realm[b] - self.realm[a], math.log(dol[b] / dol[a])])
        res = None
        if len(y) >= 36:
            bt, r2 = _ols3(y, X)
            res = (bt[1], bt[2], r2, len(y))
        self.bcache[key] = res
        return res

    def _wk(self, W, Wd, d, back):
        i = bisect.bisect_right(Wd, d) - 1
        if i - back < 0:
            return None
        return W[i][1] - W[i - back][1]

    def _wsd(self, W, Wd, d, n):
        i = bisect.bisect_right(Wd, d) - 1
        if i - n < 1:
            return None
        seg = [W[k][1] - W[k - 1][1] for k in range(i - n + 1, i + 1)]
        return _std(seg)

    def state(self, d):
        """the chart's mbMacro() as of day d: Fed path, 10y and 2y yields, dollar index paths"""
        D = self.ds
        ff, bill, y2, y10, be5 = D["ff"].at(d), D["bill"].at(d), D["y2"].at(d), D["y10"].at(d), D["be5"].at(d)
        if None in (ff, y2, y10):
            return None
        dd = date.fromisoformat(d)
        un = D["un"].at((dd - timedelta(days=35)).isoformat()[:7] + "-31")
        pm = (dd - timedelta(days=62)).isoformat()[:7]
        cv = None
        if pm in self.pce:
            y_, m_ = int(pm[:4]), int(pm[5:7])
            pk = "%04d-%02d" % (y_ - 1, m_)
            if pk in self.pce:
                cv = (self.pce[pm] / self.pce[pk] - 1) * 100
        taylor = 1.0 + cv + 0.5 * (cv - 2) + 0.5 * (-2 * (un - 4.2)) if (cv is not None and un is not None) else None
        slope = (y2 - 0.15 - ff) / 12
        r3 = 0.7 * _clamp(2 * bill - ff, ff - 0.75, ff + 0.75) + 0.3 * (ff + 3 * slope) if bill is not None else ff + 3 * slope
        r12 = ff + 12 * slope * 0.85

        def yf(now, fair, mom, sd, m):
            w = m * 4.33
            return now + (fair - now) * (1 - 0.97 ** w) + mom * 0.25 * min(1, m / 6)
        fair10 = 0.5 * ((be5 if be5 is not None else 2.3) + 1.0 + 0.6) + 0.5 * (r12 + 0.55)
        fair2 = 0.6 * r12 + 0.4 * (_clamp(taylor, 0, 8) if taylor is not None else y2)
        m10 = self._wk(self.w10, self.w10d, d, 13) or 0.0
        m2 = self._wk(self.w2, self.w2d, d, 13) or 0.0
        y10p = [(0, y10)] + [(m, yf(y10, fair10, m10, 0, m)) for m in (3, 6, 12)]
        y2f6 = yf(y2, fair2, m2, 0, 6)
        dx = self.dxy.at(d)
        dxp = None
        if dx:
            d3 = self.dxy.at((dd - timedelta(days=91)).isoformat())
            m3 = (dx / d3 - 1) * 100 if d3 else 0.0
            dxp = [(0, dx)] + [(m, dx * (1 + (m3 * 0.35 * min(1, m / 6) + (y2f6 - y2) * 1.5 * m / 6) / 100)) for m in (3, 6, 12)]
        return {"y10": y10p, "dxy": dxp, "r12": r12, "fair10": fair10}

    @staticmethod
    def path(p, months):
        for (a0, a1), (b0, b1) in zip(p, p[1:]):
            if months <= b0:
                w = (months - a0) / (b0 - a0)
                return a1 + (b1 - a1) * w
        return p[-1][1]

    def effect(self, st, days, br, bd):
        if not st:
            return 0.0
        mo = days / 30.44
        dre = (self.path(st["y10"], mo) - st["y10"][0][1]) * 0.7
        dx = (self.path(st["dxy"], mo) / st["dxy"][0][1] - 1) if st["dxy"] else 0.0
        return 0.5 * (br * dre + bd * dx)


def macro_test(S, fred, dxy_rows, pts):
    M = Macro(S, fred, dxy_rows)
    T = S.t
    kinds = ("old", "dxy", "roll")
    acc = {}
    stc = {}
    for days, P in pts.items():
        if days < 30:
            continue
        for (t, j, a, e, s, cm, cr) in P:
            d = T[t]
            if d < "2010-01-01":
                continue
            mk = d[:7]
            bs = {k: M.beta(mk, k) for k in kinds}
            if any(v is None for v in bs.values()):
                continue
            if d not in stc:
                stc[d] = M.state(d)
            st = stc[d]
            if not st or not st["dxy"]:
                continue
            ev = {"none": e}
            for k in kinds:
                ev[k] = e + M.effect(st, days, bs[k][0], bs[k][1])
            g = acc.setdefault(days, {k: [0.0, 0, 0.0, 0] for k in ev})
            for k, ee in ev.items():
                x = g[k]
                x[0] += abs(math.exp(ee) - math.exp(a)) * 100
                x[1] += 1 if (ee > 0) == (a > 0) else 0
                p = _phi(ee / s) if s > 0 else 0.5
                x[2] += (p - (1 if a > 0 else 0)) ** 2
                x[3] += 1
    res = {}
    for days, g in sorted(acc.items()):
        n = g["none"][3]
        if n < 50:
            continue
        res[str(days)] = {k: [_r(v[0] / n, 3), _r(v[1] / n * 100, 1), _r(v[2] / n, 4)] for k, v in g.items()}
        res[str(days)]["n"] = n
    # verdict
    use, best = None, None
    hs = [h for h in ("30", "91", "182", "365") if h in res]
    if len(hs) == 4:
        sc = {}
        for k in kinds:
            ratios = [res[h][k][0] / res[h]["none"][0] for h in hs]
            br = [res[h][k][2] / res[h]["none"][2] for h in hs]
            sc[k] = (sum(ratios) / 4, sum(1 for r in ratios if r < 1), sum(br) / 4)
        best = min(sc, key=lambda k: sc[k][0])
        if best != "old" and sc[best][1] >= 3 and sc[best][0] <= 0.997 and sc[best][2] <= 1.005:
            use = best
        score = {k: [_r((1 - v[0]) * 100, 2), v[1], _r((1 - v[2]) * 100, 2)] for k, v in sc.items()}
    else:
        score = {}
    # live betas (complete months up to now) and today's effect for the ledger
    now_mk = date.fromisoformat(T[-1]).isoformat()[:7]
    nxt = "%04d-%02d" % (int(now_mk[:4]) + (1 if now_mk[5:7] == "12" else 0), 1 if now_mk[5:7] == "12" else int(now_mk[5:7]) + 1)
    betas = {}
    for k in kinds:
        b = M.beta(nxt, k)
        if b:
            betas[k] = {"real": _r(b[0], 4), "dollar": _r(b[1], 3), "r2": _r(b[2], 3), "n": b[3]}
    live = {}
    if use and use in betas:
        st = M.state(T[-1])
        for d0 in (7, 30, 91, 182, 365):
            live[str(d0)] = _r(M.effect(st, d0, betas[use]["real"], betas[use]["dollar"]), 5)
    return {"v": 1, "res": res, "score": score, "best": best, "use": use, "betas": betas, "live": live, "from": "2010"}
