from pathlib import Path
from typing import NamedTuple

import numpy as np
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont

from letterings.curves import (
    get_closed,
    get_cross_products,
    get_distances_along,
    get_length,
    get_points_at,
    get_quadratic_curve,
    get_smooth_curve,
    get_straight_line,
)
from letterings.fit import Stroke, get_fitted_drops
from letterings.smooth_strokes import smooth_strokes

repo = Path(__file__).parents[4]
font_file = repo / "apps/tenthings/public/fonts/overpass/Overpass-ExtraBold.ttf"

digit_height_px = 29.5
digit_height_in_font = 724
digit_middle_in_font = 350
px_per_font_unit = digit_height_px / digit_height_in_font

points_per_font_curve = 25
points_per_stroke_curve = 600
points_per_stroke_line = 200

widest_smooth_turn_radians = 0.3
longest_outer_cut_px = 1.5
longest_inner_cut_px = 0.7
points_per_rounded_corner = 13
side_spacing_px = 0.1

end_insets_px = [0, 0.8, 1.6, 2.4]
largest_radius = 3.2


class OutlinePen(BasePen):
    def __init__(self):
        super().__init__()
        self.outlines = []

    def _moveTo(self, point):
        self.outlines.append([point])

    def _lineTo(self, point):
        self.outlines[-1].append(point)

    def _qCurveToOne(self, control, end):
        outline = self.outlines[-1]
        points = np.array([outline[-1], control, end])
        curve = get_quadratic_curve(*points, points_per_font_curve)
        outline.extend(curve[1:])


class Corner(NamedTuple):
    tip: np.ndarray
    distance: float
    cut: float


def get_points_in_px(font_points):
    x, y = np.reshape(font_points, (-1, 2)).T
    return np.column_stack(
        [x * px_per_font_unit, (digit_middle_in_font - y) * px_per_font_unit]
    )


def get_font_outlines(glyph):
    pen = OutlinePen()
    glyph.draw(pen)
    outlines = []
    for points in pen.outlines:
        ends_at_start = np.array_equal(points[0], points[-1])
        outlines.append(get_points_in_px(points[:-1] if ends_at_start else points))
    return outlines


def get_corners(outline):
    arriving = outline - np.roll(outline, 1, 0)
    leaving = np.roll(outline, -1, 0) - outline
    turns = np.arctan2(
        get_cross_products(arriving, leaving), (arriving * leaving).sum(1)
    )
    corners = []
    for tip, distance, turn in zip(outline, get_distances_along(outline), turns):
        if abs(turn) <= widest_smooth_turn_radians:
            continue
        longest_cut = longest_outer_cut_px if turn > 0 else longest_inner_cut_px
        cut = longest_cut * min(1, abs(np.tan(turn / 2)))
        corners.append(Corner(tip, distance, cut))
    return corners


def get_rounded_outline(outline):
    corners = get_corners(outline)
    if not corners:
        return outline
    closed = get_closed(outline)
    length = get_length(closed)
    pieces = []
    for corner, next_corner in zip(corners, corners[1:] + corners[:1]):
        curve_start = corner.distance - corner.cut
        curve_end = corner.distance + corner.cut
        side_end = next_corner.distance - next_corner.cut
        if side_end < curve_end:
            side_end += length
        start, end = get_points_at(closed, np.array([curve_start, curve_end]) % length)
        pieces.append(
            get_quadratic_curve(start, corner.tip, end, points_per_rounded_corner)
        )
        count = int((side_end - curve_end) / side_spacing_px)
        side = np.linspace(curve_end, side_end, count)[1:-1]
        pieces.append(get_points_at(closed, side % length))
    return np.vstack(pieces)


def get_curve(points, is_loop):
    if len(points) == 2:
        return get_straight_line(*np.array(points), points_per_stroke_line)
    return get_smooth_curve(points, is_loop, points_per_stroke_curve)


def get_stroke(font_stroke):
    curves = [get_curve(points, font_stroke.is_loop) for points in font_stroke.curves]
    return Stroke(
        path=np.vstack([get_points_in_px(curve) for curve in curves]),
        drop_count=font_stroke.drop_count,
        is_loop=font_stroke.is_loop,
        start_corners=get_points_in_px(font_stroke.start_corners),
        end_corners=get_points_in_px(font_stroke.end_corners),
    )


def get_smooth_glyph(digit):
    font = TTFont(font_file)
    glyph = font.getGlyphSet()[font.getBestCmap()[ord(str(digit))]]
    outlines = [get_rounded_outline(outline) for outline in get_font_outlines(glyph)]
    strokes = [get_stroke(font_stroke) for font_stroke in smooth_strokes[digit]]
    drops = get_fitted_drops(outlines, strokes, end_insets_px, largest_radius)
    return glyph.width * px_per_font_unit, drops
