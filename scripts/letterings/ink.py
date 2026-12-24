import re
import sys
from pathlib import Path

import numpy as np

halos_file = Path(__file__).parents[2] / "src" / "halos.ts"

mirrored_lines = [
    "const fieldThreshold = (1 - 1 / (1 + peakReach) ** 2) ** 3;",
    "const field = Math.max(0, 1 - (distance / reach) ** 2) ** 3;",
]


def get_peak_reach():
    source = halos_file.read_text()
    declaration = re.search(r"const peakReach = ([\d.]+);", source)
    if not declaration or not all(line in source for line in mirrored_lines):
        sys.exit(f"{halos_file} draws ink differently now, so ink.py has to change too")
    return float(declaration.group(1))


peak_reach = get_peak_reach()
field_threshold = (1 - 1 / (1 + peak_reach) ** 2) ** 3


def get_falloff(points, drops):
    offsets = points[:, None, :] - drops[None, :, :2]
    reach = (1 + peak_reach) * drops[:, 2]
    falloff = np.maximum(0, 1 - (offsets**2).sum(-1) / reach**2)
    return offsets, reach, falloff


def get_field(points, drops):
    _, _, falloff = get_falloff(points, drops)
    return (falloff**3).sum(-1) / field_threshold


def get_field_slopes(points, drops):
    offsets, reach, falloff = get_falloff(points, drops)
    steepness = 3 * falloff**2 / field_threshold
    slopes = [
        steepness * 2 * offsets[..., 0] / reach**2,
        steepness * 2 * offsets[..., 1] / reach**2,
        steepness * 2 * (offsets**2).sum(-1) / reach**3 * (1 + peak_reach),
    ]
    return np.stack(slopes, -1).reshape(len(points), -1)
