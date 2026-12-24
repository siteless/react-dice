import numpy as np
from contourpy import contour_generator
from scipy.ndimage import gaussian_filter, gaussian_filter1d
from scipy.special import logsumexp

from letterings.curves import (
    get_closed,
    get_even_points,
    get_smooth_curve,
    get_step_lengths,
)
from letterings.fit import Stroke, get_fitted_drops
from letterings.inky_strokes import inky_strokes

digit_middle_px = 18
side_bearing_px = 1.9

points_per_brush_line = 900
line_smoothing_px = 2.2
join_smoothing_px = 0.55
edge_smoothing_px = 0.35

canvas_spacing_px = 0.08
canvas_columns = np.arange(-3, 26, canvas_spacing_px)
canvas_rows = np.arange(-3, 40, canvas_spacing_px)
outline_spacing_px = 0.12

end_insets_px = [0]
largest_radius = 6


def get_smoothed_loop(line):
    spacing = get_step_lengths(get_closed(line)).mean()
    return gaussian_filter1d(line, line_smoothing_px / spacing, axis=0, mode="wrap")


def get_smoothed_line(line):
    spacing = get_step_lengths(line).mean()
    margin = len(line) // 2 - 1
    margins = [(margin, margin), (0, 0)]
    centers = np.pad(line[:, :2], margins, mode="reflect", reflect_type="odd")
    half_widths = np.pad(line[:, 2:], margins, mode="reflect")
    extended = np.hstack([centers, half_widths])
    smoothed = gaussian_filter1d(extended, line_smoothing_px / spacing, axis=0)
    return smoothed[margin:-margin]


def get_brush_line(stroke):
    line = get_smooth_curve(stroke.points, stroke.is_loop, points_per_brush_line)
    return get_smoothed_loop(line) if stroke.is_loop else get_smoothed_line(line)


def get_distances_to_brush(brush_line):
    x, y = np.meshgrid(canvas_columns, canvas_rows)
    distances = np.full(x.shape, np.inf)
    for brush_x, brush_y, half_width in brush_line[::3]:
        distances_to_dab = np.hypot(x - brush_x, y - brush_y) - half_width
        distances = np.minimum(distances, distances_to_dab)
    return distances


def get_outlines(brush_lines):
    distances = np.array([get_distances_to_brush(line) for line in brush_lines])
    joined = -join_smoothing_px * logsumexp(-distances / join_smoothing_px, axis=0)
    softened = gaussian_filter(joined, edge_smoothing_px / canvas_spacing_px)
    contours = contour_generator(canvas_columns, canvas_rows, softened).lines(0)
    return [
        get_even_points(contour[:-1], outline_spacing_px)[::-1] for contour in contours
    ]


def get_inky_glyph(digit):
    brush_strokes = inky_strokes[digit]
    brush_lines = [get_brush_line(stroke) for stroke in brush_strokes]
    strokes = [
        Stroke(path=line[:, :2], drop_count=stroke.drop_count, is_loop=stroke.is_loop)
        for stroke, line in zip(brush_strokes, brush_lines)
    ]
    outlines = get_outlines(brush_lines)
    drops = get_fitted_drops(outlines, strokes, end_insets_px, largest_radius)

    x, y, radius = drops.T
    left = (x - radius).min() - side_bearing_px
    right = (x + radius).max() + side_bearing_px
    return right - left, np.column_stack([x - left, y - digit_middle_px, radius])
