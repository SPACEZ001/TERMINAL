#!/usr/bin/env python3
"""Private storage for the Telegram watchlist bot (2026-12-04 b, owner's request).

The repository is public, so Telegram chat ids and people's watchlists must not sit in it as
plain text. Both files stay where they were, but their contents are encrypted:

* data/watchlist.json and data/telegram_links.json each hold one blob ("enc"), AES-256-GCM with a
  key made from the TELEGRAM_BOT_TOKEN secret (HMAC-SHA256). Only the GitHub workflows, which have
  that secret, can open them.
* data/telegram_links.json also holds "site": one entry per linked browser with that browser's own
  chat id + watchlist, encrypted with a key made from the browser's random id (uid) and filed under
  a hash of it. Only the browser that holds that uid can find and open its entry (assets/js/part-39.js).

The IV is derived from the key and the plain text, so the same contents always give the same file
and the workflow does not commit a change every run. Old plain-text files are still read, and the
bot rewrites them in the new form on its next run.

Needs the `cryptography` package (installed by this module on GitHub Actions if missing). Without it, or without the token,
reading an encrypted file gives an empty result and writing refuses (nothing is written in plain text).
"""
import base64
import hashlib
import hmac
import json
import os
from datetime import datetime, timezone

def _load_aesgcm():
    try:
        from cryptography.hazmat.primitives.ciphers.aead import AESGCM as A
        return A
    except Exception:
        pass
    # The workflows only install yfinance, and the repo token cannot edit workflow files, so on
    # GitHub Actions the package is installed here the first time it is needed.
    if os.environ.get("GITHUB_ACTIONS") == "true":
        import subprocess
        import sys
        try:
            subprocess.run([sys.executable, "-m", "pip", "install", "--quiet", "cryptography"],
                           check=True, timeout=180)
            from cryptography.hazmat.primitives.ciphers.aead import AESGCM as A
            return A
        except Exception as exc:  # pragma: no cover
            print("could not install cryptography:", exc)
    return None


AESGCM = _load_aesgcm()

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WATCHLIST_FILE = os.path.join(ROOT, "data", "watchlist.json")
LINKS_FILE = os.path.join(ROOT, "data", "telegram_links.json")
NOTE = "encrypted (scripts/tgstore.py) - the repository is public, so chat ids and watchlists are not stored as plain text"


class StoreError(RuntimeError):
    pass


def _server_key():
    tok = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    if not tok:
        return None
    return hmac.new(tok.encode("utf-8"), b"spz-tg-private-v1", hashlib.sha256).digest()


def ready():
    return AESGCM is not None and _server_key() is not None


def uid_hash(uid):
    return hashlib.sha256(("spz.tg.uid|" + str(uid)).encode("utf-8")).hexdigest()


def uid_key(uid):
    return hashlib.sha256(("spz.tg.key|" + str(uid)).encode("utf-8")).digest()


def _enc(key, obj):
    pt = json.dumps(obj, ensure_ascii=False, separators=(",", ":"), sort_keys=True).encode("utf-8")
    iv = hmac.new(key, b"iv|" + pt, hashlib.sha256).digest()[:12]
    return base64.b64encode(iv + AESGCM(key).encrypt(iv, pt, None)).decode("ascii")


def _dec(key, s):
    raw = base64.b64decode(s)
    return json.loads(AESGCM(key).decrypt(raw[:12], raw[12:], None).decode("utf-8"))


def _read(path):
    try:
        with open(path, encoding="utf-8") as fh:
            return json.load(fh)
    except (OSError, ValueError):
        return None


def _write(path, obj):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(obj, fh, ensure_ascii=False, indent=1, sort_keys=True)
        fh.write("\n")
    os.replace(tmp, path)


def _open(path, empty):
    """-> (contents, was_plain_text). An encrypted file that cannot be opened raises StoreError."""
    d = _read(path)
    if not isinstance(d, dict):
        return empty, False
    if d.get("v") == 2:
        if not ready():
            raise StoreError("encrypted file needs TELEGRAM_BOT_TOKEN and the cryptography package")
        try:
            return _dec(_server_key(), d["enc"]), False
        except Exception as exc:
            raise StoreError("could not open " + os.path.basename(path) + " (token changed?)") from exc
    return d, True


def load_watchlist_raw():
    """-> (dict, was_plain). dict is whatever the file held: {"users": {...}, "updated_at": ...}
    (or the very old flat {"tickers": {...}} shape, which telegram_bot.py migrates)."""
    return _open(WATCHLIST_FILE, {"users": {}, "updated_at": ""})


def load_links_raw():
    d, plain = _open(LINKS_FILE, {"links": {}, "updated_at": ""})
    d.setdefault("links", {})
    return d, plain


def needs_upgrade():
    for p in (WATCHLIST_FILE, LINKS_FILE):
        d = _read(p)
        if isinstance(d, dict) and d.get("v") != 2:
            return True
    return False


def save(wl=None, links=None):
    """Encrypt and write both files (the site view needs both). Pass the one you changed; the other
    is read back from disk."""
    if not ready():
        raise StoreError("refusing to write: TELEGRAM_BOT_TOKEN or the cryptography package is missing")
    if wl is None:
        wl, _ = load_watchlist_raw()
    if links is None:
        links, _ = load_links_raw()
    key = _server_key()
    now = datetime.now(timezone.utc).isoformat()
    users = wl.get("users") or {}
    site = {}
    for uid, rec in sorted((links.get("links") or {}).items()):
        chat = str((rec or {}).get("chat_id", ""))
        if not chat:
            continue
        bucket = users.get(chat) or {}
        site[uid_hash(uid)] = _enc(uid_key(uid), {
            "chat_id": chat,
            "tickers": bucket.get("tickers") or {},
            "linked_at": (rec or {}).get("linked_at", ""),
        })
    _write(WATCHLIST_FILE, {"v": 2, "note": NOTE, "enc": _enc(key, wl), "updated_at": wl.get("updated_at") or now})
    _write(LINKS_FILE, {"v": 2, "note": NOTE, "enc": _enc(key, links), "site": site,
                        "updated_at": links.get("updated_at") or now})


def owner_tickers(owner_chat_id):
    """For the alert scripts: the owner's own watchlist, or {} when it cannot be read."""
    try:
        wl, _ = load_watchlist_raw()
    except StoreError as exc:
        print("watchlist not readable:", exc)
        return {}
    users = wl.get("users")
    if isinstance(users, dict):
        bucket = users.get(str(owner_chat_id)) or {}
        return bucket.get("tickers") or {}
    return wl.get("tickers") or {}  # pre-migration legacy flat format
