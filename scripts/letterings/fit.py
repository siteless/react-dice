from typing import NamedTuple

import numpy as np
from scipy.optimize import least_squares

from letterings.curves import (
    get_depths,
    get_even_points,
    get_length,
    get_points_at,
)
from letterings.ink import get_field, get_field_slopes

edge_spacing_px = 0.25
grid_spacing_px = 0.45
grid_margin_px = 3
nearest_outside_px = 0.5
furthest_outside_px = 4
nearest_inside_px = 0.9

field_at_edge = 1
faintest_field = 0.001
strongest_field_outside = 0.75
weakest_field_inside = 1.35
field_steepness_per_px = 1.9 / 2.7

ripple_weight = 3
stray_weight = 1.5

corner_drop_radius = 1.2
smallest_starting_radius = 1.2
largest_starting_radius = 3.6
starting_radius_per_depth = 0.86

smallest_radius = 1
position_limit = 1000
bounds_margin = 1e-6


class Stroke(NamedTuple):
    path: np.ndarray
    drop_count: int
    is_loop: bool
    start_corners: np.ndarray = np.empty((0, 2))
    end_corners: np.ndarray = np.empty((0, 2))


class Checkpoints(NamedTuple):
    edge: np.ndarray
    next_on_edge: np.ndarray
    outside: np.ndarray
    inside: np.ndarray


class Pass(NamedTuple):
    bend_weight: float
    hold_weight: float
    step_limit: int


passes = [
    Pass(bend_weight=0.05, hold_weight=0.03, step_limit=40),
    Pass(bend_weight=0.012, hold_weight=0.002, step_limit=160),
]


def get_next_on_edge(edges):
    next_on_edge = []
    for edge in edges:
        first = len(next_on_edge)
        indexes = first + np.arange(len(edge))
        next_on_edge.extend(np.roll(indexes, -1))
    return np.array(next_on_edge)


def get_grid(points):
    left, top = points.min(0) - grid_margin_px
    right, bottom = points.max(0) + grid_margin_px
    columns = np.arange(left, right, grid_spacing_px)
    rows = np.arange(top, bottom, grid_spacing_px)
    return np.stack(np.meshgrid(columns, rows), -1).reshape(-1, 2)


def get_checkpoints(outlines):
    edges = [get_even_points(outline, edge_spacing_px) for outline in outlines]
    edge = np.vstack(edges)
    grid = get_grid(edge)
    depths = get_depths(grid, outlines)
    is_outside = (depths < -nearest_outside_px) & (depths > -furthest_outside_px)
    is_inside = depths > nearest_inside_px
    return Checkpoints(edge, get_next_on_edge(edges), grid[is_outside], grid[is_inside])


def get_path_drop_count(stroke):
    return stroke.drop_count - len(stroke.start_corners) - len(stroke.end_corners)


def get_path_distances(stroke, end_inset):
    count = get_path_drop_count(stroke)
    length = get_length(stroke.path)
    if stroke.is_loop:
        return np.arange(count) / count * length
    start_inset = end_inset if len(stroke.start_corners) == 2 else 0
    finish_inset = end_inset if len(stroke.end_corners) == 2 else 0
    return np.linspace(start_inset / length, 1 - finish_inset / length, count) * length


def get_corner_drops(corners):
    return np.column_stack([corners, np.full(len(corners), corner_drop_radius)])


def get_starting_drops(stroke, outlines, end_inset):
    centers = get_points_at(stroke.path, get_path_distances(stroke, end_inset))
    radii = np.clip(
        get_depths(centers, outlines) * starting_radius_per_depth,
        smallest_starting_radius,
        largest_starting_radius,
    )
    return np.vstack(
        [
            get_corner_drops(stroke.start_corners),
            np.column_stack([centers, radii]),
            get_corner_drops(stroke.end_corners),
        ]
    )


def get_neighbors(strokes):
    neighbors = []
    first_drop = 0
    for stroke in strokes:
        first_path_drop = first_drop + len(stroke.start_corners)
        drops = first_path_drop + np.arange(get_path_drop_count(stroke))
        if stroke.is_loop:
            drops = np.append(drops, drops[:2])
        neighbors.extend(zip(drops, drops[1:], drops[2:]))
        first_drop += stroke.drop_count
    return neighbors


def get_bends(neighbors, drop_count):
    drops = np.eye(3 * drop_count).reshape(drop_count, 3, -1)
    before, middle, after = np.transpose(neighbors)
    bends = drops[before] - 2 * drops[middle] + drops[after]
    return bends.reshape(-1, 3 * drop_count)


def get_edge_field(checkpoints, drops):
    return np.maximum(get_field(checkpoints.edge, drops), faintest_field)


def get_edge_errors_px(checkpoints, drops):
    field = get_edge_field(checkpoints, drops)
    return np.log(field / field_at_edge) / field_steepness_per_px


def get_edge_error_slopes(checkpoints, drops):
    steepness = get_edge_field(checkpoints, drops) * field_steepness_per_px
    return get_field_slopes(checkpoints.edge, drops) / steepness[:, None]


def get_settled_drops(checkpoints, start, neighbors, settings, largest_radius):
    edge_size = np.sqrt(len(checkpoints.edge))
    start_size = np.sqrt(len(start))
    bends = get_bends(neighbors, len(start)) * settings.bend_weight / start_size
    holds = np.eye(start.size) * settings.hold_weight / start_size

    def get_errors(values):
        drops = values.reshape(-1, 3)
        errors = get_edge_errors_px(checkpoints, drops)
        ripples = errors[checkpoints.next_on_edge] - errors
        spills = get_field(checkpoints.outside, drops) - strongest_field_outside
        holes = weakest_field_inside - get_field(checkpoints.inside, drops)
        moves = values - start.ravel()
        return np.concatenate(
            [
                errors / edge_size,
                ripple_weight * ripples / edge_size,
                np.maximum(spills, 0) * stray_weight / edge_size,
                np.maximum(holes, 0) * stray_weight / edge_size,
                np.dot(bends, values),
                settings.hold_weight * moves / start_size,
            ]
        )

    def get_error_slopes(values):
        drops = values.reshape(-1, 3)
        slopes = get_edge_error_slopes(checkpoints, drops)
        ripple_slopes = slopes[checkpoints.next_on_edge] - slopes
        is_spill = get_field(checkpoints.outside, drops) > strongest_field_outside
        is_hole = get_field(checkpoints.inside, drops) < weakest_field_inside
        spill_weights = is_spill * stray_weight / edge_size
        hole_weights = is_hole * stray_weight / edge_size
        return np.vstack(
            [
                slopes / edge_size,
                ripple_weight * ripple_slopes / edge_size,
                get_field_slopes(checkpoints.outside, drops) * spill_weights[:, None],
                -get_field_slopes(checkpoints.inside, drops) * hole_weights[:, None],
                bends,
                holds,
            ]
        )

    lowest = [-position_limit, -position_limit, smallest_radius] * len(start)
    highest = [position_limit, position_limit, largest_radius] * len(start)
    settled = least_squares(
        get_errors,
        np.clip(
            start.ravel(),
            np.array(lowest) + bounds_margin,
            np.array(highest) - bounds_margin,
        ),
        jac=get_error_slopes,
        bounds=(lowest, highest),
        max_nfev=settings.step_limit,
    )
    return settled.x.reshape(-1, 3)


def get_mismatch(checkpoints, drops):
    errors = get_edge_errors_px(checkpoints, drops)
    ripples = errors[checkpoints.next_on_edge] - errors
    return (errors**2).mean() + ripple_weight**2 * (ripples**2).mean()


def get_fitted_drops(outlines, strokes, end_insets, largest_radius):
    checkpoints = get_checkpoints(outlines)
    neighbors = get_neighbors(strokes)
    fits = []
    for end_inset in end_insets:
        drops = np.vstack(
            [get_starting_drops(stroke, outlines, end_inset) for stroke in strokes]
        )
        for settings in passes:
            drops = get_settled_drops(
                checkpoints, drops, neighbors, settings, largest_radius
            )
        fits.append(drops)
    return min(fits, key=lambda drops: get_mismatch(checkpoints, drops))
