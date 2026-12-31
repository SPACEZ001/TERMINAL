#!/usr/bin/env python3
"""
SPACEZ TERMINAL — market data snapshot builder.

Runs in GitHub Actions on a schedule, writes data/market.json, which the
terminal page loads on boot. Free data only:
  · yfinance (Yahoo Finance)      → prices + fundamentals, US and SET (.BK)
  · open.er-api.com / frankfurter → FX reference rates

Every symbol is fetched independently: one failure never sinks the file,
and values from the previous snapshot are carried over when a fetch fails.
"""

import json
import os
import sys
import time
from datetime import datetime, timezone

import yfinance as yf
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "market.json")

CHART_DAYS = 252        # the year every published statistic is measured over
HIST_DAYS = 504         # what actually ships, so a 200-day average can be
                        # drawn across the whole of that visible year

US = ["JPM", "BAC", "WFC", "C", "GS", "XOM", "CVX", "MMM", "BRK-B", "GM",
      "F", "CVS", "MET", "NVDA", "TSLA", "AMZN", "META", "PLTR", "AMD",
      "NFLX", "SHOP", "MSFT", "GOOGL", "AVGO", "TSM", "CRM", "NOW", "ORCL",
      "T", "VZ", "O", "DUK", "MO", "IBM", "SO", "ABBV", "KMI", "PM", "ENB",
      "JNJ", "PG", "KO", "PEP", "WMT", "COST", "UNH", "PFE", "CL", "MCD",
      "MDLZ", "KMB", "ABT", "SYY", "AAPL", "SPY", "QQQ", "MS", "USB", "PNC",
      "TFC", "COF", "AXP", "V", "MA", "SPGI", "MCO", "ICE", "CME", "BX",
      "KKR", "APO", "SCHW", "BNY", "STT", "TRV", "AIG", "PRU", "ALL", "COP",
      "SLB", "OXY", "PSX", "VLO", "MPC", "HAL", "BKR", "WMB", "EPD", "ET",
      "CAT", "DE", "HON", "GE", "RTX", "LMT", "NOC", "GD", "BA", "UPS",
      "FDX", "DOW", "DD", "LYB", "NUE", "FCX", "EMR", "ITW", "PH", "ETN",
      "UNP", "CSX", "NSC", "RIVN", "INTC", "QCOM", "TXN", "MU", "ADI",
      "LRCX", "AMAT", "KLAC", "ASML", "ARM", "ADBE", "INTU", "SNOW", "UBER",
      "ABNB", "DASH", "PYPL", "XYZ", "NET", "CRWD", "PANW", "DDOG", "TEAM",
      "WDAY", "ZS", "ISRG", "VRTX", "REGN", "GILD", "MRNA", "BIIB", "LLY",
      "NVO", "AMGN", "BSX", "SYK", "MDT", "SPG", "PLD", "AMT", "EQIX",
      "VICI", "DLR", "PSA", "TMUS", "NEE", "AEP", "D", "EXC", "XEL", "ED",
      "PEG", "WEC", "KHC", "GIS", "CLX", "HSY", "STZ", "MNST", "TGT", "HD",
      "LOW", "TJX", "NKE", "SBUX", "YUM", "CI", "HUM", "ELV", "MRK", "BMY",
      "ZTS", "WM", "RSG", "DIS", "CMCSA", "MCHP", "SWKS", "STX", "WDC",
      "LHX", "HWM", "AME", "ROK", "DOV", "XYL", "CMI", "PCAR", "EBAY", "SYF",
      "ALLY", "DVN", "FANG", "EOG", "APA", "NEM", "AA", "WBD", "BABA", "JD",
      "PDD", "NIO", "BIDU", "SE", "MELI", "SPOT", "PINS", "SNAP", "RBLX",
      "U", "TTD", "ROKU", "ZM", "DOCU", "OKTA", "MDB", "COIN", "MSTR",
      "HOOD", "SOFI", "AFRM", "ON", "MRVL", "TDG", "LULU", "CMG", "DPZ",
      "BKNG", "EXPE", "MAR", "HLT", "RCL", "CCL", "ETSY", "DXCM", "ALGN",
      "PSKY", "BLK", "AMP", "NDAQ", "CBOE", "APD", "LIN", "CNC", "MOH", "EW",
      "IDXX", "TER", "ENPH", "FSLR", "VRT", "SMCI", "HPE", "HPQ", "DELL",
      "CSCO", "FTNT", "CDNS", "SNPS", "PTC", "AKAM", "VRSN", "GRMN", "LOGI",
      "NTAP", "ZBH", "BAX", "BDX", "RMD", "PODD", "ILMN", "INCY", "TECH",
      "CRL", "A", "WAT", "MTD", "IQV", "CAH", "MCK", "COR", "HSIC", "EL",
      "CHD", "CAG", "HRL", "TAP", "BF-B", "KDP", "KVUE", "CHWY", "W", "RH",
      "ULTA", "ROST", "BBY", "AZO", "ORLY", "KR", "DG", "DLTR", "FIVE",
      "GAP", "TXT", "CARR", "TT", "JCI", "IR", "FTV", "IEX", "ROP", "GWW",
      "FAST", "PWR", "J", "URI", "WAB", "AFL", "PGR", "CB", "HIG", "WRB",
      "CINF", "L", "GL", "FITB", "RF", "CFG", "KEY", "HBAN", "ZION", "NTRS",
      "WES", "TRGP", "OKE", "PCG", "FE", "ES", "AEE", "CMS", "CNP", "LNT",
      "NI", "ATO", "PPL", "PPG", "SHW", "ALB", "CTVA", "MOS", "CF", "IFF",
      "ECL", "VMC", "MLM", "CHTR", "LYV", "FOXA", "NWSA", "TTWO", "WELL",
      "AVB", "EQR", "MAA", "SBAC", "IRM", "WPC", "REG", "BXP", "ARE", "CCI",
      "LUV", "DAL", "UAL", "AAL", "ODFL", "JBHT", "CHRW", "EXPD", "APTV",
      "BWA", "FIS", "FISV", "GPN", "WU", "EFX", "TRU", "FICO", "JKHY",
      "MKTX", "TM", "SONY", "HMC", "RIO", "BHP", "SHEL", "BP", "TTE", "UL",
      "DEO", "NVS", "AZN", "SNY", "GSK", "BTI", "RIOT", "MARA", "CLSK",
      "CPNG", "DKNG", "LYFT", "WYNN", "LVS", "MGM", "CZR", "PENN", "HAS",
      "MAT", "YETI", "CROX", "DECK", "VFC", "PVH", "RL", "TPR", "CPB", "SJM"]

TH = ["KBANK", "BBL", "SCB", "KTB", "PTT", "SCC", "TOP", "DELTA", "GULF",
      "AOT", "CPALL", "MINT", "ADVANC", "TISCO", "LH", "RATCH", "EGCO",
      "TTB", "PTTEP", "BDMS", "BH", "CPF", "OSP", "TU", "CPAXT", "AWC",
      "BANPU", "BCP", "BEM", "BJC", "BTS", "CBG", "CCET", "COM7", "CPN",
      "CRC", "GPSC", "HMPRO", "IVL", "KCE", "KKP", "KTC", "MTC", "OR",
      "PTTGC", "SCGP", "TCAP", "TIDLOR", "TLI", "TRUE", "VGI", "WHA", "BAY",
      "TASCO", "SIRI", "AP", "SPALI", "ORI", "CK", "STECON", "TOA", "EA",
      "BGRIM", "IRPC", "THANI", "SAWAD", "MC", "JMART", "CENTEL", "MAJOR",
      "SUPER", "GLOBAL", "GFPT", "STA", "STGT", "SAT", "PTG", "SUSCO",
      "BAFS", "TPIPP", "JAS", "SINGER", "TFG", "PLANB", "DOHOME", "SABINA",
      "WORK", "PR9", "VIH", "CHG", "NER", "ICHI", "AAV", "CIMBT", "BLA",
      "SPRC", "NOBLE", "PSH", "QH", "LPN", "ANAN", "SENA", "SC", "SYNEX",
      "ILINK", "AMATA", "BCH", "THG", "HANA", "PSL", "TVO", "TPIPL", "SAPPE",
      "MALEE", "ASK"]

FX_CODES = ["USD", "THB", "EUR", "JPY", "GBP", "CNY", "AUD", "CAD", "CHF",
            "SGD", "HKD", "KRW", "TWD", "INR", "MYR", "VND", "AED"]


def page_ticker(sym: str) -> str:
    """Yahoo symbol -> the ticker the page uses."""
    if sym.endswith(".BK"):
        return sym[:-3]
    return sym.replace("-", ".")


def yahoo_symbol(t: str, thai: bool) -> str:
    return (t + ".BK") if thai else t


def pct(v):
    """yfinance gives ratios (0.184) in some versions, percents in others."""
    if v is None:
        return None
    try:
        v = float(v)
    except (TypeError, ValueError):
        return None
    if v != v:            # NaN
        return None
    return round(v * 100.0, 2) if abs(v) <= 1.5 else round(v, 2)


def num(v, nd=2):
    try:
        v = float(v)
    except (TypeError, ValueError):
        return None
    if v != v:
        return None
    return round(v, nd)


def roic_of(tk):
    """Approximate ROIC = NOPAT / (total debt + total equity). Best effort."""
    try:
        fin = tk.financials
        bs = tk.balance_sheet
        if fin is None or bs is None or fin.empty or bs.empty:
            return None

        def row(df, *names):
            for n in names:
                if n in df.index:
                    val = df.loc[n].dropna()
                    if not val.empty:
                        return float(val.iloc[0])
            return None

        ebit = row(fin, "EBIT", "Operating Income", "OperatingIncome")
        pretax = row(fin, "Pretax Income", "Income Before Tax")
        tax = row(fin, "Tax Provision", "Income Tax Expense")
        equity = row(bs, "Stockholders Equity", "Total Stockholder Equity",
                     "Common Stock Equity")
        debt = row(bs, "Total Debt")
        if debt is None:
            ld = row(bs, "Long Term Debt") or 0.0
            sd = row(bs, "Current Debt", "Short Long Term Debt") or 0.0
            debt = ld + sd
        if ebit is None or equity is None:
            return None
        rate = 0.21
        if pretax and tax is not None and pretax != 0:
            r = tax / pretax
            if 0.0 <= r <= 0.6:
                rate = r
        invested = (debt or 0.0) + equity
        if invested <= 0:
            return None
        return round((ebit * (1 - rate)) / invested * 100.0, 2)
    except Exception:
        return None


def fetch_one(sym, thai):
    ysym = yahoo_symbol(sym, thai)
    tk = yf.Ticker(ysym)
    out = {"ccy": "THB" if thai else "USD", "yahoo": ysym}

    # ---- price + trend ----
    # Two years are fetched but only the last one is published. The extra year
    # is what makes a 200-day average drawable across the whole visible chart
    # instead of only appearing two-thirds of the way in; every statistic below
    # is still computed on the same trailing year it always was, so nothing
    # else shifts meaning. It costs no extra requests, only a bigger response.
    try:
        h = tk.history(period="2y", auto_adjust=False)
        if h is not None and not h.empty:
            pairs = [(ts.strftime("%Y-%m-%d"), float(c))
                     for ts, c in h["Close"].items() if c == c]
            closes_2y = [c for _, c in pairs]
            closes = closes_2y[-CHART_DAYS:]
            if closes:
                out["price"] = num(closes[-1], 4)
            if len(closes) >= 2:
                out["prev"] = num(closes[-2], 4)
            out["m1"] = _ret(closes, 21)
            out["m3"] = _ret(closes, 63)
            out.update(trend_stats(closes))
            out["_hist"] = pairs
    except Exception as e:
        print("  history failed %s: %s" % (ysym, e), file=sys.stderr)

    if not out.get("price"):
        try:
            fi = tk.fast_info
            price = fi.get("last_price") if hasattr(fi, "get") else fi.last_price
            prev = fi.get("previous_close") if hasattr(fi, "get") else fi.previous_close
            cur = fi.get("currency") if hasattr(fi, "get") else None
            if cur:
                out["ccy"] = cur
            if price:
                out["price"] = num(price, 4)
            if prev and not out.get("prev"):
                out["prev"] = num(prev, 4)
        except Exception as e:
            print("  fast_info failed %s: %s" % (ysym, e), file=sys.stderr)

    # ---- fundamentals ----
    try:
        info = tk.get_info() or {}
        out["name"] = info.get("shortName") or info.get("longName")
        out["sector"] = info.get("sector")
        out["industry"] = info.get("industry")
        pe = info.get("trailingPE") or info.get("forwardPE")
        out["pe"] = num(pe) or None
        if out.get("pe") is not None and out["pe"] <= 0:
            out["pe"] = None
        if not out.get("prev"):
            out["prev"] = num(info.get("previousClose")
                              or info.get("regularMarketPreviousClose"), 4)
        if info.get("currency"):
            out["ccy"] = info["currency"]
        out["roe"] = pct(info.get("returnOnEquity"))
        out["roa"] = pct(info.get("returnOnAssets"))
        de = info.get("debtToEquity")
        if de is not None:
            try:
                de = float(de)
                out["de"] = round(de / 100.0, 2) if de > 5 else round(de, 2)
            except (TypeError, ValueError):
                pass
        out["margin"] = pct(info.get("profitMargins"))
        pb = num(info.get("priceToBook"))
        out["pb"] = pb if (pb and pb > 0) else None
        # Growth / earnings / analyst fields for the Market Brain's multi-factor
        # stock scores (added 2026-10-26). Same get_info() response, no extra
        # request. eg = latest quarter's earnings vs a year earlier, rg =
        # revenue growth, feg = forward EPS vs trailing EPS, fpe = forward P/E,
        # tgt / rec / nan = analysts' mean target, mean rating (1 buy..5 sell)
        # and how many analysts.
        # growth fields are always ratios in yfinance and can exceed 1.5, so
        # they are not passed through pct() (which guesses ratio vs percent)
        eg = info.get("earningsQuarterlyGrowth")
        eg = num(eg if eg is not None else info.get("earningsGrowth"), 4)
        out["eg"] = round(eg * 100.0, 1) if eg is not None else None
        rg = num(info.get("revenueGrowth"), 4)
        out["rg"] = round(rg * 100.0, 1) if rg is not None else None
        fpe = num(info.get("forwardPE"))
        out["fpe"] = fpe if (fpe and fpe > 0) else None
        try:
            te, fe = float(info.get("trailingEps")), float(info.get("forwardEps"))
            out["feg"] = round((fe / te - 1) * 100.0, 1) if te > 0 and fe == fe else None
        except (TypeError, ValueError):
            out["feg"] = None
        tgt = num(info.get("targetMeanPrice"))
        out["tgt"] = tgt if (tgt and tgt > 0) else None
        out["rec"] = num(info.get("recommendationMean"))
        try:
            out["nan"] = int(info.get("numberOfAnalystOpinions") or 0) or None
        except (TypeError, ValueError):
            out["nan"] = None

        # Dividend yield: `dividendYield` has flipped between a ratio and a
        # percent across yfinance releases, so derive it from cash instead.
        rate = info.get("dividendRate")
        try:
            rate = float(rate) if rate is not None else None
        except (TypeError, ValueError):
            rate = None
        if rate and out.get("price"):
            out["div"] = round(rate / out["price"] * 100.0, 2)
        else:
            ty = info.get("trailingAnnualDividendYield")
            try:
                ty = float(ty) if ty is not None else None
            except (TypeError, ValueError):
                ty = None
            out["div"] = round(ty * 100.0, 2) if ty else None
        out["hi52"] = num(info.get("fiftyTwoWeekHigh"))
        out["lo52"] = num(info.get("fiftyTwoWeekLow"))
        mc = info.get("marketCap")
        if mc:
            out["mcap"] = int(mc)
        td = info.get("totalDebt")
        if td:
            try:
                out["debt"] = int(td)
            except (TypeError, ValueError):
                pass
        if not out.get("price") and info.get("currentPrice"):
            out["price"] = num(info.get("currentPrice"), 4)
    except Exception as e:
        print("  info failed %s: %s" % (ysym, e), file=sys.stderr)

    if out.get("price") and out.get("prev"):
        out["chg_pct"] = round((out["price"] - out["prev"]) / out["prev"] * 100.0, 2)

    r = roic_of(tk)
    if r is not None:
        out["roic"] = r

    return {k: v for k, v in out.items() if v is not None}


def fetch_fx():
    for url, key in (("https://open.er-api.com/v6/latest/USD", "rates"),
                     ("https://api.frankfurter.dev/v1/latest?base=USD", "rates")):
        try:
            with urllib.request.urlopen(url, timeout=20) as r:
                d = json.loads(r.read().decode("utf-8"))
            rates = d.get(key) or {}
            out = {c: round(float(rates[c]), 6) for c in FX_CODES if c in rates}
            out["USD"] = 1.0
            if len(out) > 4:
                return out, url.split("/")[2]
        except Exception as e:
            print("fx failed %s: %s" % (url, e), file=sys.stderr)
    return {}, None


# ---------------------------------------------------------------------------
# Money-flow proxies.
#
# Real fund-flow tape (ICI, EPFR, Lipper) is not free. What IS free is the
# price and volume of the ETFs that money moves through, so the scanner is
# built on two honest observables per instrument:
#   · % price change over 1D / 1W / 1M / 3M / YTD
#   · dollar volume today vs its own 20-day average (crowding)
# Labelled as a proxy everywhere it is shown.
# ---------------------------------------------------------------------------

SECTORS = [
    ("XLK",  "Technology",       "เทคโนโลยี"),
    ("XLF",  "Financials",       "การเงิน"),
    ("XLE",  "Energy",           "พลังงาน"),
    ("XLV",  "Health care",      "สุขภาพ"),
    ("XLY",  "Consumer cyclical","สินค้าฟุ่มเฟือย"),
    ("XLP",  "Consumer staples", "สินค้าจำเป็น"),
    ("XLI",  "Industrials",      "อุตสาหกรรม"),
    ("XLU",  "Utilities",        "สาธารณูปโภค"),
    ("XLB",  "Materials",        "วัสดุ"),
    ("XLRE", "Real estate",      "อสังหาฯ"),
    ("XLC",  "Communication",    "สื่อสาร"),
    ("SMH",  "Semiconductors",   "เซมิคอนดักเตอร์"),
]

ASSETS = [
    ("SPY",     "US large cap",        "หุ้นใหญ่สหรัฐฯ"),
    ("QQQ",     "US tech / Nasdaq",    "เทคสหรัฐฯ / แนสแด็ก"),
    ("IWM",     "US small cap",        "หุ้นเล็กสหรัฐฯ"),
    ("EFA",     "Developed ex-US",     "ตลาดพัฒนาแล้วนอกสหรัฐฯ"),
    ("EEM",     "Emerging markets",    "ตลาดเกิดใหม่"),
    ("TLT",     "Long Treasuries",     "พันธบัตรยาวสหรัฐฯ"),
    ("IEF",     "7-10y Treasuries",    "พันธบัตร 7-10 ปี"),
    ("SHY",     "Short Treasuries",    "พันธบัตรสั้น"),
    ("HYG",     "High-yield credit",   "หุ้นกู้ผลตอบแทนสูง"),
    ("LQD",     "Investment grade",    "หุ้นกู้ระดับลงทุน"),
    ("GLD",     "Gold",                "ทองคำ"),
    ("SLV",     "Silver",              "เงิน"),
    ("DBC",     "Commodities",         "สินค้าโภคภัณฑ์"),
    ("USO",     "Crude oil",           "น้ำมันดิบ"),
    ("BTC-USD", "Bitcoin",             "บิตคอยน์"),
    ("UUP",     "US dollar",           "ดอลลาร์สหรัฐฯ"),
    ("^VIX",    "Volatility (VIX)",    "ความผันผวน (VIX)"),
]

COUNTRIES = [
    ("THD",  "TH", "🇹🇭", "Thailand",     "ไทย"),
    ("EWJ",  "JP", "🇯🇵", "Japan",        "ญี่ปุ่น"),
    ("MCHI", "CN", "🇨🇳", "China",        "จีน"),
    ("EWY",  "KR", "🇰🇷", "South Korea",  "เกาหลีใต้"),
    ("EWT",  "TW", "🇹🇼", "Taiwan",       "ไต้หวัน"),
    ("INDA", "IN", "🇮🇳", "India",        "อินเดีย"),
    ("EWZ",  "BR", "🇧🇷", "Brazil",       "บราซิล"),
    ("EWG",  "DE", "🇩🇪", "Germany",      "เยอรมนี"),
    ("EWU",  "GB", "🇬🇧", "United Kingdom","สหราชอาณาจักร"),
    ("EWA",  "AU", "🇦🇺", "Australia",    "ออสเตรเลีย"),
    ("EWC",  "CA", "🇨🇦", "Canada",       "แคนาดา"),
    ("EWH",  "HK", "🇭🇰", "Hong Kong",    "ฮ่องกง"),
    ("EWS",  "SG", "🇸🇬", "Singapore",    "สิงคโปร์"),
    ("VNM",  "VN", "🇻🇳", "Vietnam",      "เวียดนาม"),
    ("EWM",  "MY", "🇲🇾", "Malaysia",     "มาเลเซีย"),
    ("EIDO", "ID", "🇮🇩", "Indonesia",    "อินโดนีเซีย"),
    ("EPHE", "PH", "🇵🇭", "Philippines",  "ฟิลิปปินส์"),
    ("SPY",  "US", "🇺🇸", "United States","สหรัฐอเมริกา"),
    ("EZU",  "EU", "🇪🇺", "Euro area",    "ยูโรโซน"),
]

# currencies shown on the inflation / currency desk (menu 09)
DESK_CCY = ["USD", "EUR", "JPY", "GBP", "CHF", "CAD", "AUD", "CNY", "KRW",
            "TWD", "THB", "SGD", "MYR", "IDR", "PHP", "VND", "INR", "BRL",
            "MXN", "SAR", "AED", "TRY", "ARS"]


def _ret(closes, back):
    """% change from `back` sessions ago to the latest close."""
    if len(closes) <= back:
        return None
    a, b = closes[-1 - back], closes[-1]
    if not a:
        return None
    return round((b - a) / a * 100.0, 2)


def series_stats(ysym):
    """One history call -> the whole return ladder plus a crowding read."""
    tk = yf.Ticker(ysym)
    h = tk.history(period="1y", auto_adjust=False)
    if h is None or h.empty:
        raise ValueError("no history")
    closes = [float(c) for c in h["Close"].tolist() if c == c]
    if len(closes) < 2:
        raise ValueError("thin history")

    out = {
        "price": num(closes[-1], 4),
        "d1": _ret(closes, 1),
        "w1": _ret(closes, 5),
        "m1": _ret(closes, 21),
        "m3": _ret(closes, 63),
        "m6": _ret(closes, 126),
    }

    # year to date
    try:
        this_year = h.index[-1].year
        ytd_rows = h[h.index.year == this_year]
        if len(ytd_rows) > 1:
            first = float(ytd_rows["Close"].iloc[0])
            if first:
                out["ytd"] = round((closes[-1] - first) / first * 100.0, 2)
    except Exception:
        pass

    # crowding: today's dollar volume against its own 20-day average
    try:
        vol = [float(v) for v in h["Volume"].tolist()]
        dv = [c * v for c, v in zip(closes, vol[-len(closes):]) if v == v]
        if len(dv) > 21 and sum(dv[-21:-1]) > 0:
            avg20 = sum(dv[-21:-1]) / 20.0
            if avg20 > 0:
                out["vol_ratio"] = round(dv[-1] / avg20, 2)
                out["dollar_vol"] = int(dv[-1])
    except Exception:
        pass

    hi = num(h["Close"].max()); lo = num(h["Close"].min())
    if hi and lo and hi > lo:
        out["range_pos"] = round((closes[-1] - lo) / (hi - lo) * 100.0, 1)

    out.update(trend_stats(closes))
    return {k: v for k, v in out.items() if v is not None}


def fetch_flows():
    """Sector / asset-class / country money-flow proxies."""
    groups = {"sector": [], "asset": [], "country": []}

    def add(bucket, sym, row, extra):
        try:
            st = series_stats(sym)
        except Exception as e:
            print("  flow failed %s: %s" % (sym, e), file=sys.stderr)
            return
        st["sym"] = sym
        st.update(extra)
        groups[bucket].append(st)
        time.sleep(0.25)

    for sym, en, th in SECTORS:
        print("[flow/sector] %s" % sym)
        add("sector", sym, None, {"en": en, "th": th})
    for sym, en, th in ASSETS:
        print("[flow/asset] %s" % sym)
        add("asset", sym, None, {"en": en, "th": th})
    for sym, cc, flag, en, th in COUNTRIES:
        print("[flow/country] %s" % sym)
        add("country", sym, None, {"cc": cc, "flag": flag, "en": en, "th": th})

    return groups


def fetch_ccy_moves():
    """Spot vs USD plus 1D / 1M / YTD moves, for the currency desk."""
    out = {}
    for cur in DESK_CCY:
        if cur == "USD":
            out["USD"] = {"rate": 1.0, "d1": 0.0, "m1": 0.0, "ytd": 0.0}
            continue
        try:
            st = series_stats(cur + "=X")     # USD -> CUR
        except Exception as e:
            print("  ccy failed %s: %s" % (cur, e), file=sys.stderr)
            continue
        row = {"rate": st.get("price")}
        # a rise in USDXXX means the local currency weakened: flip the sign so
        # the number reads as "how the currency itself moved"
        for k in ("d1", "m1", "ytd"):
            if st.get(k) is not None:
                row[k] = round(-st[k], 2)
        out[cur] = {k: v for k, v in row.items() if v is not None}
        time.sleep(0.2)
    return out


def _sma(vals, n):
    if len(vals) < n:
        return None
    return sum(vals[-n:]) / float(n)


def _rsi(closes, n=14, offset=0):
    """Wilder RSI. `offset` steps back in time, so we can compare momentum
    now against momentum N sessions ago — that gap is what a divergence is."""
    seq = closes[:len(closes) - offset] if offset else closes
    if len(seq) < n + 1:
        return None
    gains = losses = 0.0
    for i in range(1, n + 1):
        ch = seq[i] - seq[i - 1]
        gains += max(ch, 0.0)
        losses += max(-ch, 0.0)
    ag, al = gains / n, losses / n
    for i in range(n + 1, len(seq)):
        ch = seq[i] - seq[i - 1]
        ag = (ag * (n - 1) + max(ch, 0.0)) / n
        al = (al * (n - 1) + max(-ch, 0.0)) / n
    if al == 0:
        return 100.0
    rs = ag / al
    return round(100.0 - (100.0 / (1.0 + rs)), 1)


def _rsi_series(closes, n=14):
    """Wilder RSI at every bar, so pivots can be compared to each other."""
    if len(closes) < n + 2:
        return []
    out = [None] * len(closes)
    gains = losses = 0.0
    for i in range(1, n + 1):
        ch = closes[i] - closes[i - 1]
        gains += max(ch, 0.0)
        losses += max(-ch, 0.0)
    ag, al = gains / n, losses / n
    out[n] = 100.0 if al == 0 else 100.0 - 100.0 / (1.0 + ag / al)
    for i in range(n + 1, len(closes)):
        ch = closes[i] - closes[i - 1]
        ag = (ag * (n - 1) + max(ch, 0.0)) / n
        al = (al * (n - 1) + max(-ch, 0.0)) / n
        out[i] = 100.0 if al == 0 else 100.0 - 100.0 / (1.0 + ag / al)
    return out


def _pivots(closes, w=5, high=True):
    """Fractal swing points: a bar that is the extreme of its +/- w window."""
    out = []
    for i in range(w, len(closes) - w):
        window = closes[i - w:i + w + 1]
        if high and closes[i] == max(window):
            out.append(i)
        elif not high and closes[i] == min(window):
            out.append(i)
    # thin out clusters: keep the strongest pivot in any 5-bar huddle
    pruned = []
    for i in out:
        if pruned and i - pruned[-1] < 8:
            better = closes[i] > closes[pruned[-1]] if high else closes[i] < closes[pruned[-1]]
            if better:
                pruned[-1] = i
            continue
        pruned.append(i)
    return pruned


def divergence_of(closes, rsi):
    """Compare the newest swing point with the most extreme one before it.

    That is how the pattern is actually read: today's high against the prior
    major high, not against a fixed number of days ago. Comparing only the last
    two pivots breaks on noisy series, where the last two "pivots" are often a
    pair of meaningless wiggles a fortnight apart.
    """
    if len(closes) < 90 or not rsi:
        return None
    recent = 30                       # the newest pivot must be roughly current
    look = min(len(closes), 260)
    base = len(closes) - look
    seg = closes[base:]

    for high in (True, False):
        piv = [i for i in _pivots(seg, 8, high) if rsi[base + i] is not None]
        if len(piv) < 2:
            continue
        b = piv[-1]
        if (len(closes) - 1 - (base + b)) > recent:
            continue
        earlier = [i for i in piv[:-1] if b - i >= 15]
        if not earlier:
            continue
        # the reference point is the prior extreme, not merely the prior pivot
        a = max(earlier, key=lambda i: seg[i]) if high else min(earlier, key=lambda i: seg[i])

        pa, pb = seg[a], seg[b]
        ra, rb = rsi[base + a], rsi[base + b]
        if not pa:
            continue
        pgap = (pb - pa) / pa * 100.0
        rgap = rb - ra
        if high and pgap > 0.5 and rgap < -3.0:
            return {"divergence": "bearish", "div_gap": round(rgap, 1),
                    "div_price_gap": round(pgap, 2),
                    "div_rsi_from": round(ra, 1), "div_rsi_to": round(rb, 1),
                    "div_bars": b - a}
        if (not high) and pgap < -0.5 and rgap > 3.0:
            return {"divergence": "bullish", "div_gap": round(rgap, 1),
                    "div_price_gap": round(pgap, 2),
                    "div_rsi_from": round(ra, 1), "div_rsi_to": round(rb, 1),
                    "div_bars": b - a}
    return None


def trend_stats(closes):
    """Trend and momentum shape — the raw material for turning-point reads."""
    out = {}
    if len(closes) < 30:
        return out
    last = closes[-1]
    ma50, ma200 = _sma(closes, 50), _sma(closes, 200)
    if ma50:
        out["ma50"] = round(ma50, 4)
        out["vs_ma50"] = round((last - ma50) / ma50 * 100.0, 2)
    if ma200:
        out["ma200"] = round(ma200, 4)
        out["vs_ma200"] = round((last - ma200) / ma200 * 100.0, 2)
    if ma50 and ma200:
        out["above_ma200"] = last > ma200
        prev50 = _sma(closes[:-10], 50)
        prev200 = _sma(closes[:-10], 200)
        if prev50 and prev200:
            was, now = prev50 > prev200, ma50 > ma200
            if was != now:
                out["cross"] = "golden" if now else "death"

    r_now = _rsi(closes, 14, 0)
    r_then = _rsi(closes, 14, 20)
    if r_now is not None:
        out["rsi"] = r_now
    if r_then is not None:
        out["rsi_20d_ago"] = r_then

    hi = max(closes[-252:]) if len(closes) >= 30 else max(closes)
    lo = min(closes[-252:]) if len(closes) >= 30 else min(closes)
    if hi:
        out["off_high"] = round((last - hi) / hi * 100.0, 2)
    if lo:
        out["off_low"] = round((last - lo) / lo * 100.0, 2)

    # 20-session realised volatility, annualised
    try:
        rets = []
        for i in range(len(closes) - 20, len(closes)):
            if i > 0 and closes[i - 1]:
                rets.append(closes[i] / closes[i - 1] - 1.0)
        if len(rets) > 5:
            m = sum(rets) / len(rets)
            var = sum((r - m) ** 2 for r in rets) / (len(rets) - 1)
            out["vol20"] = round((var ** 0.5) * (252 ** 0.5) * 100.0, 1)
    except Exception:
        pass

    # divergence, measured peak against peak rather than against a fixed
    # number of days ago
    try:
        d = divergence_of(closes, _rsi_series(closes, 14))
        if d:
            # a bearish divergence only means something near the highs, and a
            # bullish one only near the lows
            ok = True
            if d["divergence"] == "bearish" and out.get("off_high") is not None:
                ok = out["off_high"] > -8.0
            if d["divergence"] == "bullish" and out.get("off_low") is not None:
                ok = out["off_low"] < 10.0
            if ok:
                out.update(d)
    except Exception:
        pass
    return out


MACRO = [
    ("^TNX",      "us10y",  "US 10-year yield",      "ผลตอบแทนพันธบัตรสหรัฐฯ 10 ปี"),
    ("^IRX",      "us3m",   "US 3-month yield",      "ผลตอบแทนพันธบัตรสหรัฐฯ 3 เดือน"),
    ("^FVX",      "us5y",   "US 5-year yield",       "ผลตอบแทนพันธบัตรสหรัฐฯ 5 ปี"),
    ("^TYX",      "us30y",  "US 30-year yield",      "ผลตอบแทนพันธบัตรสหรัฐฯ 30 ปี"),
    ("^VIX",      "vix",    "Volatility index",      "ดัชนีความผันผวน"),
    ("DX-Y.NYB",  "dxy",    "US dollar index",       "ดัชนีดอลลาร์สหรัฐฯ"),
    ("^GSPC",     "spx",    "S&P 500",               "เอสแอนด์พี 500"),
    ("^SET.BK",   "set",    "SET index",             "ดัชนีหุ้นไทย"),
]


def fetch_macro():
    out = {}
    for sym, key, en, th in MACRO:
        print("[macro] %s" % sym)
        try:
            st = series_stats(sym)
        except Exception as e:
            print("  macro failed %s: %s" % (sym, e), file=sys.stderr)
            continue
        st["sym"] = sym
        st["en"] = en
        st["th"] = th
        out[key] = st
        time.sleep(0.25)
    return out


def build_regime(stocks, flows, macro, ccy):
    """Turn the raw series into the handful of numbers a turning-point read
    actually needs. Interpretation lives in the page, not here."""
    reg = {}

    # --- breadth: how much of the market is still in an uptrend ---
    have = [r for r in stocks.values() if r.get("ma200") and r.get("price")]
    if len(have) >= 20:
        above200 = sum(1 for r in have if r["price"] > r["ma200"])
        reg["breadth_200"] = round(above200 / float(len(have)) * 100.0, 1)
        reg["breadth_n"] = len(have)
    have50 = [r for r in stocks.values() if r.get("ma50") and r.get("price")]
    if len(have50) >= 20:
        reg["breadth_50"] = round(
            sum(1 for r in have50 if r["price"] > r["ma50"]) / float(len(have50)) * 100.0, 1)

    # --- risk appetite spreads, in percentage points over a window ---
    idx = {}
    for bucket in ("sector", "asset", "country"):
        for r in flows.get(bucket, []):
            idx[r.get("sym")] = r

    def spread(a, b, key):
        ra, rb = idx.get(a), idx.get(b)
        if not ra or not rb:
            return None
        va, vb = ra.get(key), rb.get(key)
        if va is None or vb is None:
            return None
        return round(va - vb, 2)

    reg["cyclical_vs_defensive_1m"] = spread("XLY", "XLP", "m1")
    reg["cyclical_vs_defensive_3m"] = spread("XLY", "XLP", "m3")
    reg["credit_1m"] = spread("HYG", "LQD", "m1")
    reg["semis_vs_market_1m"] = spread("SMH", "SPY", "m1")
    reg["smallcap_vs_market_1m"] = spread("IWM", "SPY", "m1")
    reg["stocks_vs_bonds_1m"] = spread("SPY", "TLT", "m1")
    reg["em_vs_us_3m"] = spread("EEM", "SPY", "m3")
    for k in ("GLD", "UUP", "DBC", "TLT", "SPY"):
        r = idx.get(k)
        if r:
            reg[k.lower() + "_1m"] = r.get("m1")
            reg[k.lower() + "_3m"] = r.get("m3")

    # --- rates: an inverted curve is the classic late-cycle marker ---
    t10 = (macro.get("us10y") or {}).get("price")
    t3m = (macro.get("us3m") or {}).get("price")
    if t10 is not None and t3m is not None:
        reg["yield_10y"] = round(t10, 2)
        reg["yield_3m"] = round(t3m, 2)
        reg["curve_10y_3m"] = round(t10 - t3m, 2)
    vix = macro.get("vix") or {}
    if vix.get("price") is not None:
        reg["vix"] = round(vix["price"], 2)
        reg["vix_1m"] = vix.get("m1")

    thb = ccy.get("THB") or {}
    if thb:
        reg["thb_1m"] = thb.get("m1")
        reg["thb_ytd"] = thb.get("ytd")

    # --- divergences worth showing, strongest gap first ---
    divs = []
    seen = set()

    def add_div(tkr, r, name, etf=False):
        # SPY is a stock row, an asset-class row and the US country proxy all
        # at once, so the same divergence can arrive three times
        if not r.get("divergence") or tkr in seen:
            return
        seen.add(tkr)
        divs.append({"t": tkr, "kind": r["divergence"], "gap": r.get("div_gap"),
                     "rsi": r.get("div_rsi_to"), "rsi_then": r.get("div_rsi_from"),
                     "price_gap": r.get("div_price_gap"), "bars": r.get("div_bars"),
                     "m1": r.get("m1"), "off_high": r.get("off_high"),
                     "name": name, "etf": etf})

    for tkr, r in stocks.items():
        add_div(tkr, r, r.get("name"))
    for bucket in ("sector", "asset", "country"):
        for r in flows.get(bucket, []):
            add_div(r.get("sym"), r, r.get("en"), True)
    divs.sort(key=lambda d: abs(d.get("gap") or 0), reverse=True)
    reg["divergences"] = divs[:24]

    # --- trend breaks and crosses, also strongest first ---
    breaks = []
    for tkr, r in stocks.items():
        if r.get("cross"):
            breaks.append({"t": tkr, "kind": r["cross"], "vs200": r.get("vs_ma200"),
                           "name": r.get("name")})
    reg["crosses"] = breaks[:20]
    return reg


def _price_str(v):
    """Enough decimals to be exact on screen, and not one more."""
    a = abs(v)
    nd = 1 if a >= 1000 else 2 if a >= 10 else 3 if a >= 1 else 4
    s = ("%.*f" % (nd, v)).rstrip("0").rstrip(".")
    return s or "0"


def build_charts(stocks):
    """Daily closes for every stock, packed against a shared calendar.

    Each market's dates are written once and every stock's closes line up
    against them, with an empty slot for a day that stock did not trade — so
    a halt cannot silently shift a whole price line sideways. The series are
    comma-joined strings rather than JSON arrays because this file is written
    with indent=1, and forty thousand numbers each on their own line would
    triple the download for nothing.
    """
    groups = {}
    for tkr, row in stocks.items():
        hist = row.get("_hist")
        if not hist:
            continue
        market = "th" if row.get("ccy") == "THB" else "us"
        groups.setdefault(market, {})[tkr] = hist[-HIST_DAYS:]

    cal = {}
    for market, rows in groups.items():
        dates = set()
        for pairs in rows.values():
            dates.update(d for d, _ in pairs)
        days = sorted(dates)[-HIST_DAYS:]
        pos = dict((d, i) for i, d in enumerate(days))
        cal[market] = ",".join(days)

        for tkr, pairs in rows.items():
            slots = [""] * len(days)
            seen = 0
            for d, c in pairs:
                i = pos.get(d)
                if i is not None:
                    slots[i] = _price_str(c)
                    seen += 1
            if seen < 30:
                continue
            stocks[tkr]["cal"] = market
            stocks[tkr]["c"] = ",".join(slots)

    # A stock whose fetch failed keeps its old fields from the previous run,
    # and an old price line against a new calendar would be drawn shifted by
    # however many days have passed. No chart beats a wrong one.
    for row in stocks.values():
        if row.pop("_hist", None) is None:
            row.pop("c", None)
            row.pop("cal", None)

    return {"cal": cal, "days": CHART_DAYS,
            "note": ("daily closes, oldest first, aligned to the calendar for "
                     "the stock's market; an empty slot is a day that stock "
                     "did not trade")}


LITE = os.path.join(ROOT, "data", "market_lite.json")


def home_line(stocks, n=126):
    """Equal-weight line of US stocks over the last n sessions -- the same
    maths the home page's hero line runs on the full closes (part-85 ewLine)."""
    series = []
    for s in stocks.values():
        if s.get("cal") != "us" or not s.get("c"):
            continue
        c = s["c"]
        if isinstance(c, str):
            try:
                c = [float(x) for x in c.split(",")]
            except ValueError:
                continue
        if len(c) >= n + 1:
            series.append(c[-(n + 1):])
    if len(series) < 20:
        return None
    out = [1.0]
    for i in range(1, n + 1):
        r = m = 0
        for c in series:
            a, b = c[i - 1], c[i]
            if a and b and a > 0 and b > 0:
                x = b / a - 1
                if abs(x) < 0.5:
                    r += x
                    m += 1
        out.append(out[-1] * (1 + (r / m if m else 0)))
    return {"v": [round(x, 5) for x in out], "n": len(series)}


def write_lite(payload):
    """data/market_lite.json = market.json without the ~2 years of daily
    closes per stock (about 85 % of the bytes). The page loads this first and
    only fetches the full file on screens that draw price history."""
    stocks = {}
    for t, s in payload.get("stocks", {}).items():
        stocks[t] = {k: v for k, v in s.items() if k != "c"}
    lite = dict(payload)
    lite["stocks"] = stocks
    lite["lite"] = True
    hl = home_line(payload.get("stocks", {}))
    if hl:
        lite["home_line"] = hl
    log = xau_log(payload.get("xau_spot"))
    if log:
        lite["xau_log"] = log
    with open(LITE, "w", encoding="utf-8") as f:
        json.dump(lite, f, ensure_ascii=False, separators=(",", ":"), sort_keys=True)


def xau_log(xau):
    """2026-12-25: a short history of the spot reading, kept inside market_lite.json as [[unix seconds, price], ...].
    SPACEZ Chart lines its live gold index up with it (the index can sit a few dollars away from spot).
    Every reading of the last 7 days, then two a day, at most 500."""
    try:
        with open(LITE, encoding="utf-8") as f:
            old = json.load(f).get("xau_log") or []
    except Exception:
        old = []
    rows = {int(r[0]): float(r[1]) for r in old if isinstance(r, list) and len(r) == 2 and r[1]}
    if xau and xau.get("t") and xau.get("mid"):
        rows[int(xau["t"] // 1000)] = round(float(xau["mid"]), 3)
    if not rows:
        return []
    last, out, per = max(rows), [], {}
    for t in sorted(rows, reverse=True):
        d = t // 86400
        per[d] = per.get(d, 0) + 1
        if t > last - 7 * 86400 or per[d] <= 2:
            out.append([t, rows[t]])
    return sorted(out[:500])


def fetch_xau_spot():
    """2026-11-30: spot gold XAU/USD from Swissquote's public quote feed (no key).
    The SPACEZ Chart lines its Binance PAXG candles up with this level; gold-api.com
    tracks the futures contract, which sits ~$25-35 above spot."""
    url = "https://forex-data-feed.swissquote.com/public-quotes/bboquotes/instrument/XAU/USD"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=12) as r:
        data = json.loads(r.read().decode("utf-8"))
    mids, ts = [], 0
    for row in data or []:
        ts = max(ts, int(row.get("ts") or 0))
        for p in row.get("spreadProfilePrices") or []:
            b, a = p.get("bid"), p.get("ask")
            if isinstance(b, (int, float)) and isinstance(a, (int, float)) and 0 < b <= a:
                mids.append((b + a) / 2)
    if not mids or not ts:
        return None
    mids.sort()
    return {"mid": round(mids[len(mids) // 2], 3), "t": ts, "src": "Swissquote XAU/USD"}


def main():
    prev = {}
    if os.path.exists(OUT):
        try:
            with open(OUT, encoding="utf-8") as f:
                prev = json.load(f).get("stocks", {})
        except Exception:
            prev = {}

    stocks = {}
    jobs = [(s, False) for s in US] + [(s, True) for s in TH]
    for i, (sym, thai) in enumerate(jobs, 1):
        tkr = page_ticker(yahoo_symbol(sym, thai))
        print("[%d/%d] %s" % (i, len(jobs), tkr))
        try:
            row = fetch_one(sym, thai)
        except Exception as e:
            print("  hard fail %s: %s" % (tkr, e), file=sys.stderr)
            row = {}
        if not row.get("price") and tkr in prev:
            # keep whatever we had rather than dropping the ticker
            merged = dict(prev[tkr])
            merged.update(row)
            merged["stale"] = True
            row = merged
        if row:
            stocks[tkr] = row
        time.sleep(0.2)

    fx, fx_src = fetch_fx()

    try:
        flows = fetch_flows()
    except Exception as e:
        print("flows failed wholesale: %s" % e, file=sys.stderr)
        flows = {"sector": [], "asset": [], "country": []}

    try:
        ccy = fetch_ccy_moves()
    except Exception as e:
        print("ccy moves failed: %s" % e, file=sys.stderr)
        ccy = {}

    try:
        macro = fetch_macro()
    except Exception as e:
        print("macro failed: %s" % e, file=sys.stderr)
        macro = {}

    try:
        regime = build_regime(stocks, flows, macro, ccy)
    except Exception as e:
        print("regime failed: %s" % e, file=sys.stderr)
        regime = {}

    try:
        charts = build_charts(stocks)
    except Exception as e:
        print("charts failed: %s" % e, file=sys.stderr)
        charts = {}
        for row in stocks.values():
            row.pop("_hist", None)

    try:
        xau = fetch_xau_spot()
    except Exception as e:
        print("xau spot failed: %s" % e, file=sys.stderr)
        xau = None

    payload = {
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": {"quotes": "yahoo finance (yfinance)",
                   "fundamentals": "yahoo finance (yfinance)",
                   "fx": fx_src or "unavailable",
                   "flows": "ETF price + volume proxy (yfinance) — not fund-flow data"},
        "counts": {"stocks": len(stocks), "fx": len(fx),
                   "sector": len(flows.get("sector", [])),
                   "asset": len(flows.get("asset", [])),
                   "country": len(flows.get("country", [])),
                   "ccy": len(ccy), "macro": len(macro),
                   "divergences": len(regime.get("divergences", []))},
        "fx": fx,
        "ccy": ccy,
        "flows": flows,
        "macro": macro,
        "regime": regime,
        "charts": charts,
        "stocks": stocks,
    }
    if xau:
        payload["xau_spot"] = xau

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=1, sort_keys=True)
    write_lite(payload)
    try:   # 2026-12-31: data/home.json, the small packed file the new look opens with
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import build_home
        build_home.main()
    except Exception as e:  # the last good file stays
        print("home.json not rebuilt:", e, file=sys.stderr)
    print("wrote %s — %d stocks, %d fx rates, %d flow rows, %d currencies, "
          "%d macro, %d divergences"
          % (OUT, len(stocks), len(fx),
             sum(len(v) for v in flows.values()), len(ccy), len(macro),
             len(regime.get("divergences", []))))

    if len(stocks) < 10:
        print("too few stocks resolved — failing so the run is visible", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
