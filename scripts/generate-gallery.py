#!/usr/bin/env python3
"""Generate the four current template-demo gallery panels (1200x800)."""
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
RES = ROOT / "docs" / "res"
RAW = RES / "raw"
TARGET = (1200, 800)
PANELS = [
    ("demo-groups.jpg", "graph-demo-v9.png", None, False),
    ("demo-3d.jpg", "graph-demo-3d-v4.png", None, False),
    # Enlarge the four ordered rules from the same real 2D capture.
    ("demo-groups.jpg", "graph-demo-groups-v1.png",
     (0.78, 0.12, 1.0, 0.60), True),
    # A detail of the 3D agent cluster from the same real 3D capture.
    ("demo-3d.jpg", "graph-demo-agents-v1.png",
     (0.12, 0.10, 0.99, 0.90), False),
]


def from_capture(src, dst, region, full_screen=False):
    im = Image.open(src).convert("RGB")
    w, h = im.size
    # Keep full width only for the settings detail, including its right edge.
    # Keep the graph canvas only; the settings overlay starts just beyond it.
    pane = (im if full_screen else
            im.crop((int(w * 0.206), int(h * 0.14), int(w * 0.79), h - 70)))
    if region:
        x1, y1, x2, y2 = region
        pw, ph = pane.size
        pane = pane.crop((int(pw * x1), int(ph * y1),
                          int(pw * x2), int(ph * y2)))
    bg = pane.getpixel((10, 10))
    fitted = ImageOps.pad(pane, TARGET, method=Image.Resampling.LANCZOS,
                          color=bg, centering=(0.5, 0.5))
    fitted.save(dst, optimize=True)
    print(f"{dst.name}: {src.name}" + (" (detail crop)" if region else ""))


def normalize_existing(path):
    im = Image.open(path).convert("RGB")
    fitted = ImageOps.pad(im, TARGET, method=Image.Resampling.LANCZOS,
                          color=im.getpixel((0, 0)), centering=(0.5, 0.5))
    fitted.save(path, optimize=True)
    print(f"{path.name}: kept checked-in panel (raw capture unavailable)")


def check_readmes():
    names = [name for _, name, _, _ in PANELS]
    ok = True
    for readme in [ROOT / "README.md", ROOT / "docs/en/README.en.md",
                   ROOT / "docs/de/README.de.md"]:
        text = readme.read_text()
        missing = [name for name in names if name not in text]
        if missing:
            ok = False
            print(f"WARNING: {readme.relative_to(ROOT)} missing {missing}")
    return ok


def main():
    for raw, panel, region, full_screen in PANELS:
        src, dst = RAW / raw, RES / panel
        if src.is_file():
            from_capture(src, dst, region, full_screen)
        elif dst.is_file():
            normalize_existing(dst)
        else:
            raise FileNotFoundError(f"Missing capture and checked-in panel: {src}, {dst}")
    for _, name, _, _ in PANELS:
        size = Image.open(RES / name).size
        assert size == TARGET, f"{name} is {size}, expected {TARGET}"
    readmes_ok = check_readmes()
    print("all 4 panels:", TARGET, "| README references ok:", readmes_ok)
    if not readmes_ok:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
