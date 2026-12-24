# /// script
# requires-python = "==3.13.*"
# dependencies = [
#   "numpy==1.26.4",
#   "scipy==1.17.1",
#   "fontTools==4.60.1",
#   "contourpy==1.3.3",
# ]
# ///
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

from letterings.inky import get_inky_glyph
from letterings.smooth import get_smooth_glyph

glyphs_folder = Path(__file__).parents[1] / "src" / "glyphs"
digits = range(10)
strands_per_digit = 3


def get_number(value):
    return f"{round(float(value), 2):g}"


def get_drop_line(drop):
    x, y, radius = map(get_number, drop)
    return f"        [{x}, {y}, {radius}],"


def get_strand_lines(strand):
    return ["      [", *map(get_drop_line, strand), "      ],"]


def get_glyph_lines(width, drops):
    lines = ["  {", f"    width: {get_number(width)},", "    strands: ["]
    for strand in np.split(drops, strands_per_digit):
        lines.extend(get_strand_lines(strand))
    return [*lines, "    ],", "  },"]


def write_glyphs(name, glyphs):
    lines = [
        "import { GlyphType } from '../diceLetterings';",
        "",
        f"export const {name}Glyphs: GlyphType[] = [",
    ]
    for width, drops in glyphs:
        lines.extend(get_glyph_lines(width, drops))
    lines.extend(["];", ""])
    (glyphs_folder / f"{name}.ts").write_text("\n".join(lines))


if __name__ == "__main__":
    started = time.perf_counter()
    with ProcessPoolExecutor() as pool:
        smooth_glyphs = pool.map(get_smooth_glyph, digits)
        inky_glyphs = pool.map(get_inky_glyph, digits)
        write_glyphs("smooth", smooth_glyphs)
        write_glyphs("inky", inky_glyphs)
    print(f"smooth.ts and inky.ts in {time.perf_counter() - started:.1f}s")
