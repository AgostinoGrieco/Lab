"""Body: one connected mesh (torso, head, arms, legs) built from lofted rings.

The half body (x >= 0) is built and mirrored. Vertices carry three int layers
(part, ring, col) so that weights can be fixed later by region.
"""
import math

import bmesh
from mathutils import Vector

import kit
from kit import lerp, spow

NCOL = 16          # torso / head columns (full ring)
PART_TORSO, PART_HEAD, PART_ARM, PART_LEG = 0, 1, 2, 3

# name, (yf, zf) front point, (ys, zs) side point, (yb, zb) back point, rx, superellipse p
RINGS = [
    ("crotch",    (-0.235, 0.500), (0.000, 0.500), (0.245, 0.500), 0.330, 2.3),
    ("hipA",      (-0.255, 0.555), (0.000, 0.555), (0.260, 0.555), 0.350, 2.3),
    ("hipB",      (-0.275, 0.620), (0.000, 0.620), (0.265, 0.620), 0.365, 2.3),
    ("belly",     (-0.300, 0.740), (0.000, 0.740), (0.260, 0.740), 0.375, 2.3),
    ("belt",      (-0.310, 0.860), (0.000, 0.860), (0.250, 0.860), 0.380, 2.3),
    ("waist",     (-0.310, 0.980), (0.000, 0.980), (0.250, 0.980), 0.392, 2.3),
    ("chest0",    (-0.310, 1.070), (0.000, 1.080), (0.262, 1.080), 0.415, 2.4),
    ("holeA",     (-0.310, 1.140), (0.000, 1.170), (0.272, 1.170), 0.445, 2.5),
    ("holeB",     (-0.296, 1.210), (0.000, 1.290), (0.278, 1.280), 0.475, 2.5),
    ("holeC",     (-0.250, 1.262), (0.000, 1.405), (0.268, 1.372), 0.440, 2.4),
    ("trap",      (-0.195, 1.296), (0.000, 1.440), (0.235, 1.430), 0.335, 2.2),
    ("neck",      (-0.170, 1.300), (-0.010, 1.440), (0.205, 1.465), 0.225, 2.1),
    ("underchin", (-0.215, 1.292), (-0.020, 1.455), (0.200, 1.490), 0.230, 2.2),
    ("chinB",     (-0.272, 1.296), (-0.030, 1.470), (0.200, 1.510), 0.236, 2.4),
    ("chinF",     (-0.303, 1.320), (-0.035, 1.490), (0.205, 1.530), 0.241, 2.3),
    ("lipL",      (-0.310, 1.346), (-0.040, 1.505), (0.210, 1.545), 0.243, 2.3),
    ("mouthL",    (-0.307, 1.358), (-0.040, 1.512), (0.210, 1.552), 0.243, 2.3),
    ("mouthU",    (-0.307, 1.362), (-0.040, 1.515), (0.210, 1.555), 0.243, 2.3),
    ("lipU",      (-0.309, 1.380), (-0.040, 1.520), (0.210, 1.560), 0.244, 2.3),
    ("cheek",     (-0.310, 1.475), (-0.040, 1.550), (0.215, 1.585), 0.246, 2.25),
    ("eye",       (-0.296, 1.585), (-0.040, 1.600), (0.215, 1.620), 0.236, 2.3),
    ("brow",      (-0.296, 1.640), (-0.035, 1.645), (0.210, 1.655), 0.226, 2.2),
    ("forehead",  (-0.255, 1.702), (-0.030, 1.706), (0.180, 1.706), 0.186, 2.0),
    ("crown",     (-0.150, 1.746), (-0.030, 1.748), (0.090, 1.746), 0.112, 2.0),
]
RIDX = {r[0]: i for i, r in enumerate(RINGS)}
HEAD_START = RIDX["underchin"]
HEAD_SCALE = 1.12
HEAD_W = 0.80              # the head is narrower than deep: long face, heavy jaw
HEAD_PIVOT = Vector((0.0, -0.02, 1.44))


def head_xf(p, k=HEAD_SCALE):
    """Scale a head-space point about the neck pivot (bigger head, same neck)."""
    p = Vector(p)
    q = HEAD_PIVOT + (p - HEAD_PIVOT) * k
    if k == HEAD_SCALE:
        q.x = HEAD_PIVOT.x + (p.x - HEAD_PIVOT.x) * k * HEAD_W
    return q


def _scale_ring(r, k):
    pts = []
    for y, z in r[1:4]:
        q = head_xf((0.0, y, z), k)
        pts.append((q.y, q.z))
    return (r[0], pts[0], pts[1], pts[2], r[4] * k * (HEAD_W if k == HEAD_SCALE else 1.0), r[5])


RINGS = [(_scale_ring(r, HEAD_SCALE) if i >= HEAD_START else r) for i, r in enumerate(RINGS)]
RINGS[RIDX["neck"]] = _scale_ring(RINGS[RIDX["neck"]], 1.04)
HEAD_TOP = head_xf((0.0, -0.03, 1.762))

# arm (left side): shoulder, elbow, wrist
ARM_DOWN = math.radians(40)
SHOULDER = Vector((0.520, 0.0, 1.305))
D_UPPER = Vector((math.cos(ARM_DOWN), 0.0, -math.sin(ARM_DOWN)))
D_FORE = Vector((0.755, -0.17, -0.633)).normalized()
UPPER_LEN, FORE_LEN = 0.36, 0.33
ELBOW = SHOULDER + D_UPPER * UPPER_LEN
WRIST = ELBOW + D_FORE * FORE_LEN
ARM_N = 8
# (name, s along the arm, radius)
ARM_RINGS = [
    ("sh0", 0.035, 0.182), ("delt", 0.115, 0.216), ("sh2", 0.200, 0.200),
    ("bicep", 0.265, 0.200),
    ("el1", 0.325, 0.176), ("el2", 0.360, 0.168), ("el3", 0.395, 0.174),
    ("fore1", 0.465, 0.204), ("fore2", 0.560, 0.176),
    ("wr1", 0.625, 0.100), ("wr2", 0.645, 0.084), ("wr3", 0.665, 0.074),
]

# leg (left side): centre line by height
LEG_N = 12
HIP = Vector((0.200, 0.000, 0.540))
KNEE = Vector((0.270, -0.030, 0.380))
ANKLE = Vector((0.340, 0.000, 0.115))
LEG_LINE = [Vector((0.200, 0.0, 0.500)), KNEE, ANKLE, Vector((0.345, 0.0, 0.080))]
# (name, z, radius)
LEG_RINGS = [
    ("th1", 0.468, 0.166), ("th2", 0.440, 0.157),
    ("kn1", 0.410, 0.144), ("kn2", 0.380, 0.139), ("kn3", 0.350, 0.141),
    ("calf", 0.290, 0.124), ("shin", 0.210, 0.106),
    ("an1", 0.155, 0.100), ("an2", 0.125, 0.095), ("an3", 0.095, 0.090),
]


# ----------------------------------------------------------------------------
# analytic surfaces (also used by the clothes)
# ----------------------------------------------------------------------------
def ring_spec(t):
    t = max(0.0, min(len(RINGS) - 1.0, t))
    i = min(int(t), len(RINGS) - 2)
    f = t - i
    a, b = RINGS[i], RINGS[i + 1]
    out = []
    for k in (1, 2, 3):
        out.append((lerp(a[k][0], b[k][0], f), lerp(a[k][1], b[k][1], f)))
    out.append(lerp(a[4], b[4], f))
    out.append(lerp(a[5], b[5], f))
    return out


def surf_raw(theta, t):
    (yf, zf), (ys, zs), (yb, zb), rx, p = ring_spec(t)
    c, s = math.cos(theta), math.sin(theta)
    e = 2.0 / p
    x = rx * spow(s, e)
    k = abs(c) ** e
    kz = abs(c) ** 1.6
    if c >= 0:
        return Vector((x, ys + (yf - ys) * k, zs + (zf - zs) * kz))
    return Vector((x, ys + (yb - ys) * k, zs + (zb - zs) * kz))


def surf_normal(theta, t):
    d = 1e-3
    a = surf_raw(theta + d, t) - surf_raw(theta - d, t)
    b = surf_raw(theta, min(t + 0.05, len(RINGS) - 1)) - surf_raw(theta, max(t - 0.05, 0))
    n = a.cross(b)
    if n.length < 1e-9:
        return Vector((math.sin(theta), -math.cos(theta), 0))
    n.normalize()
    ref = Vector((math.sin(theta), -math.cos(theta), 0))
    if n.dot(ref) < 0:
        n = -n
    return n


def surf(theta, t, offset=0.0):
    """Point of the torso/head surface. theta 0 = front, 90 deg = left (+X)."""
    p = surf_raw(theta, t)
    if offset:
        p = p + surf_normal(theta, t) * offset
    return p


def t_of_z(z, side=True):
    """Ring parameter whose side point is at height z (torso part only)."""
    for i in range(len(RINGS) - 1):
        z0, z1 = RINGS[i][2][1], RINGS[i + 1][2][1]
        if z0 <= z <= z1 and z1 > z0:
            return i + (z - z0) / (z1 - z0)
    return 0.0 if z < RINGS[0][2][1] else len(RINGS) - 1.0


def arm_frame(s):
    """Centre and frame (up u, back b, axis w) of the left arm at distance s.

    Near the torso the frame leans halfway between the torso side and the arm
    axis, so the first ring meets the arm hole cleanly.
    """
    blend = kit.smoothstep(UPPER_LEN - 0.05, UPPER_LEN + 0.05, s)
    w = D_UPPER.lerp(D_FORE, blend).normalized()
    if s <= UPPER_LEN:
        c = SHOULDER + D_UPPER * s
    else:
        c = ELBOW + D_FORE * (s - UPPER_LEN)
    k = 1.0 - kit.smoothstep(0.035, 0.11, s)
    if k > 0:
        w0 = (Vector((1, 0, 0)) + D_UPPER).normalized()
        c0 = SHOULDER + Vector((0.030, 0.0, -0.010)) + D_UPPER * (s - 0.035)
        w = w.lerp(w0, k).normalized()
        c = c.lerp(c0, k)
    b = Vector((0, 1, 0)) - w * w.y
    b.normalize()
    u = b.cross(w)
    if u.z < 0:
        u = -u
    return c, u, b, w


def arm_radius(s):
    table = [(0.0, 0.180)] + [(r[1], r[2]) for r in ARM_RINGS[:9]] + [(0.60, 0.168), (0.74, 0.150)]
    return kit.interp_table(table, s)


def arm_point(s, phi, offset=0.0):
    """Left arm surface. phi 0 = top, 90 deg = back."""
    c, u, b, w = arm_frame(s)
    r = arm_radius(s) + offset
    return c + u * (r * math.cos(phi)) + b * (r * math.sin(phi))


def leg_center(z):
    pts = LEG_LINE
    for a, b in zip(pts, pts[1:]):
        if b.z <= z <= a.z:
            f = (a.z - z) / (a.z - b.z)
            return a.lerp(b, f), (b - a).normalized()
    if z > pts[0].z:
        return pts[0].copy(), (pts[1] - pts[0]).normalized()
    return pts[-1].copy(), (pts[-1] - pts[-2]).normalized()


def leg_axis(z):
    """Blended axis so rings turn smoothly around the knee."""
    a0 = (KNEE - LEG_LINE[0]).normalized()
    a1 = (ANKLE - KNEE).normalized()
    f = kit.smoothstep(KNEE.z + 0.05, KNEE.z - 0.05, z)
    return a0.lerp(a1, f).normalized()


def leg_radius(z):
    table = sorted([(0.50, 0.17)] + [(r[1], r[2]) for r in LEG_RINGS] + [(0.06, 0.088)])
    return kit.interp_table(table, z)


def leg_point(z, ang, offset=0.0):
    """Left leg surface. ang 0 = front, 90 deg = outer side (+X)."""
    c, _ = leg_center(z)
    w = leg_axis(z)
    f = Vector((0, -1, 0)) - w * (-w.y)
    f.normalize()
    sdir = f.cross(w)
    if sdir.x < 0:
        sdir = -sdir
    r = leg_radius(z) + offset
    return c + sdir * (r * math.sin(ang)) + f * (r * math.cos(ang))


# ----------------------------------------------------------------------------
# build
# ----------------------------------------------------------------------------
def build(col):
    bm = kit.new_bm()
    l_part = bm.verts.layers.int.new("part")
    l_ring = bm.verts.layers.int.new("ring")
    l_col = bm.verts.layers.int.new("col")

    def tag(v, part, ring, c):
        v[l_part], v[l_ring], v[l_col] = part, ring, c

    half = NCOL // 2
    nr = len(RINGS)
    grid = []
    for r in range(nr):
        row = []
        for c in range(half + 1):
            theta = math.pi * c / half
            v = bm.verts.new(surf(theta, float(r)))
            if c in (0, half):
                v.co.x = 0.0
            tag(v, PART_HEAD if r >= HEAD_START else PART_TORSO, r, c)
            row.append(v)
        grid.append(row)

    # --- face shaping on the cage (front columns) ---------------------------
    def push(name, c, dy=0.0, dz=0.0, dn=0.0):
        r = RIDX[name]
        v = grid[r][c]
        if dn:
            v.co += surf_normal(math.pi * c / half, float(r)) * dn
        v.co.y += dy
        v.co.z += dz

    # mouth: crease pushed in on the two front columns, corners pulled down (frown)
    for name in ("mouthL", "mouthU"):
        push(name, 0, dy=0.034)
        push(name, 1, dy=0.020)
    for name, k in (("lipL", 1.0), ("mouthL", 1.0), ("mouthU", 1.0), ("lipU", 0.8)):
        push(name, 1, dz=-0.012 * k)
        push(name, 2, dz=-0.026 * k)
    push("lipL", 0, dn=0.016)
    push("lipL", 1, dn=0.006)          # pouting lower lip
    push("chinF", 0, dn=0.008)
    push("chinF", 1, dn=0.004)
    # eye sockets, brow ridge, cheeks
    push("eye", 1, dn=-0.020)
    push("eye", 0, dn=-0.006)
    push("brow", 1, dn=0.010)
    push("brow", 0, dn=0.004)
    push("cheek", 1, dn=0.012)
    push("cheek", 2, dn=0.016)
    push("lipU", 2, dn=0.008)
    # chest: pecs and the cleavage line
    for name in ("holeA", "holeB"):
        push(name, 1, dn=0.018)
        push(name, 0, dn=-0.012)
    push("chest0", 1, dn=0.008)
    push("belly", 0, dn=0.012)
    push("belt", 0, dn=0.010)

    # --- torso / head faces, leaving the arm hole ----------------------------
    hA, hB, hC = RIDX["holeA"], RIDX["holeB"], RIDX["holeC"]
    mouth_faces = []
    for r in range(nr - 1):
        for c in range(half):
            if r in (hA, hB) and c in (3, 4):
                continue
            f = bm.faces.new((grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]))
            if r == RIDX["mouthL"] and c in (0, 1):
                mouth_faces.append(f)
    bm.verts.remove(grid[hB][4])

    # --- head cap: half of a 4x4 quad patch -----------------------------------
    top = grid[nr - 1]                   # 9 verts, front -> back
    crown = RINGS[-1]
    inner = {}
    for i in (2, 3):
        for j in (1, 2, 3):
            u = (i - 2) / 2.0
            w = (j - 2) / 2.0
            x = u * crown[4] * 1.05
            y = crown[2][0] + w * 0.120 * 1.05 * HEAD_SCALE
            z = HEAD_TOP.z - 0.014 * (u * u + w * w) * 4 * 0.5
            v = bm.verts.new((x, y, z))
            tag(v, PART_HEAD, nr, i)
            inner[(i, j)] = v

    def gv(i, j):
        if (i, j) in inner:
            return inner[(i, j)]
        per = {(2, 0): 0, (3, 0): 1, (4, 0): 2, (4, 1): 3, (4, 2): 4,
               (4, 3): 5, (4, 4): 6, (3, 4): 7, (2, 4): 8}
        return top[per[(i, j)]]

    for i in (2, 3):
        for j in range(4):
            bm.faces.new((gv(i, j), gv(i + 1, j), gv(i + 1, j + 1), gv(i, j + 1)))

    # --- arm --------------------------------------------------------------------
    hole = [grid[hC][4], grid[hC][5], grid[hB][5], grid[hA][5],
            grid[hA][4], grid[hA][3], grid[hB][3], grid[hC][3]]
    prev = hole
    arm_rings = []
    for idx, (name, s, r) in enumerate(ARM_RINGS):
        c, u, b, w = arm_frame(s)
        ring = []
        for k in range(ARM_N):
            phi = 2 * math.pi * k / ARM_N
            rr = r
            if name in ("delt", "sh2") and k in (0, 1, 7):
                rr *= 1.04                      # deltoid cap
            if name == "bicep" and k in (5, 6, 7):
                rr *= 1.05                      # biceps, front
            if name == "fore1" and k in (0, 1, 2):
                rr *= 1.05                      # forearm extensors
            v = bm.verts.new(c + u * (rr * math.cos(phi)) + b * (rr * math.sin(phi)))
            tag(v, PART_ARM, idx, k)
            ring.append(v)
        kit.bridge(bm, prev, ring)
        prev = ring
        arm_rings.append(ring)
    c, u, b, w = arm_frame(0.675)
    tip = kit.cap_quads(bm, prev, c + w * 0.01)
    tag(tip, PART_ARM, len(ARM_RINGS), 0)

    # --- crotch strip and leg -------------------------------------------------
    crotch = []
    for k, (y, z) in enumerate(((-0.13, 0.468), (0.0, 0.452), (0.135, 0.468))):
        v = bm.verts.new((0.0, y, z))
        tag(v, PART_TORSO, -1, k)
        crotch.append(v)
    c1, c2, c3 = crotch
    split = grid[0][:] + [c3, c2, c1]            # 12 verts
    prev = split
    for idx, (name, z, r) in enumerate(LEG_RINGS):
        ring = []
        for k in range(LEG_N):
            ang = math.radians(-30 + 30 * k)
            p = leg_point(z, ang)
            if name == "th1":
                # keep a small gap between the thighs
                p.x = max(p.x, 0.030)
            v = bm.verts.new(p)
            tag(v, PART_LEG, idx, k)
            ring.append(v)
        kit.bridge(bm, prev, ring)
        prev = ring
    cc, _ = leg_center(0.075)
    tip = kit.cap_quads(bm, prev, cc)
    tag(tip, PART_LEG, len(LEG_RINGS), 0)

    # --- mirror, materials slots, object -----------------------------------------
    for f in mouth_faces:
        f.material_index = 1
    kit.mirror_x(bm)
    ob = kit.new_object("Body", bm, col)
    kit.add_subsurf(ob)
    return ob


def loops_report(ob):
    """Count of edge loops around each joint, read back from the mesh layers."""
    me = ob.data
    part = me.attributes["part"].data
    ring = me.attributes["ring"].data
    arm = sorted({ring[i].value for i in range(len(me.vertices)) if part[i].value == PART_ARM})
    leg = sorted({ring[i].value for i in range(len(me.vertices)) if part[i].value == PART_LEG})
    names_a = [r[0] for r in ARM_RINGS]
    names_l = [r[0] for r in LEG_RINGS]
    return {
        "shoulder": ["hole", "sh0", "delt", "sh2"],
        "elbow": [n for n in names_a if n.startswith("el")],
        "wrist": [n for n in names_a if n.startswith("wr")],
        "hip": ["split", "th1", "th2"],
        "knee": [n for n in names_l if n.startswith("kn")],
        "ankle": [n for n in names_l if n.startswith("an")],
        "spine": ["hipB", "belly", "belt", "waist", "chest0"],
        "neck": ["trap", "neck", "underchin"],
        "jaw": ["lipL", "mouthL", "mouthU", "lipU"],
        "arm_rings_in_mesh": len(arm), "leg_rings_in_mesh": len(leg),
    }
