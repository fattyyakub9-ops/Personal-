"""Render a one-page brand guide: logo, palette, typography, rules."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from PIL import Image, ImageDraw
import brand as B
import post

W, H = 1080, 1350
img = Image.new("RGB", (W, H), B.IVORY)
dr = ImageDraw.Draw(img)
dr.rectangle((0, 0, W, 330), fill=B.EMERALD_DEEP)
logo = Image.open(B.ASSETS / "logo.png").resize((250, 250), Image.LANCZOS)
img.paste(logo, (60, 40))
dr.text((350, 95), "Visual Identity", font=B.font("Cormorant.ttf", 64, "Bold"), fill=B.GOLD_LIGHT)
dr.text((352, 175), "Daily Adhkar  ·  WhatsApp Channel", font=B.font("Cormorant-Italic.ttf", 34, "Medium Italic"), fill=B.IVORY)
dr.text((352, 225), "أَدِّ مَا عَلَيْكَ", font=B.font("ArefRuqaa-Bold.ttf", 46), fill=B.GOLD, direction="rtl")

def head(y, t):
    dr.text((60, y), t.upper(), font=B.font("Cormorant.ttf", 26, "Bold"), fill=B.GOLD)
    dr.line((60, y + 40, W - 60, y + 40), fill=B.GOLD, width=1)

head(370, "Colour palette")
sw = [("Emerald", B.EMERALD), ("Deep emerald", B.EMERALD_DEEP), ("Gold", B.GOLD),
      ("Light gold", B.GOLD_LIGHT), ("Ivory", B.IVORY), ("Cream", B.CREAM)]
for i, (n, c) in enumerate(sw):
    x = 60 + i * 162
    dr.rounded_rectangle((x, 430, x + 140, 550), 14, fill=c, outline=B.GOLD, width=1)
    dr.text((x, 562), n, font=B.font("Cormorant.ttf", 22, "Bold"), fill=B.INK)
    dr.text((x, 590), "#%02X%02X%02X" % c, font=B.font("Cormorant.ttf", 20, "SemiBold"), fill=B.WARM_GREY)

head(650, "Typography")
dr.text((W - 60, 712), "بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ", font=B.font("Amiri-Bold.ttf", 52), fill=B.INK, anchor="ra", direction="rtl")
dr.text((60, 730), "Adhkar text — Amiri", font=B.font("Cormorant.ttf", 24, "SemiBold"), fill=B.WARM_GREY)
dr.text((W - 60, 800), "أَدِّ مَا عَلَيْكَ", font=B.font("ArefRuqaa-Bold.ttf", 50), fill=B.EMERALD, anchor="ra", direction="rtl")
dr.text((60, 818), "Logo calligraphy — Aref Ruqaa", font=B.font("Cormorant.ttf", 24, "SemiBold"), fill=B.WARM_GREY)
dr.text((60, 880), "Titles — Cormorant Garamond", font=B.font("Cormorant.ttf", 44, "Bold"), fill=B.EMERALD)
dr.text((60, 940), "“Meanings — Cormorant Garamond Italic”", font=B.font("Cormorant-Italic.ttf", 34, "Medium Italic"), fill=B.WARM_GREY)

head(1010, "Ornaments")
B.rosette(dr, 120, 1110, 36, B.GOLD, B.IVORY)
B.star8(dr, 240, 1110, 34, fill=B.EMERALD); B.star8(dr, 240, 1110, 14, fill=B.GOLD)
B.divider(dr, 520, 1110, 160, B.GOLD, B.IVORY)
B.corner(dr, 800, 1060, 1, 1, B.GOLD, 100)

rules = ["Logo always top-centre in a gold ring  ·  Arabic text exactly as provided, with its tashkeel",
         "Ivory page, emerald frame, gold detail  ·  Pattern varies per post, never behind the text"]
for i, r in enumerate(rules):
    dr.text((W / 2, 1220 + i * 40), r, font=B.font("Cormorant.ttf", 23, "SemiBold"), fill=B.INK, anchor="ma")
dr.rectangle((0, H - 16, W, H), fill=B.EMERALD)
img.save(B.ROOT / "out" / "brand-guide.jpg", quality=94)
print("ok")
