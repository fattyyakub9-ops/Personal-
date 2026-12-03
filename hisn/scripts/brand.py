"""Visual identity for the adhkar channel: palette, ornaments and the logo.

Run directly to (re)build the logo files:
  python brand.py   ->  assets/logo.png (1080x1080) + assets/logo-small.png preview
"""
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / "fonts"
ASSETS = ROOT / "assets"

# ---------------------------------------------------------------- palette
EMERALD = (12, 78, 62)
EMERALD_DEEP = (6, 48, 39)
EMERALD_SOFT = (26, 110, 88)
GOLD = (196, 160, 86)
GOLD_LIGHT = (232, 204, 140)
IVORY = (249, 244, 232)
CREAM = (240, 231, 210)
INK = (12, 52, 42)          # Arabic text on ivory
WARM_GREY = (96, 86, 68)    # English text on ivory

LOGO_MOTTO_AR = "أَدِّ مَا عَلَيْكَ"
LOGO_MOTTO_EN = "DO YOUR PART  ·  AND YOU ARE SAFE"
LOGO_SUB_EN = "DAILY ADHKAR"


def font(name, size, variation=None):
    f = ImageFont.truetype(str(FONTS / name), size)
    if variation:
        f.set_variation_by_name(variation)
    return f


# ---------------------------------------------------------------- ornaments
def star8(dr, x, y, r, fill=None, outline=None, width=1, rot=0):
    """Eight-pointed star (Rub el Hizb): two overlapping squares."""
    for extra in (0, 45):
        pts = [(x + r * math.cos(math.radians(a + rot + extra)),
                y + r * math.sin(math.radians(a + rot + extra))) for a in (0, 90, 180, 270)]
        dr.polygon(pts, fill=fill, outline=outline, width=width)


def star8_outline(r, x, y, rot=22.5):
    """Outer contour of the 8-pointed star as a single 16-point polygon."""
    pts = []
    inner = r * math.cos(math.radians(45)) / math.cos(math.radians(22.5))
    for i in range(16):
        a = math.radians(rot + i * 22.5)
        rr = r if i % 2 == 0 else inner
        pts.append((x + rr * math.cos(a), y + rr * math.sin(a)))
    return pts


def girih(size, step, color, alpha, width=2, phase=0.0):
    """Tileable Islamic geometric lattice (8-fold stars joined by lines), RGBA."""
    W, H = size
    layer = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = color + (alpha,)
    off = phase * step
    for gy in range(-2, H // step + 3):
        for gx in range(-2, W // step + 3):
            x, y = gx * step + off, gy * step + off
            d.polygon(star8_outline(step * 0.34, x, y), outline=c, width=width)
            # join each star to its neighbours with an octagon rosette
            d.regular_polygon((x + step / 2, y + step / 2, step * 0.16), 8, rotation=22.5, outline=c, width=width)
            # small diamonds on the edges link stars into a continuous lattice
            for mx, my in ((x + step / 2, y), (x, y + step / 2)):
                d.regular_polygon((mx, my, step * 0.07), 4, rotation=45, outline=c, width=width)
    return layer


def rosette(dr, x, y, r, gold, bg):
    """Layered gold rosette used as a centre ornament."""
    star8(dr, x, y, r, fill=gold)
    star8(dr, x, y, r * 0.72, fill=bg)
    star8(dr, x, y, r * 0.5, fill=gold, rot=22.5)
    dr.ellipse((x - r * 0.16, y - r * 0.16, x + r * 0.16, y + r * 0.16), fill=bg)


def divider(dr, cx, y, half, gold, bg):
    dr.line((cx - half, y, cx - 26, y), fill=gold, width=2)
    dr.line((cx + 26, y, cx + half, y), fill=gold, width=2)
    for s in (-1, 1):
        dr.ellipse((cx + s * (half + 8) - 3, y - 3, cx + s * (half + 8) + 3, y + 3), fill=gold)
    rosette(dr, cx, y, 18, gold, bg)


def corner(dr, x, y, sx, sy, gold, size=120):
    """Corner arabesque: nested arcs and a small star, mirrored per corner."""
    for k, r in enumerate((size, size * 0.72, size * 0.46)):
        box = (x - r, y - r, x + r, y + r)
        start = {(1, 1): 0, (-1, 1): 90, (-1, -1): 180, (1, -1): 270}[(sx, sy)]
        dr.arc(box, start, start + 90, fill=gold, width=3 if k == 0 else 2)
    star8(dr, x + sx * size * 0.3, y + sy * size * 0.3, size * 0.13, fill=gold)


# ---------------------------------------------------------------- logo
def _curved_text(img, text, f, cx, cy, radius, center_deg, color, tracking=0.0, bottom=False):
    """Place Latin text along a circle (top: reads clockwise; bottom: counter-clockwise)."""
    widths = [ImageDraw.Draw(img).textlength(ch, font=f) + tracking for ch in text]
    total = sum(widths) - tracking
    ang_total = math.degrees(total / radius)
    a = center_deg - ang_total / 2 if not bottom else center_deg + ang_total / 2
    for ch, w in zip(text, widths):
        step = math.degrees(w / radius)
        mid = a + (step / 2 if not bottom else -step / 2)
        rad = math.radians(mid)
        x, y = cx + radius * math.cos(rad), cy + radius * math.sin(rad)
        tile = Image.new("RGBA", (int(f.size * 2), int(f.size * 2)), (0, 0, 0, 0))
        ImageDraw.Draw(tile).text((tile.width / 2, tile.height / 2), ch, font=f, fill=color, anchor="mm")
        rot = -(mid + 90) if not bottom else -(mid - 90)
        tile = tile.rotate(rot, resample=Image.BICUBIC)
        img.paste(tile, (int(x - tile.width / 2), int(y - tile.height / 2)), tile)
        a += step if not bottom else -step


def _bez(p0, p1, p2, p3, n=48):
    return [((1 - t) ** 3 * p0[0] + 3 * (1 - t) ** 2 * t * p1[0] + 3 * (1 - t) * t ** 2 * p2[0] + t ** 3 * p3[0],
             (1 - t) ** 3 * p0[1] + 3 * (1 - t) ** 2 * t * p1[1] + 3 * (1 - t) * t ** 2 * p2[1] + t ** 3 * p3[1])
            for t in (i / n for i in range(n + 1))]


def open_book(img, cx, cy, w, h, page, edge, line):
    """An open mushaf seen from the front: curved pages, gilded frames, script lines."""
    dr = ImageDraw.Draw(img)
    half = w / 2
    lw = max(2, int(w / 150))

    def page_poly(side, dy=0.0, shrink=0.0):
        hx = half * (1 - shrink)
        top = _bez((cx + side * half * shrink * 0.4, cy - h * 0.34 + dy + h * shrink * 0.5),
                   (cx + side * hx * 0.25, cy - h * 0.6 + dy + h * shrink),
                   (cx + side * hx * 0.7, cy - h * 0.6 + dy + h * shrink),
                   (cx + side * hx, cy - h * 0.46 + dy + h * shrink))
        bot = _bez((cx + side * hx, cy + h * 0.42 + dy - h * shrink),
                   (cx + side * hx * 0.7, cy + h * 0.52 + dy - h * shrink),
                   (cx + side * hx * 0.25, cy + h * 0.52 + dy - h * shrink),
                   (cx + side * half * shrink * 0.4, cy + h * 0.44 + dy - h * shrink * 0.5))
        return top + bot

    for side in (-1, 1):
        for k in range(3, 0, -1):  # stacked page edges for thickness
            dr.polygon(page_poly(side, dy=k * h * 0.025), fill=edge, outline=line, width=lw)
        dr.polygon(page_poly(side), fill=page, outline=line, width=lw)
        # gilded page frame
        dr.polygon(page_poly(side, shrink=0.12), outline=line, width=lw)
        # lines of script: short strokes of varied length following the page curve
        import random
        rnd = random.Random(7 if side < 0 else 11)
        for i in range(5):
            yb = cy - h * 0.2 + i * h * 0.13
            x = cx + side * half * 0.22
            end = cx + side * half * 0.8
            while (end - x) * side > half * 0.05:
                seg = half * rnd.uniform(0.06, 0.17)
                x2 = x + side * seg
                if (end - x2) * side < 0:
                    x2 = end
                t = abs(x - cx) / half
                lift = -h * 0.09 * math.sin(math.pi * min(1, t))
                dr.line((x, yb + lift, x2, yb + lift), fill=line, width=max(2, int(w / 200)))
                x = x2 + side * half * 0.035
    # spine
    dr.line((cx, cy - h * 0.34, cx, cy + h * 0.44), fill=line, width=lw + 1)


def build_logo(path=ASSETS / "logo.png", size=1080):
    S = size * 2  # supersample
    img = Image.new("RGB", (S, S), EMERALD_DEEP)
    c = S / 2

    # emerald disc with radial depth
    disc = Image.new("RGB", (S, S), EMERALD_DEEP)
    for i, (r, col) in enumerate(((0.50, (8, 58, 47)), (0.42, (12, 76, 61)), (0.30, (18, 96, 77)), (0.16, (24, 112, 90)))):
        m = Image.new("L", (S, S), 0)
        ImageDraw.Draw(m).ellipse((c - S * r, c - S * r, c + S * r, c + S * r), fill=255)
        disc.paste(col, (0, 0), m.filter(ImageFilter.GaussianBlur(S * 0.06)))
    img.paste(disc, (0, 0))

    # faint geometric lattice inside the inner medallion
    lat = girih((S, S), int(S * 0.11), GOLD_LIGHT, 22, width=3)
    lm = Image.new("L", (S, S), 0)
    ImageDraw.Draw(lm).ellipse((c - S * 0.36, c - S * 0.36, c + S * 0.36, c + S * 0.36), fill=255)
    lat.putalpha(Image.composite(lat.getchannel("A"), Image.new("L", (S, S), 0), lm))
    img.paste(lat, (0, 0), lat)

    dr = ImageDraw.Draw(img)
    # rings
    for r, wdt in ((0.485, 10), (0.468, 3), (0.392, 3), (0.375, 8)):
        dr.ellipse((c - S * r, c - S * r, c + S * r, c + S * r), outline=GOLD, width=wdt)

    # motto around the band
    fb = font("Cormorant.ttf", int(S * 0.036), "Bold")
    _curved_text(img, LOGO_MOTTO_EN, fb, c, c, S * 0.418, -90, GOLD_LIGHT, tracking=S * 0.006)
    _curved_text(img, LOGO_SUB_EN, fb, c, c, S * 0.442, 90, GOLD_LIGHT, tracking=S * 0.012, bottom=True)
    for ang in (180, 0):
        x, y = c + S * 0.43 * math.cos(math.radians(ang + 0)), c + S * 0.43 * math.sin(math.radians(ang))
        star8(dr, x, y, S * 0.016, fill=GOLD)

    # central Rub el Hizb
    big = S * 0.33
    star = star8_outline(big, c, c, rot=22.5)
    halo = Image.new("L", (S, S), 0)
    ImageDraw.Draw(halo).polygon(star, fill=120)
    img.paste(GOLD_LIGHT, (0, 0), halo.filter(ImageFilter.GaussianBlur(S * 0.03)).point(lambda v: v // 3))
    dr = ImageDraw.Draw(img)
    dr.polygon(star, fill=(10, 66, 53), outline=GOLD, width=10)
    dr.polygon(star8_outline(big * 0.93, c, c, rot=22.5), outline=GOLD, width=3)

    # mushaf
    open_book(img, c, c - S * 0.06, S * 0.36, S * 0.2, IVORY, CREAM, GOLD)
    # calligraphy
    fc = font("ArefRuqaa-Bold.ttf", int(S * 0.085))
    ImageDraw.Draw(img).text((c, c + S * 0.135), LOGO_MOTTO_AR, font=fc, fill=GOLD_LIGHT,
                             anchor="mm", direction="rtl")

    img = img.resize((size, size), Image.LANCZOS)
    path.parent.mkdir(exist_ok=True)
    img.save(path)
    return path


if __name__ == "__main__":
    p = build_logo()
    im = Image.open(p)
    sheet = Image.new("RGB", (1080 + 40 + 200 + 40 + 64 + 40, 1080), IVORY)
    sheet.paste(im, (0, 0))
    sheet.paste(im.resize((200, 200), Image.LANCZOS), (1120, 440))
    sheet.paste(im.resize((64, 64), Image.LANCZOS), (1360, 508))
    sheet.save(ROOT / "out" / "logo-sizes.jpg", quality=92)
    print(p)
