"""Hisn al-Muslim draft sender.

Builds the next supplication's post (designed image + text in the channel's
format) and sends it to the owner's Telegram bot for review, every two days
at 08:00 Cairo time. The owner then publishes it on the WhatsApp channel.

Usage:
  python post.py            # send only if a post is due now
  python post.py --force    # send the next post now and count it
  python post.py --test     # send the next post now, progress unchanged
  python post.py --preview  # build image + text locally, send nothing
"""
import json
import os
import sys
import urllib.error
import urllib.request
import uuid
from datetime import datetime, date
from pathlib import Path
from zoneinfo import ZoneInfo

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
DUAS = ROOT / "duas.json"
STATE = ROOT / "state.json"
ICON = ROOT / "assets" / "icon.jpg"
FONTS = ROOT / "fonts"
OUT = ROOT / "out"

CHANNEL_URL = "https://whatsapp.com/channel/0029Vb7ZkPcLNSZySvOmWm0z"
TZ = ZoneInfo("Africa/Cairo")
SEND_HOUR = 8
EVERY_DAYS = 2

# palette drawn from the channel icon
NAVY = (22, 41, 66)
BLUE = (58, 124, 184)
SKY = (214, 232, 246)
GOLD = (196, 158, 84)
MUTED = (62, 76, 96)
PAPER = (251, 249, 244)


# ---------------------------------------------------------------- text post
def build_text(d):
    out = [f"### ✍️ {d['chapter_no']}. {d['chapter']}", "", f"📌 {d['title']}", "",
           "Arabic:", ""]
    out += [f"«{part}»." for part in d["arabic"].split("\n")]
    out += ["", "Transliteration:", "", f"“{d['transliteration']}”", "",
            "Meaning:", "", f"“{d['meaning']}”"]
    if d.get("note"):
        out += ["", f"📝 {d['note']}"]
    if d.get("virtue"):
        out += ["", "### Virtue", "", d["virtue"]]
    if d.get("when"):
        out += ["", "When to recite:", ""]
        for w in d["when"]:
            out += [f"* {w}", ""]
        out.pop()
    out += ["", f"📚 Reference: Hisn al-Muslim, {d['page']}."]
    if d.get("source") or d.get("grade"):
        g = f"⚖️ Narrated by {d['source']}" if d.get("source") else "⚖️"
        if d.get("grade"):
            g += f" — {d['grade']}"
        out += [g + "."]
    out += ["", "", CHANNEL_URL]
    return "\n".join(out)


# ---------------------------------------------------------------- drawing helpers
def font(name, size, variation=None):
    f = ImageFont.truetype(str(FONTS / name), size)
    if variation:
        f.set_variation_by_name(variation)
    return f


def is_ar(text):
    return any("؀" <= c <= "ۿ" for c in text)


def wrap(draw, text, f, width):
    lines = []
    for para in text.split("\n"):
        cur = ""
        for w in para.split(" "):
            if not w:
                continue
            test = f"{cur} {w}".strip()
            if draw.textlength(test, font=f, direction="rtl" if is_ar(test) else None) <= width:
                cur = test
            else:
                if cur:
                    lines.append(cur)
                cur = w
        if cur:
            lines.append(cur)
    return lines


def fit(draw, text, name, width, max_h, start, minimum, spacing, variation=None):
    for size in range(start, minimum - 1, -2):
        f = font(name, size, variation)
        lines = wrap(draw, text, f, width)
        if len(lines) * size * spacing <= max_h:
            return f, lines, size * spacing
    f = font(name, minimum, variation)
    return f, wrap(draw, text, f, width), minimum * spacing


SAW = "\ufdfa"  # ﷺ, drawn with Amiri since the Latin font lacks it


def mixed(dr, cx, y, line, f, fill):
    """Draw a centred Latin line, rendering any ﷺ with the Arabic font."""
    parts = line.split(SAW)
    fa = font("Amiri-Regular.ttf", int(f.size * 0.9))
    widths = [dr.textlength(p, font=f) for p in parts]
    saw_w = dr.textlength(SAW, font=fa)
    total = sum(widths) + saw_w * (len(parts) - 1)
    x = cx - total / 2
    base = y + f.getmetrics()[0]
    for i, p in enumerate(parts):
        dr.text((x, base), p, font=f, fill=fill, anchor="ls")
        x += widths[i]
        if i < len(parts) - 1:
            dr.text((x, base), SAW, font=fa, fill=fill, anchor="ls")
            x += saw_w


def diamond(dr, cx, cy, r, fill):
    dr.polygon([(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)], fill=fill)


def divider(dr, cx, y, half, color):
    dr.line((cx - half, y, cx - 14, y), fill=color, width=2)
    dr.line((cx + 14, y, cx + half, y), fill=color, width=2)
    diamond(dr, cx, y, 7, color)
    diamond(dr, cx - half - 8, y, 3, color)
    diamond(dr, cx + half + 8, y, 3, color)


def spaced(dr, xy, text, f, fill, tracking):
    """Centered text with letter spacing."""
    widths = [dr.textlength(c, font=f) for c in text]
    total = sum(widths) + tracking * (len(text) - 1)
    x = xy[0] - total / 2
    for c, w in zip(text, widths):
        dr.text((x, xy[1]), c, font=f, fill=fill)
        x += w + tracking


# ---------------------------------------------------------------- image
def build_image(d, path):
    W, H = 1080, 1350  # 4:5 portrait
    icon = Image.open(ICON).convert("RGB")

    # paper background with a soft watercolour wash from the icon
    img = Image.new("RGB", (W, H), PAPER)
    # soft watercolour blobs in the icon's blue, plus a faint golden glow
    for (bx, by, br, col, a) in (
        (120, 140, 420, (168, 206, 236), 150),
        (980, 260, 360, (190, 220, 244), 130),
        (60, 1180, 460, (176, 212, 240), 140),
        (1000, 1250, 380, (160, 200, 234), 120),
        (540, 760, 300, (247, 222, 160), 70),
    ):
        layer = Image.new("RGB", (W, H), col)
        mask = Image.new("L", (W, H), 0)
        ImageDraw.Draw(mask).ellipse((bx - br, by - br, bx + br, by + br), fill=a)
        img.paste(layer, (0, 0), mask.filter(ImageFilter.GaussianBlur(br * 0.45)))
    dr = ImageDraw.Draw(img)

    # double frame with corner ornaments
    m = 42
    dr.rectangle((m, m, W - m, H - m), outline=GOLD, width=3)
    dr.rectangle((m + 12, m + 12, W - m - 12, H - m - 12), outline=GOLD, width=1)
    for cx, cy in ((m, m), (W - m, m), (m, H - m), (W - m, H - m)):
        diamond(dr, cx, cy, 13, PAPER)
        diamond(dr, cx, cy, 10, GOLD)

    cx = W / 2
    inner = W - 2 * m - 130

    # logo
    ls = 132
    logo = icon.resize((ls, ls), Image.LANCZOS)
    lm = Image.new("L", (ls * 4, ls * 4), 0)
    ImageDraw.Draw(lm).ellipse((0, 0, ls * 4, ls * 4), fill=255)
    lm = lm.resize((ls, ls), Image.LANCZOS)
    ly = m + 48
    dr.ellipse((cx - ls / 2 - 7, ly - 7, cx + ls / 2 + 7, ly + ls + 7), fill=PAPER, outline=GOLD, width=3)
    img.paste(logo, (int(cx - ls / 2), ly), lm)

    # chapter label + title
    y = ly + ls + 34
    spaced(dr, (cx, y), f"{d['chapter_no']}  ·  {d['chapter'].upper()}",
           font("Cormorant.ttf", 25, "SemiBold"), BLUE, 3)
    y += 46
    ft, tl, lh = fit(dr, d["title"].replace(" " + SAW, "\u00a0" + SAW), "Cormorant.ttf", inner, 120, 54, 38, 1.12, "Bold")
    for line in tl:
        mixed(dr, cx, y, line, ft, NAVY)
        y += lh
    y += 22
    divider(dr, cx, y, 150, GOLD)
    y += 40

    # footer band (drawn first so we know the space left)
    foot_top = H - m - 150

    # Arabic + English meaning share the middle space (Arabic gets more)
    avail = foot_top - y - 40
    ar_h = avail * 0.58
    fa, al, alh = fit(dr, d["arabic"], "Amiri-Bold.ttf", inner, ar_h, 76, 30, 1.78)
    meaning = d["meaning"].replace("\n\n", " ")
    me_h = avail - len(al) * alh - 60
    fm, ml, mlh = fit(dr, f"“{meaning}”", "Cormorant-Italic.ttf", inner + 20, me_h, 34, 22, 1.28, "Medium Italic")
    block = len(al) * alh + 60 + len(ml) * mlh
    y += max(0, (avail - block) / 2)
    for line in al:
        dr.text((cx, y), line, font=fa, fill=NAVY, anchor="ma", direction="rtl")
        y += alh
    y += 14
    dr.line((cx - 40, y + 10, cx + 40, y + 10), fill=SKY, width=3)
    y += 46
    for line in ml:
        mixed(dr, cx, y, line, fm, MUTED)
        y += mlh

    # footer: recitation pill + reference
    fy = foot_top + 30
    when = "Morning & Evening"
    if d.get("when"):
        ws = " ".join(d["when"]).lower()
        if "morning" in ws and "evening" not in ws:
            when = "Morning"
        elif "evening" in ws and "morning" not in ws:
            when = "Evening"
    pill = f"{d['count']}  ·  {when}" if d.get("count") else when
    fp = font("Cormorant.ttf", 30, "Bold")
    pw = dr.textlength(pill, font=fp) + 70
    dr.rounded_rectangle((cx - pw / 2, fy, cx + pw / 2, fy + 54), 27, fill=BLUE)
    dr.text((cx, fy + 27), pill, font=fp, fill=(255, 255, 255), anchor="mm")
    spaced(dr, (cx, fy + 76), f"HISN AL-MUSLIM  ·  {d['page'].upper()}",
           font("Cormorant.ttf", 22, "SemiBold"), MUTED, 3)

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
    test = "--test" in args
    preview = "--preview" in args
    manual = test or preview or "--force" in args
    duas = json.loads(DUAS.read_text(encoding="utf-8"))
    state = json.loads(STATE.read_text(encoding="utf-8"))
    now = datetime.now(TZ)

    if not manual:
        if now.hour < SEND_HOUR:
            print("Too early in Cairo; nothing to do.")
            return
        start = state.get("start_date")
        if start and now.date() < date.fromisoformat(start):
            print(f"Schedule starts on {start}.")
            return
        last = state.get("last_sent")
        if last and (now.date() - date.fromisoformat(last)).days < EVERY_DAYS:
            print(f"Not due yet (last sent {last}).")
            return

    pending = [d for d in duas if d["id"] >= state["next_id"]]
    chat = os.environ.get("TELEGRAM_CHAT_ID")
    if not pending:
        print("No more prepared supplications.")
        if chat and not preview:
            tg("sendMessage", {"chat_id": chat, "text":
               "⚠️ انتهت الأدعية المُجهّزة. افتح Claude ليُجهّز الدفعة التالية من حصن المسلم."})
        return

    d = pending[0]
    OUT.mkdir(exist_ok=True)
    img = OUT / f"dua-{d['id']}.jpg"
    build_image(d, img)
    text = build_text(d)
    (OUT / f"dua-{d['id']}.txt").write_text(text, encoding="utf-8")

    if preview:
        print(text)
        print(f"\nImage: {img}")
        return

    left = len(pending) - 1
    if test:
        tg("sendMessage", {"chat_id": chat, "text":
           "🧪 مسودة تجريبية فقط، ولن تُحسب في الجدول."})
    head = f"📝 مسودة اليوم — {d['title']}\nراجعها ثم انشرها في قناة الواتساب.\n(المتبقي بعدها: {left})"
    tg("sendPhoto", {"chat_id": chat, "caption": head}, {"photo": img})
    tg("sendMessage", {"chat_id": chat, "text": text, "disable_web_page_preview": "true"})
    if d.get("review"):
        tg("sendMessage", {"chat_id": chat, "text":
           f"⚠️ للمراجعة قبل النشر (هذه الرسالة لك وحدك):\n{d['review']}"})
    if left <= 3 and not test:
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
