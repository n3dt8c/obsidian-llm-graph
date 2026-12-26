#!/usr/bin/env python3
"""Generate the README hero banner (docs/res/banner-v7.png).

Layout (left to right): the official Obsidian app icon with a
"for Obsidian" caption (referential use only — see AGENTS.md brand
rules; Obsidian icon: docs/res/obsidian-icon.png, unmodified pixels),
a divider, short feature lines, and the real demo-graph screenshot
(docs/res/graph-demo-v9.png, the complete graph pane) framed on the
right. Our own product
tile (docs/res/icon.png) is intentionally NOT in the banner.
No title text in the image — the H1 below the banner stays the
single heading.

Re-run after refreshing the screenshot in _template/demo-vault:
    python3 scripts/generate-banner.py
Requires Pillow.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent.parent
RES = ROOT / "docs" / "res"

W, H = 1600, 640
ACCENT = (163, 113, 247)

im = Image.new("RGB", (W, H), (13, 17, 23))
d = ImageDraw.Draw(im, "RGBA")
for y in range(H):
    t = y / H
    d.line(
        [(0, y), (W, y)],
        fill=(int(22 * (1 - t) + 13 * t), int(27 * (1 - t) + 17 * t), int(34 * (1 - t) + 23 * t)),
    )

FONT = "/System/Library/Fonts/Supplemental/Arial.ttf"
FONT_BOLD = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
f_cap = ImageFont.truetype(FB := FONT_BOLD, 34)
f_feat = ImageFont.truetype(FONT, 34)

# Left: OFFICIAL Obsidian icon (referential use, unmodified pixels, only scaled)
off = Image.open(RES / "obsidian-icon.png").convert("RGBA")
off.thumbnail((220, 220))
ox = 100
oy = (H - off.size[1]) // 2 - 24
im.paste(off, (ox, oy), off)
label = "for Obsidian"
tw = d.textlength(label, font=f_cap)
d.text((ox + (off.size[0] - tw) / 2, oy + off.size[1] + 14), label, font=f_cap, fill=(230, 237, 243))

# Divider (keeps the Obsidian brand clearly separate from our content)
div_x = ox + off.size[0] + 56
d.line([(div_x, 80), (div_x, H - 80)], fill=(88, 96, 110, 160), width=2)

# Middle: short feature lines (no product logo, no title text)
features = [
    ((163, 113, 247), "Flat 2D by default"),
    ((191, 135, 0), "Emoji badges"),
    ((77, 161, 255), "Agent branding"),
    ((63, 185, 80), "Node editor"),
]
fx = div_x + 56
fy = H // 2 - (len(features) * 52) // 2
for col, text in features:
    d.ellipse([fx, fy + 8, fx + 16, fy + 24], fill=col)
    d.text((fx + 34, fy), text, font=f_feat, fill=(210, 217, 226))
    fy += 52

# Right: framed complete 2D demo graph pane.
shot = Image.open(RES / "graph-demo-v9.png").convert("RGB")
frame_w, frame_h = 640, 500
frame_x, frame_y = W - frame_w - 60, (H - frame_h) // 2
cover = Image.new("RGB", (frame_w, frame_h), (13, 17, 23))
contained = ImageOps.contain(shot, (frame_w, frame_h), Image.Resampling.LANCZOS)
cover.paste(contained, ((frame_w - contained.width) // 2,
                        (frame_h - contained.height) // 2))
mask = Image.new("L", (frame_w, frame_h), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, frame_w, frame_h], 24, fill=255)
im.paste(cover, (frame_x, frame_y), mask)
ImageDraw.Draw(im).rounded_rectangle(
    [frame_x, frame_y, frame_x + frame_w, frame_y + frame_h], 24, outline=ACCENT, width=3
)

out = RES / "banner-v7.png"
im.save(out)
print(f"wrote {out} ({im.size[0]}x{im.size[1]})")
