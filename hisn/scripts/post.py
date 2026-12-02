"""Hisn al-Muslim daily draft sender.

Builds the next supplication's post (designed image + text in the channel's
format) and sends it to the owner's Telegram bot for review, every two days
at 08:00 Cairo time. The owner then publishes it on the WhatsApp channel.

Usage:
  python post.py            # send only if a post is due now
  python post.py --force    # send the next post now (manual run)
  python post.py --preview  # build image + text locally, send nothing
"""
import json
import os
import sys
import textwrap
import urllib.error
import urllib.request
import uuid
from datetime import datetime, date
from pathlib import Path
from zoneinfo import ZoneInfo

from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
DUAS = ROOT / "duas.json"
STATE = ROOT / "state.json"
ICON = ROOT / "assets" / "icon.jpg"
FONT_REG = str(ROOT / "fonts" / "Amiri-Regular.ttf")
FONT_BOLD = str(ROOT / "fonts" / "Amiri-Bold.ttf")
OUT = ROOT / "out"

CHANNEL_URL = "https://whatsapp.com/channel/0029Vb7ZkPcLNSZySvOmWm0z"
TZ = ZoneInfo("Africa/Cairo")
SEND_HOUR = 8
EVERY_DAYS = 2

# colours taken from the channel icon
INK = (25, 30, 40)
BLUE = (70, 140, 200)
SOFT = (110, 120, 135)


# ---------------------------------------------------------------- text post
def build_text(d):
    lines = [
        f"### ✍️ {d['chapter_no']}. {d['chapter']}",
        "",
        f"📌 {d['title']}",
        "",
        "Arabic:",
        "",
        f"«{d['arabic']}».",
        "",
        "Transliteration:",
        "",
        f"“{d['transliteration']}”",
        "",
        "Meaning:",
        "",
        f"“{d['meaning']}”",
    ]
    if d.get("note"):
        lines += ["", f"📝 {d['note']}"]
    if d.get("virtue"):
        lines += ["", "### Virtue", "", d["virtue"]]
    if d.get("when"):
        lines += ["", "When to recite:", ""]
        for w in d["when"]:
            lines += [f"* {w}", ""]
        lines.pop()
    ref = "📚 Reference: Hisn al-Muslim"
    if d.get("source"):
        ref += f" — {d['source']}"
    lines += ["", f"{ref}.", "", "", CHANNEL_URL]
    return "\n".join(lines)


# ---------------------------------------------------------------- image
def _wrap(draw, text, font, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        test = f"{cur} {w}".strip()
        if draw.textlength(test, font=font, direction=_dir(text)) <= width:
            cur = test
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def _dir(text):
    return "rtl" if any("؀" <= c <= "ۿ" for c in text) else None


def _fit(draw, text, path, width, max_h, start, minimum, spacing=1.75):
    size = start
    while size >= minimum:
        f = ImageFont.truetype(path, size)
        lines = _wrap(draw, text, f, width)
        h = len(lines) * size * spacing
        if h <= max_h:
            return f, lines, size * spacing
        size -= 2
    f = ImageFont.truetype(path, minimum)
    return f, _wrap(draw, text, f, width), minimum * spacing


def build_image(d, path):
    W = H = 1080
    icon = Image.open(ICON).convert("RGB")

    # background: the icon's watercolour, enlarged, blurred and faded
    bg = icon.resize((W, H)).filter(ImageFilter.GaussianBlur(28))
    bg = Image.blend(bg, Image.new("RGB", (W, H), (255, 255, 255)), 0.55)
    img = bg.copy()
    dr = ImageDraw.Draw(img)

    # card
    m = 60
    card = Image.new("RGBA", (W - 2 * m, H - 2 * m), (255, 255, 255, 215))
    mask = Image.new("L", card.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, *card.size), 40, fill=255)
    img.paste(card, (m, m), mask)

    # round logo
    ls = 150
    logo = icon.resize((ls, ls))
    lm = Image.new("L", (ls, ls), 0)
    ImageDraw.Draw(lm).ellipse((0, 0, ls, ls), fill=255)
    lx, ly = (W - ls) // 2, m + 30
    dr.ellipse((lx - 5, ly - 5, lx + ls + 5, ly + ls + 5), fill=BLUE)
    img.paste(logo, (lx, ly), lm)

    y = ly + ls + 25
    f = ImageFont.truetype(FONT_REG, 30)
    t = f"{d['chapter_no']}. {d['chapter']}"
    dr.text((W / 2, y), t, font=f, fill=SOFT, anchor="ma")
    y += 48
    ft, tl, lh = _fit(dr, d["title"], FONT_BOLD, W - 2 * m - 100, 110, 44, 32, 1.25)
    for line in tl:
        dr.text((W / 2, y), line, font=ft, fill=BLUE, anchor="ma")
        y += lh
    y += 15
    dr.line((W / 2 - 90, y, W / 2 + 90, y), fill=BLUE, width=3)
    y += 30

    # Arabic text, fitted to the remaining space
    bottom = H - m - 95
    fa, al, alh = _fit(dr, d["arabic"], FONT_BOLD, W - 2 * m - 110, bottom - y, 54, 26)
    block = len(al) * alh
    y += max(0, (bottom - y - block) / 2)
    for line in al:
        dr.text((W / 2, y), line, font=fa, fill=INK, anchor="ma", direction="rtl")
        y += alh

    # footer: how many times
    if d.get("when"):
        fw = ImageFont.truetype(FONT_REG, 28)
        times = d["when"][0].split(" in the ")[0].replace(".", "")
        dr.text((W / 2, H - m - 80), f"Recite: {times.lower()} · morning & evening",
                font=fw, fill=SOFT, anchor="ma")
    fw = ImageFont.truetype(FONT_REG, 26)
    dr.text((W / 2, H - m - 42), "Hisn al-Muslim", font=fw, fill=BLUE, anchor="ma")
    img.save(path, quality=95)


# ---------------------------------------------------------------- telegram
def tg(method, fields, files=None):
    token = os.environ["TELEGRAM_BOT_TOKEN"]
    url = f"https://api.telegram.org/bot{token}/{method}"
    boundary = uuid.uuid4().hex
    body = b""
    for k, v in fields.items():
        body += (f"--{boundary}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n"
                 f"{v}\r\n").encode()
    for k, p in (files or {}).items():
        body += (f"--{boundary}\r\nContent-Disposition: form-data; name=\"{k}\"; "
                 f"filename=\"{Path(p).name}\"\r\nContent-Type: image/jpeg\r\n\r\n").encode()
        body += Path(p).read_bytes() + b"\r\n"
    body += f"--{boundary}--\r\n".encode()
    req = urllib.request.Request(url, body, {
        "Content-Type": f"multipart/form-data; boundary={boundary}"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            res = json.load(r)
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"Telegram {method} failed: {e.code} {e.read().decode()}") from None
    if not res.get("ok"):
        raise RuntimeError(res)
    return res


# ---------------------------------------------------------------- main
def main():
    args = set(sys.argv[1:])
    duas = json.loads(DUAS.read_text(encoding="utf-8"))
    state = json.loads(STATE.read_text(encoding="utf-8"))
    now = datetime.now(TZ)

    test = "--test" in args
    if test:
        args.add("--force")
    if "--force" not in args and "--preview" not in args:
        last = state.get("last_sent")
        if now.hour < SEND_HOUR:
            print("Too early in Cairo; nothing to do.")
            return
        if last and (now.date() - date.fromisoformat(last)).days < EVERY_DAYS:
            print(f"Not due yet (last sent {last}).")
            return

    pending = [d for d in duas if d["id"] >= state["next_id"]]
    chat = os.environ.get("TELEGRAM_CHAT_ID")
    if not pending:
        print("No more prepared supplications.")
        if chat and "--preview" not in args:
            tg("sendMessage", {"chat_id": chat, "text":
               "⚠️ انتهت الأدعية المُجهّزة. افتح Claude ليُجهّز الدفعة التالية من حصن المسلم."})
        return

    d = pending[0]
    OUT.mkdir(exist_ok=True)
    img = OUT / f"dua-{d['id']}.jpg"
    build_image(d, img)
    text = build_text(d)
    (OUT / f"dua-{d['id']}.txt").write_text(text, encoding="utf-8")

    if "--preview" in args:
        print(text)
        print(f"\nImage: {img}")
        return

    left = len(pending) - 1
    if test:
        tg("sendMessage", {"chat_id": chat, "text":
           "✅ السلام عليكم! البوت يعمل.\nهذه مسودة تجريبية فقط، ولن تُحسب في الجدول."})
    tg("sendPhoto", {"chat_id": chat, "caption":
       f"📝 مسودة اليوم — {d['title']}\nراجعها ثم انشرها في قناة الواتساب.\n"
       f"(المتبقي بعدها: {left})"}, {"photo": img})
    tg("sendMessage", {"chat_id": chat, "text": text, "disable_web_page_preview": "true"})
    if left <= 3:
        tg("sendMessage", {"chat_id": chat, "text":
           f"🔔 بقي {left} أدعية مُجهّزة فقط. افتح Claude ليُجهّز الدفعة التالية."})

    if test:
        print("Test sent; progress not changed.")
        return
    state["next_id"] = d["id"] + 1
    state["last_sent"] = now.date().isoformat()
    STATE.write_text(json.dumps(state, indent=2) + "\n", encoding="utf-8")
    print(f"Sent dua {d['id']}.")


if __name__ == "__main__":
    main()
