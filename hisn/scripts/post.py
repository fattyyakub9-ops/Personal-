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
    out = [f"*✍️ {d['chapter_no']}. {d['chapter']}*", "", "📌 *Arabic:*", ""]
    out += [f"«{part}»." for part in d["arabic"].split("\n")]
    if d.get("quran"):
        # Quranic verses: Arabic only, no transliteration; meaning from the
        # King Fahd Complex English translation, never paraphrased.
        if d.get("meaning_source") != "King Fahd Complex":
            # never publish a self-made Quran meaning: leave a visible gap for the owner
            out += ["", "*Meaning:*", "", "⚠️ [ضع هنا ترجمة مجمع الملك فهد للآية]"]
        else:
            out += ["", "*Meaning:*", "", f"“{d['meaning']}”",
                    "_(Translation of the meanings: King Fahd Complex for the Printing of the Holy Qur’an)_"]
    else:
        out += ["", "*Transliteration:*", "", f"“{d['transliteration']}”", "",
                "*Meaning:*", "", f"“{d['meaning']}”"]
    if d.get("note"):
        out += ["", f"📝 {d['note']}"]
    if d.get("virtue"):
        out += ["", "*Virtue*", "", d["virtue"]]
    if d.get("when"):
        out += ["", "*When to recite:*", ""]
        for w in d["when"]:
            out += [f"* {w}", ""]
        out.pop()
    out += ["", f"📚 Reference: {d.get('book', 'Hisn al-Muslim')}, {d['page']}."]
    if d.get("takhrij"):  # takhrij quoted from the owner's source, no grading given
        out += [f"📖 {d['takhrij']}."]
    elif d.get("grade_short"):  # owner-verified grading, quoted in full
        g = d["grade"] if d["grade"].endswith((".", "”", ")")) else d["grade"] + "."
        g = g + "." if g.endswith(")") else g
        out += [f"📖 Narrated by {d['source']}.", f"⚖️ {g}"]
    elif d.get("source") or d.get("grade"):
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


def fit(draw, text, name, width, max_h, start, minimum, spacing, variation=None, no_widow=False):
    for size in range(start, minimum - 1, -2):
        f = font(name, size, variation)
        lines = wrap(draw, text, f, width)
        if no_widow and len(lines) > 1 and len(lines[-1].split()) < 3:
            continue  # avoid one or two words left alone on the last line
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
    widths = [dr.textlength(c, font=f, features=["lnum"]) for c in text]
    total = sum(widths) + tracking * (len(text) - 1)
    x = xy[0] - total / 2
    for c, w in zip(text, widths):
        dr.text((x, xy[1]), c, font=f, fill=fill, features=["lnum"])
        x += w + tracking


# ---------------------------------------------------------------- image
W, H = 1080, 1350  # 4:5 portrait

# Each style: colours for every element + how the background/frame is painted.
STYLES = {
    "classic": dict(  # paper, blue watercolour wash, double gold frame
        label=BLUE, title=NAVY, arabic=NAVY, meaning=MUTED, accent=GOLD,
        rule=SKY, pill=BLUE, pill_text=(255, 255, 255), ref=MUTED, ring=GOLD),
    "night": dict(  # deep navy, gold ornaments, ivory text
        label=(214, 182, 112), title=(246, 240, 226), arabic=(255, 252, 244),
        meaning=(196, 208, 224), accent=(214, 182, 112), rule=(214, 182, 112),
        pill=(214, 182, 112), pill_text=(18, 32, 56), ref=(170, 184, 204),
        ring=(214, 182, 112)),
    "card": dict(  # icon watercolour full-bleed, white rounded card
        label=BLUE, title=NAVY, arabic=NAVY, meaning=MUTED, accent=BLUE,
        rule=SKY, pill=NAVY, pill_text=(255, 255, 255), ref=MUTED,
        ring=(255, 255, 255)),
    "royal": dict(  # royal blue, geometric pattern, gold mihrab arch
        label=(222, 190, 120), title=(250, 246, 236), arabic=(255, 253, 246),
        meaning=(210, 224, 242), accent=(212, 178, 106), rule=(212, 178, 106),
        pill=(212, 178, 106), pill_text=(14, 44, 92), ref=(184, 202, 228),
        ring=(212, 178, 106)),
    "serene": dict(  # night's gold ornaments, in light blue, on a card
        label=(176, 136, 62), title=NAVY, arabic=NAVY, meaning=(52, 72, 98),
        accent=(196, 158, 84), rule=(196, 158, 84), pill=(196, 158, 84),
        pill_text=(255, 255, 255), ref=(70, 94, 124), ring=(196, 158, 84)),
    "minimal": dict(  # clean white, blue header band, no frame
        label=(220, 234, 248), title=(255, 255, 255), arabic=NAVY, meaning=MUTED,
        accent=BLUE, rule=BLUE, pill=(232, 241, 250), pill_text=NAVY, ref=MUTED,
        ring=(255, 255, 255)),
}


# the "night" layout in different blues: style -> (edge colour, centre glow)
NIGHT_BLUES = {
    "night": ((16, 30, 54), (34, 64, 104)),
    "blue1": ((14, 48, 104), (40, 96, 170)),    # royal blue
    "blue2": ((10, 38, 82), (26, 78, 150)),     # sapphire
    "blue3": ((20, 62, 110), (52, 112, 168)),   # ocean blue
}


def blobs(img, spec):
    for (bx, by, br, col, a) in spec:
        layer = Image.new("RGB", (W, H), col)
        mask = Image.new("L", (W, H), 0)
        ImageDraw.Draw(mask).ellipse((bx - br, by - br, bx + br, by + br), fill=a)
        img.paste(layer, (0, 0), mask.filter(ImageFilter.GaussianBlur(br * 0.45)))


def frame(dr, m, color, bg):
    dr.rectangle((m, m, W - m, H - m), outline=color, width=3)
    dr.rectangle((m + 12, m + 12, W - m - 12, H - m - 12), outline=color, width=1)
    for x, y in ((m, m), (W - m, m), (m, H - m), (W - m, H - m)):
        diamond(dr, x, y, 13, bg)
        diamond(dr, x, y, 10, color)


ROYAL_GOLD = (212, 178, 106)


def star8(dr, x, y, r, fill=None, outline=None, width=1):
    """Eight-pointed star (two overlapping squares), a classic Islamic motif."""
    import math
    for rot in (0, 45):
        pts = [(x + r * math.cos(math.radians(a + rot)), y + r * math.sin(math.radians(a + rot)))
               for a in (0, 90, 180, 270)]
        dr.polygon(pts, fill=fill, outline=outline, width=width)


def geometric(img, step=96, alpha=15):
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    for gy in range(-step, H + step, step):
        for gx in range(-step, W + step, step):
            off = step / 2 if (gy // step) % 2 else 0
            star8(ld, gx + off, gy, step * 0.36, outline=(255, 255, 255, alpha), width=2)
            ld.ellipse((gx + off - 4, gy - 4, gx + off + 4, gy + 4), fill=(255, 255, 255, alpha))
    img.paste(layer, (0, 0), layer)


def arch_points(L, R, top, bottom):
    """Pointed (mihrab) arch outline as a polygon."""
    cx, spring = (L + R) / 2, top + (R - L) * 0.34

    def bez(p0, p1, p2, p3, n=40):
        return [((1 - t) ** 3 * p0[0] + 3 * (1 - t) ** 2 * t * p1[0] + 3 * (1 - t) * t ** 2 * p2[0] + t ** 3 * p3[0],
                 (1 - t) ** 3 * p0[1] + 3 * (1 - t) ** 2 * t * p1[1] + 3 * (1 - t) * t ** 2 * p2[1] + t ** 3 * p3[1])
                for t in (i / n for i in range(n + 1))]
    h = spring - top
    left = bez((L, spring), (L, spring - h * 0.62), (cx - (cx - L) * 0.32, top + h * 0.22), (cx, top))
    right = [(2 * cx - x, y) for x, y in reversed(left)]
    return [(L, bottom)] + left + right + [(R, bottom)], spring


def background(style, icon):
    """Return (image, top_y_for_logo, side_margin, bottom_margin)."""
    if style in NIGHT_BLUES:
        base, glow = NIGHT_BLUES[style]
        img = Image.new("RGB", (W, H), base)
        blobs(img, ((540, 620, 560, glow, 210), (540, 640, 260, (92, 78, 52), 45)))
        frame(ImageDraw.Draw(img), 42, STYLES["night"]["accent"], base)
        return img, 90, 42, 42
    if style == "royal":
        img = Image.new("RGB", (W, H), (12, 42, 88))
        top, bot = (16, 56, 112), (8, 32, 70)
        grad = Image.new("RGB", (1, H))
        for yy in range(H):
            t = yy / H
            grad.putpixel((0, yy), tuple(int(top[i] + (bot[i] - top[i]) * t) for i in range(3)))
        img = grad.resize((W, H))
        blobs(img, ((540, 700, 560, (38, 94, 166), 170), (540, 700, 260, (70, 120, 180), 70)))
        geometric(img)
        # vignette
        vig = Image.new("L", (W, H), 0)
        ImageDraw.Draw(vig).rectangle((0, 0, W, H), fill=120)
        ImageDraw.Draw(vig).ellipse((-120, -60, W + 120, H + 60), fill=0)
        img.paste((6, 22, 52), (0, 0), vig.filter(ImageFilter.GaussianBlur(120)))
        dr = ImageDraw.Draw(img)
        m, g = 40, ROYAL_GOLD
        dr.rectangle((m, m, W - m, H - m), outline=g, width=3)
        dr.rectangle((m + 10, m + 10, W - m - 10, H - m - 10), outline=g, width=1)
        for x, y in ((m, m), (W - m, m), (m, H - m), (W - m, H - m)):
            star8(dr, x, y, 22, fill=(10, 36, 78))
            star8(dr, x, y, 18, fill=g)
            star8(dr, x, y, 8, fill=(10, 36, 78))
        return img, 82, m, m
    if style == "serene":
        img = Image.new("RGB", (W, H), (126, 178, 224))
        blobs(img, (
            (100, 100, 460, (78, 140, 204), 210), (1000, 1250, 480, (74, 132, 198), 210),
            (980, 120, 360, (176, 214, 242), 200), (80, 1250, 380, (184, 220, 244), 200),
        ))
        m = 62
        shadow = Image.new("L", (W, H), 0)
        ImageDraw.Draw(shadow).rounded_rectangle((m, m + 12, W - m, H - m + 12), 44, fill=110)
        img.paste((20, 50, 90), (0, 0), shadow.filter(ImageFilter.GaussianBlur(22)))
        card = Image.new("L", (W, H), 0)
        ImageDraw.Draw(card).rounded_rectangle((m, m, W - m, H - m), 44, fill=255)
        face = Image.new("RGB", (W, H), (232, 243, 252))
        blobs(face, ((540, 640, 520, (246, 250, 254), 230), (540, 660, 240, (250, 240, 214), 110)))
        img.paste(face, (0, 0), card)
        dr = ImageDraw.Draw(img)
        g, f = 24, (196, 158, 84)
        dr.rounded_rectangle((m + g, m + g, W - m - g, H - m - g), 26, outline=f, width=3)
        dr.rounded_rectangle((m + g + 11, m + g + 11, W - m - g - 11, H - m - g - 11), 18, outline=f, width=1)
        for x, y in ((W / 2, m + g), (W / 2, H - m - g)):
            diamond(dr, x, y, 14, (232, 243, 252))
            diamond(dr, x, y, 10, f)
        return img, 116, m + g, m + g
    if style == "card":
        img = Image.new("RGB", (W, H), (120, 172, 220))
        blobs(img, (
            (100, 100, 460, (70, 132, 196), 220), (1000, 1250, 480, (66, 124, 190), 220),
            (980, 120, 360, (168, 208, 240), 200), (80, 1250, 380, (176, 214, 242), 200),
            (540, 675, 420, (238, 214, 150), 90),
        ))
        m = 70
        shadow = Image.new("L", (W, H), 0)
        ImageDraw.Draw(shadow).rounded_rectangle((m, m + 12, W - m, H - m + 12), 44, fill=110)
        img.paste((20, 50, 90), (0, 0), shadow.filter(ImageFilter.GaussianBlur(22)))
        card = Image.new("L", (W, H), 0)
        ImageDraw.Draw(card).rounded_rectangle((m, m, W - m, H - m), 44, fill=250)
        img.paste((255, 255, 255), (0, 0), card)
        return img, 108, m, m
    if style == "minimal":
        img = Image.new("RGB", (W, H), (255, 255, 255))
        dr = ImageDraw.Draw(img)
        dr.rectangle((0, 0, W, 470), fill=BLUE)
        blobs(img, ((900, 80, 300, (96, 156, 210), 160), (120, 420, 260, (48, 108, 168), 120)))
        dr = ImageDraw.Draw(img)
        dr.rectangle((0, 470, W, H), fill=(255, 255, 255))
        dr.rectangle((0, H - 14, W, H), fill=BLUE)
        return img, 70, 0, 14
    # classic
    img = Image.new("RGB", (W, H), PAPER)
    blobs(img, (
        (120, 140, 420, (168, 206, 236), 150),
        (980, 260, 360, (190, 220, 244), 130),
        (60, 1180, 460, (176, 212, 240), 140),
        (1000, 1250, 380, (160, 200, 234), 120),
        (540, 760, 300, (247, 222, 160), 70),
    ))
    frame(ImageDraw.Draw(img), 42, GOLD, PAPER)
    return img, 90, 42, 42


def build_emerald(d, path):
    """The channel's brand template: ivory, emerald and gold (see brand.py)."""
    import brand as B
    var = d["id"] % 3  # small per-post variation in the background
    img = Image.new("RGB", (W, H), B.IVORY)

    # warm paper edges
    edge = Image.new("L", (W, H), 255)
    ImageDraw.Draw(edge).ellipse((-140, -100, W + 140, H + 100), fill=0)
    img.paste(B.CREAM, (0, 0), edge.filter(ImageFilter.GaussianBlur(160)))

    # geometric lattice, faded out behind the text
    lat = B.girih((W, H), (120, 132, 108)[var], B.GOLD, 30, width=2, phase=(0, 0.5, 0.25)[var])
    clear = Image.new("L", (W, H), 255)
    ImageDraw.Draw(clear).rounded_rectangle((120, 330, W - 120, H - 210), 160, fill=0)
    clear = clear.filter(ImageFilter.GaussianBlur(70))
    lat.putalpha(Image.composite(lat.getchannel("A"), Image.new("L", (W, H), 0), clear))
    img.paste(lat, (0, 0), lat)

    dr = ImageDraw.Draw(img)
    # emerald frame with gold rules and corner arabesques
    m = 30
    dr.rectangle((m, m, W - m, H - m), outline=B.EMERALD, width=16)
    dr.rectangle((m + 24, m + 24, W - m - 24, H - m - 24), outline=B.GOLD, width=3)
    dr.rectangle((m + 32, m + 32, W - m - 32, H - m - 32), outline=B.GOLD, width=1)
    k = m + 24
    for x, y, sx, sy in ((k, k, 1, 1), (W - k, k, -1, 1), (k, H - k, 1, -1), (W - k, H - k, -1, -1)):
        B.corner(dr, x, y, sx, sy, B.GOLD, 96)
    for x, y in ((m + 8, m + 8), (W - m - 8, m + 8), (m + 8, H - m - 8), (W - m - 8, H - m - 8)):
        B.star8(dr, x, y, 16, fill=B.GOLD)
        B.star8(dr, x, y, 6, fill=B.EMERALD)

    cx = W / 2
    # logo medallion
    ls = 178
    logo = Image.open(B.ASSETS / "logo.png").convert("RGB").resize((ls, ls), Image.LANCZOS)
    mk = Image.new("L", (ls * 4, ls * 4), 0)
    ImageDraw.Draw(mk).ellipse((0, 0, ls * 4, ls * 4), fill=255)
    mk = mk.resize((ls, ls), Image.LANCZOS)
    ly = 92
    dr.ellipse((cx - ls / 2 - 9, ly - 9, cx + ls / 2 + 9, ly + ls + 9), fill=B.IVORY, outline=B.GOLD, width=3)
    img.paste(logo, (int(cx - ls / 2), ly), mk)

    y = ly + ls + 30
    spaced(dr, (cx, y), f"{d['chapter_no']}  ·  {d['chapter'].upper()}",
           font("Cormorant.ttf", 24, "Bold"), B.GOLD, 3)
    y += 42
    ft, tl, lh = fit(dr, d["title"].replace(" " + SAW, "\u00a0" + SAW), "Cormorant.ttf",
                     W - 300, 120, 52, 36, 1.12, "Bold")
    for line in tl:
        mixed(dr, cx, y, line, ft, B.EMERALD)
        y += lh
    y += 24
    B.divider(dr, cx, y, 170, B.GOLD, B.IVORY)
    y += 44

    foot_top = H - m - 196
    inner = W - 2 * 130
    avail = foot_top - y - 30
    fa, al, alh = fit(dr, d["arabic"], "Amiri-Bold.ttf", inner, avail * 0.6, 74, 30, 1.8)
    meaning = d["meaning"].replace("\n\n", " ")
    me_h = avail - len(al) * alh - 64
    fm, ml, mlh = fit(dr, f"“{meaning}”", "Cormorant-Italic.ttf", inner + 30, me_h,
                      33, 22, 1.3, "Medium Italic")
    block = len(al) * alh + 64 + len(ml) * mlh
    y += max(0, (avail - block) / 2)
    for line in al:
        dr.text((cx, y), line, font=fa, fill=B.INK, anchor="ma", direction="rtl")
        y += alh
    y += 18
    dr.line((cx - 60, y + 10, cx - 14, y + 10), fill=B.GOLD, width=2)
    dr.line((cx + 14, y + 10, cx + 60, y + 10), fill=B.GOLD, width=2)
    B.star8(dr, cx, y + 10, 7, fill=B.GOLD)
    y += 46
    for line in ml:
        mixed(dr, cx, y, line, fm, B.WARM_GREY)
        y += mlh

    # footer
    fy = foot_top + 40
    when = "Morning & Evening"
    ws = " ".join(d.get("when", [])).lower()
    if "morning" in ws and "evening" not in ws:
        when = "Morning"
    elif "evening" in ws and "morning" not in ws:
        when = "Evening"
    pill = f"{d['count']}  ·  {when}" if d.get("count") else when
    fp = font("Cormorant.ttf", 30, "Bold")
    pw = dr.textlength(pill, font=fp) + 80
    dr.rounded_rectangle((cx - pw / 2, fy, cx + pw / 2, fy + 56), 28, fill=B.EMERALD, outline=B.GOLD, width=2)
    dr.text((cx, fy + 28), pill, font=fp, fill=B.GOLD_LIGHT, anchor="mm")
    spaced(dr, (cx, fy + 80), f"HISN AL-MUSLIM  ·  {d['page'].upper()}",
           font("Cormorant.ttf", 22, "Bold"), B.WARM_GREY, 3)
    img.save(path, quality=95)


def build_serene_pro(d, path, highlight=None, credit=None):
    """highlight: set of Arabic word indexes to shade (for the recitation video)."""
    """Refined light-blue card: the owner's chosen look, polished."""
    import brand as B
    G, GL, GD = (194, 156, 82), (226, 196, 132), (160, 124, 58)
    NAV, TXT = (20, 40, 70), (34, 52, 80)
    var = d["id"] % 3

    # diagonal blue gradient background
    a, b = (64, 124, 196), (156, 200, 238)
    grad = Image.new("RGB", (W + H, 1))
    for i in range(W + H):
        t = i / (W + H)
        grad.putpixel((i, 0), tuple(int(a[k] + (b[k] - a[k]) * (1 - abs(2 * t - 1))) for k in range(3)))
    img = Image.new("RGB", (W, H))
    for y in range(H):
        img.paste(grad.crop((y, 0, y + W, 1)), (0, y))
    lat = B.girih((W, H), (118, 128, 108)[var], (255, 255, 255), 26, width=2, phase=(0, .5, .25)[var])
    img.paste(lat, (0, 0), lat)

    # card with layered soft shadow
    m = 60
    for blur, alpha, dy in ((40, 90, 26), (12, 60, 8)):
        sh = Image.new("L", (W, H), 0)
        ImageDraw.Draw(sh).rounded_rectangle((m, m + dy, W - m, H - m + dy), 46, fill=alpha)
        img.paste((16, 44, 86), (0, 0), sh.filter(ImageFilter.GaussianBlur(blur)))
    card = Image.new("L", (W, H), 0)
    ImageDraw.Draw(card).rounded_rectangle((m, m, W - m, H - m), 46, fill=255)
    face = Image.new("RGB", (W, H), (236, 244, 252))
    blobs(face, ((540, 700, 560, (250, 252, 255), 255), (540, 640, 250, (253, 246, 228), 120)))
    flat = B.girih((W, H), 150, (150, 180, 214), 18, width=1, phase=0.5)
    clear = Image.new("L", (W, H), 255)
    ImageDraw.Draw(clear).rounded_rectangle((150, 300, W - 150, H - 240), 180, fill=0)
    flat.putalpha(Image.composite(flat.getchannel("A"), Image.new("L", (W, H), 0), clear.filter(ImageFilter.GaussianBlur(60))))
    face.paste(flat, (0, 0), flat)
    img.paste(face, (0, 0), card)
    dr = ImageDraw.Draw(img)

    # gold double frame with ornaments
    g = 24
    x0, y0, x1, y1 = m + g, m + g, W - m - g, H - m - g
    dr.rounded_rectangle((x0, y0, x1, y1), 26, outline=G, width=3)
    dr.rounded_rectangle((x0 + 11, y0 + 11, x1 - 11, y1 - 11), 18, outline=GL, width=1)
    for x, y, sx, sy in ((x0 + 11, y0 + 11, 1, 1), (x1 - 11, y0 + 11, -1, 1),
                         (x0 + 11, y1 - 11, 1, -1), (x1 - 11, y1 - 11, -1, -1)):
        B.corner(dr, x, y, sx, sy, GL, 70)
    face_col = (238, 245, 252)
    for yy in (y0, y1):
        dr.rectangle((W / 2 - 46, yy - 4, W / 2 + 46, yy + 4), fill=face_col)
        B.rosette(dr, W / 2, yy, 22, G, face_col)
        for sxx in (-1, 1):
            B.star8(dr, W / 2 + sxx * 36, yy, 5, fill=G)

    cx = W / 2
    # logo with double ring + soft shadow
    ls, ly = 150, y0 + 52
    sh = Image.new("L", (W, H), 0)
    ImageDraw.Draw(sh).ellipse((cx - ls / 2 - 10, ly - 4, cx + ls / 2 + 10, ly + ls + 16), fill=90)
    img.paste((60, 90, 130), (0, 0), sh.filter(ImageFilter.GaussianBlur(12)))
    dr.ellipse((cx - ls / 2 - 12, ly - 12, cx + ls / 2 + 12, ly + ls + 12), fill=(255, 255, 255), outline=G, width=3)
    dr.ellipse((cx - ls / 2 - 5, ly - 5, cx + ls / 2 + 5, ly + ls + 5), outline=GL, width=1)
    logo = Image.open(ICON).convert("RGB").resize((ls, ls), Image.LANCZOS)
    mk = Image.new("L", (ls * 4, ls * 4), 0)
    ImageDraw.Draw(mk).ellipse((0, 0, ls * 4, ls * 4), fill=255)
    img.paste(logo, (int(cx - ls / 2), ly), mk.resize((ls, ls), Image.LANCZOS))

    # heading: chapter number and name (as in the channel's posts)
    y = ly + ls + 40
    head = f"{d['chapter_no']}. {d['chapter']}"
    ft, tl, lh = fit(dr, head, "Cormorant.ttf", W - 330, 58, 50, 30, 1.12, "Bold")
    for i, line in enumerate(tl):
        dr.text((cx, y), line, font=ft, fill=NAV, anchor="ma", features=["lnum"])
        if i == len(tl) - 1:
            lw_ = dr.textlength(line, font=ft, features=["lnum"])
            for sxx in (-1, 1):
                B.star8(dr, cx + sxx * (lw_ / 2 + 28), y + ft.size * 0.55, 7, fill=G)
        y += lh
    y += 26
    B.divider(dr, cx, y, 150, G, face_col)
    y += 48

    foot_top = y1 - (250 if d.get("grade_short") else 196)
    inner = W - 2 * 150
    avail = foot_top - y - 24
    fa, al, alh = fit(dr, d["arabic"], "Amiri-Bold.ttf", inner + 20, avail * 0.54, 68, 34, 1.85, no_widow=True)
    meaning = d["meaning"].replace("\n\n", " ")
    me_h = avail - len(al) * alh - 70
    fm, ml, mlh = fit(dr, f"“{meaning}”", "Cormorant-Italic.ttf", inner + 40, me_h - 10, 42, 24, 1.3, "SemiBold Italic", no_widow=True)
    block = len(al) * alh + 70 + len(ml) * mlh
    y += max(0, (avail - block) / 2)
    widx = 0
    space = dr.textlength(" ", font=fa, direction="rtl")
    for line in al:
        words = line.split(" ")
        if highlight:
            # words run right-to-left from the right edge of the centred line
            xr = cx + dr.textlength(line, font=fa, direction="rtl") / 2
            boxes = []
            for k, w in enumerate(words):
                ww = dr.textlength(w, font=fa, direction="rtl")
                if widx + k in highlight:
                    boxes.append((xr - ww, xr))
                xr -= ww + space
            if boxes:
                x0b, x1b = min(b[0] for b in boxes), max(b[1] for b in boxes)
                hl = Image.new("L", (W, H), 0)
                ImageDraw.Draw(hl).rounded_rectangle(
                    (x0b - 14, y + fa.size * 0.12, x1b + 14, y + fa.size * 1.5), 18, fill=255)
                img.paste((252, 232, 178), (0, 0), hl.filter(ImageFilter.GaussianBlur(3)))
                dr = ImageDraw.Draw(img)
        dr.text((cx, y), line, font=fa, fill=NAV, anchor="ma", direction="rtl")
        widx += len(words)
        y += alh
    y += 20
    dr.line((cx - 70, y + 12, cx - 16, y + 12), fill=G, width=2)
    dr.line((cx + 16, y + 12, cx + 70, y + 12), fill=G, width=2)
    B.star8(dr, cx, y + 12, 8, fill=G)
    y += 50
    for line in ml:
        mixed(dr, cx, y, line, fm, TXT)
        y += mlh

    # footer: gilded label + reference
    fy = foot_top + 40
    ws = " ".join(d.get("when", [])).lower()
    when = "Morning" if ("morning" in ws and "evening" not in ws) else \
           "Evening" if ("evening" in ws and "morning" not in ws) else "Morning & Evening"
    pill = f"{d['count']}  ·  {when}" if d.get("count") else when
    fp = font("Cormorant.ttf", 32, "Bold")
    pw = dr.textlength(pill, font=fp, features=["lnum"]) + 84
    pg = Image.new("RGB", (int(pw), 56))
    for yy in range(56):
        t = yy / 55
        pg.paste(tuple(int(GL[k] + (GD[k] - GL[k]) * t) for k in range(3)), (0, yy, int(pw), yy + 1))
    pm = Image.new("L", pg.size, 0)
    ImageDraw.Draw(pm).rounded_rectangle((0, 0, pg.width - 1, 55), 28, fill=255)
    img.paste(pg, (int(cx - pw / 2), int(fy)), pm)
    dr.rounded_rectangle((cx - pw / 2 + 4, fy + 4, cx + pw / 2 - 4, fy + 52), 24, outline=(250, 236, 200), width=1)
    dr.text((cx, fy + 29), pill, font=fp, fill=(255, 255, 255), anchor="mm", features=["lnum"])
    spaced(dr, (cx, fy + 74), f"{d.get('book_short', 'HISN AL-MUSLIM')}  ·  {d['page'].upper()}",
           font("Cormorant.ttf", 24, "Bold"), (80, 98, 124), 3)
    if credit:
        fc = font("Cormorant-Italic.ttf", 27, "SemiBold Italic")
        dr.text((cx, foot_top - 6), credit, font=fc, fill=GD, anchor="ma")
    if d.get("grade_short"):
        fg, gl, glh = fit(dr, d["grade_short"], "Cormorant-Italic.ttf", W - 2 * (m + g) - 150, 78,
                          25, 20, 1.2, "SemiBold Italic")
        for i, line in enumerate(gl):
            dr.text((cx, fy + 118 + i * glh), line, font=fg, fill=GD, anchor="ma", features=["lnum"])
    img.save(path, quality=95)


def build_image(d, path, style="classic"):
    if style == "serene_pro":
        return build_serene_pro(d, path)
    if style == "emerald":
        return build_emerald(d, path)
    c = STYLES["night"] if style in NIGHT_BLUES else STYLES[style]
    icon = Image.open(ICON).convert("RGB")
    img, ly, m, mb = background(style, icon)
    dr = ImageDraw.Draw(img)
    cx = W / 2
    inner = W - 2 * max(m, 42) - 130

    # logo
    ls = 132
    logo = icon.resize((ls, ls), Image.LANCZOS)
    lm = Image.new("L", (ls * 4, ls * 4), 0)
    ImageDraw.Draw(lm).ellipse((0, 0, ls * 4, ls * 4), fill=255)
    lm = lm.resize((ls, ls), Image.LANCZOS)
    dr.ellipse((cx - ls / 2 - 7, ly - 7, cx + ls / 2 + 7, ly + ls + 7), fill=c["ring"], outline=c["ring"], width=3)
    img.paste(logo, (int(cx - ls / 2), ly), lm)

    # chapter label + title
    y = ly + ls + 34
    spaced(dr, (cx, y), f"{d['chapter_no']}  ·  {d['chapter'].upper()}",
           font("Cormorant.ttf", 25, "SemiBold"), c["label"], 3)
    y += 46
    ft, tl, lh = fit(dr, d["title"].replace(" " + SAW, "\u00a0" + SAW), "Cormorant.ttf",
                     inner, 120, 54, 38, 1.12, "Bold")
    for line in tl:
        mixed(dr, cx, y, line, ft, c["title"])
        y += lh
    if style == "minimal":
        y = max(y, 470) + 50
    elif style == "royal":
        y += 16
    else:
        y += 22
        divider(dr, cx, y, 150, c["accent"])
        y += 40

    foot_top = H - mb - 150

    if style == "royal":
        L, R = 108, W - 108
        pts, spring = arch_points(L, R, y, foot_top - 6)
        glow = Image.new("L", (W, H), 0)
        ImageDraw.Draw(glow).polygon(pts, fill=150)
        img.paste((212, 178, 106), (0, 0), glow.filter(ImageFilter.GaussianBlur(26)).point(lambda v: v // 5))
        shade = Image.new("L", (W, H), 0)
        ImageDraw.Draw(shade).polygon(pts, fill=215)
        niche = Image.new("RGB", (W, H), (8, 30, 68))
        blobs(niche, ((540, 760, 420, (22, 62, 122), 200),))
        img.paste(niche, (0, 0), shade)
        dr = ImageDraw.Draw(img)
        dr.polygon(pts, outline=ROYAL_GOLD, width=3)
        inset, _ = arch_points(L + 14, R - 14, y + 20, foot_top - 20)
        dr.line(inset + [inset[0]], fill=ROYAL_GOLD, width=1)
        star8(dr, W / 2, y + 66, 15, fill=ROYAL_GOLD)
        star8(dr, W / 2, y + 66, 6, fill=(10, 36, 80))
        y = y + (R - L) * 0.22
        inner = R - L - 110
        foot_top -= 10

    # Arabic + English meaning share the middle space (Arabic gets more)
    avail = foot_top - y - 40
    fa, al, alh = fit(dr, d["arabic"], "Amiri-Bold.ttf", inner, avail * 0.58, 76, 30, 1.78)
    meaning = d["meaning"].replace("\n\n", " ")
    me_h = avail - len(al) * alh - 60
    fm, ml, mlh = fit(dr, f"“{meaning}”", "Cormorant-Italic.ttf", inner + 20, me_h,
                      34, 22, 1.28, "Medium Italic")
    block = len(al) * alh + 60 + len(ml) * mlh
    y += max(0, (avail - block) / 2)
    for line in al:
        dr.text((cx, y), line, font=fa, fill=c["arabic"], anchor="ma", direction="rtl")
        y += alh
    y += 14
    if style == "minimal":
        diamond(dr, cx, y + 10, 6, c["rule"])
    else:
        dr.line((cx - 40, y + 10, cx + 40, y + 10), fill=c["rule"], width=3)
    y += 46
    for line in ml:
        mixed(dr, cx, y, line, fm, c["meaning"])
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
    dr.rounded_rectangle((cx - pw / 2, fy, cx + pw / 2, fy + 54), 27, fill=c["pill"])
    dr.text((cx, fy + 27), pill, font=fp, fill=c["pill_text"], anchor="mm")
    spaced(dr, (cx, fy + 76), f"HISN AL-MUSLIM  ·  {d['page'].upper()}",
           font("Cormorant.ttf", 22, "SemiBold"), c["ref"], 3)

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
def next_due(state):
    last = state.get("last_sent")
    if last:
        return date.fromordinal(date.fromisoformat(last).toordinal() + EVERY_DAYS)
    return date.fromisoformat(state["start_date"]) if state.get("start_date") else None


def remind_weak(state, pending, now, chat, force=False):
    """The day before a weak hadith is due, tell the owner so they can check it."""
    if not pending or not pending[0].get("weak"):
        return
    d, due = pending[0], next_due(state)
    if not force and (due is None or (due - now.date()).days != 1 or state.get("warned_for") == d["id"]):
        return
    tg("sendMessage", {"chat_id": chat, "text":
       f"⛔ تنبيه مسبق: مسودة الغد (الذكر رقم {d['id']}) في حديثه ضعف.\n"
       f"{d.get('review', '')}\n\n"
       "ابحث عنه اليوم، وإن ثبت ضعفه فأخبر Claude ليحذفه من القائمة."})
    state["warned_for"] = d["id"]
    STATE.write_text(json.dumps(state, indent=2) + "\n", encoding="utf-8")
    print(f"Warned about dua {d['id']}.")


def main():
    args = set(sys.argv[1:])
    test = "--test" in args
    preview = "--preview" in args
    manual = test or preview or "--force" in args
    duas = json.loads(DUAS.read_text(encoding="utf-8"))
    state = json.loads(STATE.read_text(encoding="utf-8"))
    now = datetime.now(TZ)

    chat = os.environ.get("TELEGRAM_CHAT_ID")
    pending = [d for d in duas if d["id"] >= state["next_id"]]
    if "--remind" in args or (not manual and now.hour >= SEND_HOUR):
        remind_weak(state, pending, now, chat, force="--remind" in args)
        if "--remind" in args:
            return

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

    if not pending:
        print("No more prepared supplications.")
        if chat and not preview:
            tg("sendMessage", {"chat_id": chat, "text":
               "⚠️ انتهت الأدعية المُجهّزة. افتح Claude ليُجهّز الدفعة التالية من حصن المسلم."})
        return

    d = pending[0]
    OUT.mkdir(exist_ok=True)
    img = OUT / f"dua-{d['id']}.jpg"
    build_image(d, img, state.get("style", "classic"))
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
    head = f"📝 مسودة اليوم — الذكر رقم {d['id']} من {len(duas)}\nراجعها ثم انشرها في قناة الواتساب.\n(المتبقي بعدها: {left})"
    if d.get("weak"):
        tg("sendMessage", {"chat_id": chat, "text":
           "⛔ تنبيه قبل النشر: في حديث هذا الذكر ضعف.\n"
           f"{d.get('review', '')}\n\n"
           "لا تنشره حتى تتحقق منه (مثلاً على dorar.net)."})
    tg("sendPhoto", {"chat_id": chat, "caption": head}, {"photo": img})
    tg("sendMessage", {"chat_id": chat, "text": text, "disable_web_page_preview": "true"})
    if d.get("review") and not d.get("weak"):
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
