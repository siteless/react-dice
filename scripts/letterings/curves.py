import numpy as np
from scipy.interpolate import CubicSpline


def get_closed(outline):
    return np.vstack([outline, outline[:1]])


def get_step_lengths(line):
    return np.hypot(*np.diff(line[:, :2], axis=0).T)


def get_distances_along(line):
    return np.append(0, np.cumsum(get_step_lengths(line)))


def get_length(line):
    return get_distances_along(line)[-1]


def get_points_at(line, distances):
    distances_along = get_distances_along(line)
    return np.column_stack(
        [np.interp(distances, distances_along, column) for column in line.T]
    )


def get_even_points(outline, spacing):
    closed = get_closed(outline)
    length = get_length(closed)
    count = round(length / spacing)
    return get_points_at(closed, np.arange(count) * length / count)


def get_straight_line(start, end, count):
    return start + (end - start) * np.linspace(0, 1, count)[:, None]


def get_smooth_curve(points, is_loop, count):
    line = np.array(points, float)
    if is_loop:
        line = get_closed(line)
    knots = np.append(0, np.cumsum(np.sqrt(get_step_lengths(line))))
    spline = CubicSpline(knots, line, bc_type="periodic" if is_loop else "natural")
    return spline(np.linspace(0, knots[-1], count))


def get_quadratic_curve(start, control, end, count):
    progress = np.linspace(0, 1, count)[:, None]
    return (
        (1 - progress) ** 2 * start
        + 2 * progress * (1 - progress) * control
        + progress**2 * end
    )


def get_cross_products(first, second):
    return first[:, 0] * second[:, 1] - first[:, 1] * second[:, 0]


def get_is_inside(point, outlines):
    crossings = 0
    for outline in outlines:
        starts = outline - point
        ends = np.roll(starts, -1, 0)
        sides = get_cross_products(starts, ends)
        is_rising = (starts[:, 1] <= 0) & (ends[:, 1] > 0) & (sides > 0)
        is_falling = (starts[:, 1] > 0) & (ends[:, 1] <= 0) & (sides < 0)
        crossings += np.sum(is_rising | is_falling)
    return crossings % 2 == 1


def get_distance_to_outline(point, outline):
    steps = np.roll(outline, -1, 0) - outline
    offsets = point - outline
    progress = np.clip((offsets * steps).sum(1) / (steps**2).sum(1), 0, 1)
    gaps = offsets - progress[:, None] * steps
    return np.sqrt((gaps**2).sum(1)).min()


def get_depth(point, outlines):
    distance = min(get_distance_to_outline(point, outline) for outline in outlines)
    return distance if get_is_inside(point, outlines) else -distance


def get_depths(points, outlines):
    return np.array([get_depth(point, outlines) for point in points])
