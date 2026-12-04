"""Prepare the supplied clay sticker photos for the UI.

The source images are 1024x1024 with a cream backdrop and a die-cut white
border. Flood-fill the contiguous backdrop from the edges, keep the die-cut
border, trim to the object, then centre it on a transparent 256x256 canvas.
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / ".cloud-attachments"
OUT = ROOT / "public" / "stickers"

FILES = {
    "d8705fce779deb7c5bd2b99df130cd47f1d84bb5cda1ddaa9cf4b02301d4ed12.webp": "target",
    "f8600983ddb4103af14f532a3ff9914f9f6c7e28d6112e6f6798a1d2444ec899.webp": "cap",
    "81a1f04a0d0c76d7c3068ee668d09fc46bf432c9741ce9cb23a4f7bc52efa60d.webp": "signpost",
    "d8ea73d496ff193ce65c99840b1edbf93a0d3d1ed2d705784d5cacc406c386e2.webp": "briefcase",
    "1b72cb6e593482a697c07b873d596eb36f0b9013ec62c78fa5289449423d887a.webp": "clock",
    "f9e4ea5a50995b4e040abf15c5847168aebea95a6f453e7749da0a680e0b397e.webp": "coin",
    "29b003db93e6107d34d4ed3239e964923db35f6df82fafc3f29e917921fea836.webp": "pin",
}


def prepare(source: Path, name: str) -> None:
    image = Image.open(source).convert("RGB")
    width, height = image.size
    marker = (255, 0, 255)

    flooded = image.copy()
    seeds = [(0, 0), (width - 1, 0), (0, height - 1), (width - 1, height - 1)]
    seeds += [(x, 0) for x in range(0, width, 24)]
    seeds += [(x, height - 1) for x in range(0, width, 24)]
    seeds += [(0, y) for y in range(0, height, 24)]
    seeds += [(width - 1, y) for y in range(0, height, 24)]

    for seed in seeds:
        if flooded.getpixel(seed) != marker:
            ImageDraw.floodfill(flooded, seed, marker, thresh=24)

    pixels = np.asarray(flooded)
    keyed = (
        (pixels[:, :, 0] > 240)
        & (pixels[:, :, 1] < 24)
        & (pixels[:, :, 2] > 240)
    )
    alpha = np.where(keyed, 0, 255).astype(np.uint8)
    mask = Image.fromarray(alpha, mode="L")
    # Remove the paper dust left by the textured backdrop without eroding the
    # die-cut border or the pin's base.
    mask = mask.filter(ImageFilter.ModeFilter(5)).filter(ImageFilter.GaussianBlur(0.5))

    cutout = image.convert("RGBA")
    cutout.putalpha(mask)

    bbox = mask.getbbox()
    if bbox is None:
        raise RuntimeError(f"No sticker found in {source.name}")
    left, top, right, bottom = bbox
    cutout = cutout.crop(bbox)

    object_width = right - left
    object_height = bottom - top
    scale = min(236 / object_width, 236 / object_height)
    new_size = (max(1, round(object_width * scale)), max(1, round(object_height * scale)))
    cutout = cutout.resize(new_size, Image.LANCZOS)

    canvas = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
    canvas.alpha_composite(
        cutout,
        ((256 - new_size[0]) // 2, (256 - new_size[1]) // 2),
    )
    OUT.mkdir(parents=True, exist_ok=True)
    destination = OUT / f"{name}.webp"
    canvas.save(destination, "WEBP", quality=92, method=6)
    print(f"{name:10s} {destination.stat().st_size // 1024:3d} KB  {new_size}")


def main() -> None:
    for filename, name in FILES.items():
        prepare(SRC / filename, name)


if __name__ == "__main__":
    main()
