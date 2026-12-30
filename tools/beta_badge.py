# Puts the clay BETA badge (make_clay.py, piece "beta") on the logos, the title art and the app icon.
# python tools/beta_badge.py <clean ref>   always starts from the clean pictures in that commit, so running it twice never stacks badges
import io, subprocess, sys
from PIL import Image, ImageFilter
REF = sys.argv[1]
B = Image.open("data/clay/beta.webp").convert("RGBA")
def clean(p): return Image.open(io.BytesIO(subprocess.check_output(["git", "show", f"{REF}:{p}"])))
def stamp(im, cx, cy, w, deg=5, grow=0):
    im = im.convert("RGBA")
    if grow: c = Image.new("RGBA", (im.width, im.height + grow)); c.paste(im, (0, 0)); im = c
    k = w / B.width; b = B.resize((w, round(B.height * k)), Image.LANCZOS).rotate(deg, Image.BICUBIC, expand=True)
    x, y = round(cx - b.width / 2), round(cy - b.height / 2); d = max(2, round(w * .03))
    sh = Image.new("RGBA", im.size); a = Image.new("L", im.size); a.paste(b.getchannel("A").point(lambda v: v * 95 // 255), (x, y + d)); a = a.filter(ImageFilter.GaussianBlur(d)); sh.paste((40, 22, 8, 255), (0, 0) + im.size); sh.putalpha(a)
    im = Image.alpha_composite(im, sh); t = Image.new("RGBA", im.size); t.paste(b, (x, y)); return Image.alpha_composite(im, t)
JOBS = [("data/chapters/logo-walk-with-jesus.webp", 735, 488, 310, 5, 90), ("about/i/logo.webp", 735, 488, 310, 5, 90),
  ("data/chapters/walk-with-jesus.webp", 700, 380, 200, 5, 0), ("about/i/end.webp", 700, 380, 200, 5, 0),
  ("data/title/logo-nazareth-v3.webp", 1035, 642, 262, 5, 0), ("data/joseph/logo.webp", 720, 818, 270, 5, 0),
  ("data/flight/sign.webp", 660, 258, 215, 5, 66), ("data/flight/logo.webp", 850, 100, 310, 5, 0), ("fisher/art/logo-fisher.webp", 835, 917, 280, 5, 0)]
for p, cx, cy, w, deg, grow in JOBS:
    im = clean(p); has = im.mode == "RGBA"; o = stamp(im, cx, cy, w, deg, grow)
    (o if has else o.convert("RGB")).save(p, quality=90, method=6)
ic = stamp(clean("data/icons/icon10-512.png"), 372, 440, 262, 5).convert("RGB"); ic.save("data/icons/icon11-512.png", optimize=True)
for n in (192, 180, 48, 32): (ic if n > 100 else clean("data/icons/icon10-512.png").convert("RGB")).resize((n, n), Image.LANCZOS).save(f"data/icons/icon11-{n}.png", optimize=True)
stamp(clean("data/icons/icon10-512-maskable.png"), 376, 256, 172, 5).convert("RGB").save("data/icons/icon11-512-maskable.png", optimize=True)
