#!/usr/bin/env python3
"""Generate all 4 gallery panels (1200x800 each) for the READMEs.

Panel 1+2 (original engine): frames 90/150 extracted from the upstream
showcase GIF (docs/res/showcase.gif) - fully reproducible from repo files.
Panel 3+4 (our 2D/3D): composed from raw full-screen captures. Drop fresh
captures at docs/res/raw/graph-2d.png and docs/res/raw/graph-3d.png
(template demo vault, graph fitted / zoomToFit, Obsidian full-screen),
then run this script. Without raw captures it re-normalizes the current
panel files in place (idempotent).

Cache-busting: to force new URLs on GitHub, bump PANEL_2D/PANEL_3D names
here, rename outputs accordingly, and update README references (the script
checks that all three READMEs reference the current filenames).

Usage: python3 scripts/generate-gallery.py
"""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RES = ROOT / "docs" / "res"
RAW = RES / "raw"
TARGET = (1200, 800)
PANEL_1 = "graph-3d.png"            # upstream showcase, overview
PANEL_2 = "graph-3d-closeup.png"    # upstream showcase, close-up
PANEL_3 = "graph-demo-v8.png"       # our 2D (default)
PANEL_4 = "graph-3d-ours-v3.png"    # our 3D, same vault


def contain(im, bg):
    scale = min(TARGET[0] / im.size[0], TARGET[1] / im.size[1])
    nw, nh = int(im.size[0] * scale), int(im.size[1] * scale)
    canvas = Image.new("RGB", TARGET, bg)
    canvas.paste(im.resize((nw, nh), Image.LANCZOS),
                 ((TARGET[0] - nw) // 2, (TARGET[1] - nh) // 2))
    return canvas


def from_showcase(frame_idx, dst):
    gif = Image.open(RES / "showcase.gif")
    gif.seek(frame_idx)
    # graph pane area of the 800x444 showcase window
    crop = gif.convert("RGB").crop((225, 55, 800, 435))
    crop.resize(TARGET, Image.LANCZOS).save(dst, optimize=True)
    print(f"{dst.name}: showcase frame {frame_idx}")


def from_raw_capture(src, dst):
    """Full-screen Obsidian capture -> pane crop -> content bbox -> 1200x800."""
    im = Image.open(src).convert("RGB")
    w, h = im.size
    # pane only: exclude sidebar (left ~20.6%), tab/header (top),
    # gear icon (right strip) and bottom edge artifacts
    pane = im.crop((int(w * 0.206), int(h * 0.14), int(w * 0.97), h - 70))
    mask = np.asarray(pane.convert("L")) > 55
    ys, xs = np.where(mask)
    pad = 80
    box = (max(0, int(xs.min()) - pad), max(0, int(ys.min()) - pad),
           min(pane.size[0], int(xs.max()) + pad),
           min(pane.size[1], int(ys.max()) + pad))
    bg = pane.getpixel((10, 10))
    contain(pane.crop(box), bg).save(dst, optimize=True)
    print(f"{dst.name}: composed from raw capture {src.name}")


def normalize_in_place(path):
    im = Image.open(path).convert("RGB")
    if im.size != TARGET:
        contain(im, im.getpixel((5, 5))).save(path, optimize=True)
    print(f"{path.name}: normalized (no raw capture)")


def check_readmes():
    names = [PANEL_1, PANEL_2, PANEL_3, PANEL_4]
    ok = True
    for readme in [ROOT / "README.md", ROOT / "docs/en/README.en.md",
                   ROOT / "docs/de/README.de.md"]:
        text = readme.read_text()
        if not all(n in text for n in names):
            ok = False
            print(f"WARNING: {readme.relative_to(ROOT)} does not reference "
                  f"all current panel filenames")
    return ok


def main():
    from_showcase(90, RES / PANEL_1)
    from_showcase(150, RES / PANEL_2)
    for raw_name, panel in [("graph-2d.png", PANEL_3), ("graph-3d.png", PANEL_4)]:
        raw, dst = RAW / raw_name, RES / panel
        if raw.exists():
            from_raw_capture(raw, dst)
        else:
            normalize_in_place(dst)
    for name in [PANEL_1, PANEL_2, PANEL_3, PANEL_4]:
        size = Image.open(RES / name).size
        assert size == TARGET, f"{name} is {size}, expected {TARGET}"
    readmes_ok = check_readmes()
    print("all 4 panels:", TARGET, "| README references ok:", readmes_ok)


if __name__ == "__main__":
    main()
