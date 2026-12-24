from typing import NamedTuple


class FontPoint(NamedTuple):
    x: float
    y: float


class FontStroke(NamedTuple):
    drop_count: int
    curves: list[list[FontPoint]]
    is_loop: bool = False
    start_corners: list[FontPoint] = []
    end_corners: list[FontPoint] = []


smooth_strokes = {
    0: [
        FontStroke(
            drop_count=36,
            is_loop=True,
            curves=[
                [
                    (330, 648), (230, 625), (165, 540), (139, 350), (165, 160),
                    (230, 75), (330, 52), (430, 75), (495, 160), (520, 350), (495, 540),
                    (430, 625),
                ],
            ],
        ),
    ],
    1: [
        FontStroke(
            drop_count=12,
            curves=[
                [(60, 571), (206, 571)],
                [(206, 590), (206, 640)],
            ],
            start_corners=[(50, 607), (50, 536)],
            end_corners=[(160, 682), (256, 682)],
        ),
        FontStroke(
            drop_count=24,
            curves=[
                [(206, 560), (206, 60)],
            ],
            end_corners=[(156, 18), (256, 18)],
        ),
    ],
    2: [
        FontStroke(
            drop_count=24,
            curves=[
                [
                    (150, 560), (190, 615), (250, 645), (315, 648), (400, 620),
                    (455, 570), (475, 500), (460, 430), (400, 365), (300, 310),
                    (210, 240), (150, 160), (130, 70),
                ],
            ],
            start_corners=[(92, 560), (180, 527)],
            end_corners=[(80, 20)],
        ),
        FontStroke(
            drop_count=12,
            curves=[
                [(180, 65), (480, 65)],
            ],
            end_corners=[(528, 112), (528, 18)],
        ),
    ],
    3: [
        FontStroke(
            drop_count=19,
            curves=[
                [
                    (155, 565), (190, 615), (240, 642), (295, 648), (380, 630),
                    (435, 580), (448, 510), (430, 440), (380, 385), (300, 363),
                ],
            ],
            start_corners=[(92, 562), (178, 540)],
            end_corners=[(246, 408), (246, 318)],
        ),
        FontStroke(
            drop_count=17,
            curves=[
                [
                    (300, 363), (390, 350), (450, 295), (470, 215), (450, 130),
                    (395, 75), (295, 52), (200, 75), (150, 120), (115, 165),
                ],
            ],
            end_corners=[(160, 182), (72, 155)],
        ),
    ],
    4: [
        FontStroke(
            drop_count=12,
            curves=[
                [(440, 640), (330, 500), (200, 330), (90, 215)],
            ],
            start_corners=[(385, 682), (490, 682)],
            end_corners=[(30, 212), (30, 160)],
        ),
        FontStroke(
            drop_count=12,
            curves=[
                [(130, 203), (530, 203)],
            ],
            end_corners=[(576, 246), (576, 158)],
        ),
        FontStroke(
            drop_count=12,
            curves=[
                [(444, 560), (444, 60)],
            ],
            end_corners=[(396, 18), (492, 18)],
        ),
    ],
    5: [
        FontStroke(
            drop_count=12,
            curves=[
                [(440, 635), (157, 635)],
                [(155, 600), (142, 400)],
            ],
            start_corners=[(480, 682), (480, 588)],
            end_corners=[(96, 356), (180, 315)],
        ),
        FontStroke(
            drop_count=24,
            curves=[
                [
                    (200, 375), (260, 398), (320, 402), (400, 375), (455, 320),
                    (476, 235), (455, 140), (390, 75), (280, 52), (190, 70), (120, 105),
                ],
            ],
            end_corners=[(120, 138), (76, 64)],
        ),
    ],
    6: [
        FontStroke(
            drop_count=13,
            curves=[
                [
                    (430, 640), (320, 595), (220, 520), (155, 420), (130, 300),
                    (128, 215),
                ],
            ],
            start_corners=[(454, 690), (454, 604)],
        ),
        FontStroke(
            drop_count=23,
            is_loop=True,
            curves=[
                [
                    (128, 215), (150, 120), (215, 68), (315, 52), (415, 68), (480, 120),
                    (500, 215), (480, 310), (420, 362), (330, 381), (220, 350),
                    (150, 300),
                ],
            ],
        ),
    ],
    7: [
        FontStroke(
            drop_count=12,
            curves=[
                [(70, 635), (420, 635)],
            ],
            start_corners=[(40, 682), (40, 588)],
            end_corners=[(486, 682), (488, 590)],
        ),
        FontStroke(
            drop_count=24,
            curves=[
                [(410, 580), (330, 450), (265, 280), (238, 150), (234, 50)],
            ],
            end_corners=[(186, 18), (284, 18)],
        ),
    ],
    8: [
        FontStroke(
            drop_count=17,
            is_loop=True,
            curves=[
                [
                    (314, 378), (388, 405), (450, 450), (472, 520), (463, 590),
                    (408, 635), (314, 652), (220, 635), (165, 590), (157, 520),
                    (180, 450), (240, 405),
                ],
            ],
        ),
        FontStroke(
            drop_count=19,
            is_loop=True,
            curves=[
                [
                    (314, 378), (215, 350), (150, 300), (130, 215), (150, 120),
                    (215, 68), (314, 50), (415, 68), (480, 120), (500, 215), (478, 300),
                    (413, 350),
                ],
            ],
        ),
    ],
    9: [
        FontStroke(
            drop_count=13,
            curves=[
                [(184, 60), (294, 105), (394, 180), (459, 280), (484, 400), (486, 485)],
            ],
            start_corners=[(160, 10), (160, 96)],
        ),
        FontStroke(
            drop_count=23,
            is_loop=True,
            curves=[
                [
                    (486, 485), (464, 580), (399, 632), (299, 648), (199, 632),
                    (134, 580), (114, 485), (134, 390), (194, 338), (284, 319),
                    (394, 350), (464, 400),
                ],
            ],
        ),
    ],
}
