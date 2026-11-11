"""Face parts and headphones: eyes, lids, brows, nose, mustache, headphones."""
import math

import bmesh
from mathutils import Matrix, Vector

import body
import kit

EYE_C = Vector((0.090, -0.250, 1.590))       # left eye centre
EYE_R = 0.044
NOSE_C = Vector((0.0, -0.342, 1.532))
EAR_C = Vector((0.238, -0.020, 1.535))       # left ear, on the head surface

BROW_PATH = [(0.036, -0.320, 1.624), (0.068, -0.326, 1.652), (0.114, -0.310, 1.668),
             (0.160, -0.276, 1.658), (0.190, -0.240, 1.632)]
BROW_R = [0.022, 0.036, 0.036, 0.027, 0.012]

STACHE_HALF = [(0.000, -0.338, 1.486), (0.060, -0.340, 1.478), (0.125, -0.316, 1.456),
               (0.185, -0.276, 1.434), (0.234, -0.232, 1.434), (0.262, -0.196, 1.462),
               (0.268, -0.178, 1.498), (0.252, -0.170, 1.526)]
STACHE_R = [0.042, 0.054, 0.052, 0.043, 0.032, 0.022, 0.013, 0.006]


# the whole face follows the head scale of the body
K = body.HEAD_SCALE
EYE_C = body.head_xf(EYE_C)
EYE_R *= K
NOSE_C = body.head_xf(NOSE_C)
EAR_C = body.head_xf(EAR_C)
BROW_PATH = [tuple(body.head_xf(p)) for p in BROW_PATH]
BROW_R = [r * K for r in BROW_R]
STACHE_HALF = [tuple(body.head_xf(p)) for p in STACHE_HALF]
STACHE_R = [r * K for r in STACHE_R]


def build_eye(col):
    bm = kit.new_bm()
    kit.uv_sphere(bm, EYE_C, EYE_R, 16, 10)
    return kit.new_object("Eye.L", bm, col)


def build_pupil(col):
    bm = kit.new_bm()
    c = EYE_C + Vector((0, -EYE_R + 0.002, 0))
    kit.uv_sphere(bm, c, 0.0185 * K, 12, 6, scale=(1, 0.28, 1))
    return kit.new_object("Pupil.L", bm, col)


def build_highlight(col):
    bm = kit.new_bm()
    c = EYE_C + Vector((0.007, -EYE_R - 0.0025, 0.008))
    kit.uv_sphere(bm, c, 0.0065 * K, 8, 5, scale=(1, 0.4, 1))
    return kit.new_object("Highlight.L", bm, col)


def _lid(name, col, upper):
    """Spherical cap just outside the eyeball."""
    bm = kit.new_bm()
    r = EYE_R + 0.0045
    n_seg, n_ring = 12, 5
    rings = []
    for i in range(n_ring + 1):
        # elevation from the cap edge to the pole, around the X axis of the eye
        t = i / n_ring
        if upper:
            a0, a1 = math.radians(30), math.radians(100)
        else:
            a0, a1 = math.radians(-42), math.radians(-100)
        el = kit.lerp(a0, a1, t)
        ring = []
        for k in range(n_seg + 1):
            az = math.radians(kit.lerp(-88, 88, k / n_seg))
            # direction: forward is -Y, elevation tilts towards +Z
            d = Vector((math.sin(az) * math.cos(el) if False else math.sin(az), -math.cos(az) * math.cos(el), math.cos(az) * math.sin(el)))
            d.normalize()
            ring.append(bm.verts.new(EYE_C + d * r))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        kit.bridge(bm, a, b, closed=False)
    ob = kit.new_object(name, bm, col)
    kit.add_solidify(ob, 0.006, offset=1.0)
    kit.add_subsurf(ob, 1)
    return ob


def build_lid_upper(col):
    return _lid("LidUpper.L", col, True)


def build_lid_lower(col):
    return _lid("LidLower.L", col, False)


def build_brow(col):
    bm = kit.new_bm()
    path = kit.catmull([Vector(p) for p in BROW_PATH], 3)
    m = len(path)

    def rad(t):
        x = t * (len(BROW_R) - 1)
        i = min(int(x), len(BROW_R) - 2)
        return kit.lerp(BROW_R[i], BROW_R[i + 1], x - i)

    kit.tube_along(bm, path, rad, n=6, up_hint=Vector((0, 0, 1)), squash=(1.0, 0.8), phase=math.pi / 6)
    ob = kit.new_object("Brow.L", bm, col)
    kit.add_subsurf(ob)
    return ob


def build_nose(col):
    bm = kit.new_bm()
    kit.uv_sphere(bm, NOSE_C, 0.070 * K, 12, 8, scale=(1.06, 0.96, 0.94))
    for sx in (-1, 1):
        kit.uv_sphere(bm, NOSE_C + Vector((sx * 0.052, 0.030, -0.022)) * K, 0.038 * K, 10, 6)
    ob = kit.new_object("Nose", bm, col)
    kit.add_subsurf(ob, 1)
    return ob


def build_mustache(col):
    bm = kit.new_bm()
    l_side = bm.verts.layers.float.new("along")     # signed distance from the centre (x)
    left = [Vector(p) for p in STACHE_HALF]
    right = [Vector((-p.x, p.y, p.z)) for p in left[:0:-1]]
    ctrl = right + left
    radii = STACHE_R[:0:-1] + STACHE_R
    path = kit.catmull(ctrl, 4)

    def rad(t):
        x = t * (len(radii) - 1)
        i = min(int(x), len(radii) - 2)
        return kit.lerp(radii[i], radii[i + 1], x - i)

    kit.tube_along(bm, path, rad, n=8, up_hint=Vector((0, 0, 1)), squash=(1.0, 0.78))
    ob = kit.new_object("Mustache", bm, col)
    kit.add_subsurf(ob)
    return ob


def build_headphone_cup(col):
    """Left cup, lathe around +X. Material slots: 0 blue shell, 1 gold cap."""
    bm = kit.new_bm()
    prof = [(-0.012, 0.060), (-0.008, 0.102), (0.012, 0.120), (0.034, 0.120), (0.044, 0.108),
            (0.052, 0.114), (0.084, 0.114), (0.094, 0.100), (0.094, 0.084),
            (0.104, 0.082), (0.112, 0.070), (0.126, 0.040), (0.131, 0.0)]
    prof = [(h * K * 0.95, r * K * 0.90) for h, r in prof]
    mats = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1]
    kit.lathe(bm, EAR_C, Vector((1, 0, 0)), prof, n=16, mats=mats, crease=(4, 5, 7, 8, 9))
    ob = kit.new_object("HeadphoneCup.L", bm, col)
    kit.add_subsurf(ob)
    return ob


def build_headband(col):
    """Two leather arcs over the head, from cup to cup. Slots: 0 band, 1 pad."""
    bm = kit.new_bm()
    cx, cy, cz = 0.0, EAR_C.y + 0.045, EAR_C.z
    n = 22

    def arc(rx, rz, a0, a1):
        def fn(k):
            a = math.radians(kit.lerp(a0, a1, k / (n - 1)))
            p = Vector((cx + rx * math.cos(a), cy, cz + rz * math.sin(a)))
            nrm = Vector((math.cos(a) / rx, 0, math.sin(a) / rz)).normalized()
            return p, nrm
        return fn

    lp = kit.band(bm, arc(0.262 * K * body.HEAD_W, 0.236 * K, 12, 168), n, 0.0, 0.034, 0.040, up=Vector((0, 1, 0)), closed=False)
    for l in lp:
        kit.crease_edges(bm, kit.loop_edges(bm, l, closed=False), 0.5)
    f0 = set(bm.faces)
    lp = kit.band(bm, arc(0.290 * K * body.HEAD_W, 0.272 * K, 20, 160), n, 0.0, 0.026, 0.026, up=Vector((0, 1, 0)), closed=False)
    for l in lp:
        kit.crease_edges(bm, kit.loop_edges(bm, l, closed=False), 0.5)
    for f in bm.faces:
        if f not in f0:
            f.material_index = 1
    ob = kit.new_object("Headband", bm, col)
    kit.add_subsurf(ob)
    return ob


MOUTH_PATH = [(-0.088, -0.294, 1.352), (-0.048, -0.304, 1.376), (0.0, -0.308, 1.383),
              (0.048, -0.304, 1.376), (0.088, -0.294, 1.352)]


def build_mouth(col):
    """Grumpy mouth: a dark frown line just under the mustache. It follows the jaw."""
    bm = kit.new_bm()
    path = kit.catmull([body.head_xf(p) for p in MOUTH_PATH], 3)

    def rad(t):
        return 0.0085 * K * (0.45 + 0.55 * math.sin(math.pi * t))

    kit.tube_along(bm, path, rad, n=6, up_hint=Vector((0, 0, 1)), squash=(1.0, 0.7))
    ob = kit.new_object("Mouth", bm, col)
    kit.add_subsurf(ob, 1)
    return ob


def build_all(col):
    out = {}
    for mk in (build_eye, build_pupil, build_highlight, build_lid_upper, build_lid_lower,
               build_brow, build_headphone_cup):
        ob = mk(col)
        out[ob.name] = ob
        rname = ob.name[:-2] + ".R"
        out[rname] = kit.mirrored_copy(ob, rname, col)
    for mk in (build_nose, build_mustache, build_headband, build_mouth):
        ob = mk(col)
        out[ob.name] = ob
    return out
