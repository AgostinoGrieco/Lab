"""Gloves, boots and bandages. Left side is built, right side is mirrored."""
import math

import bmesh
from mathutils import Matrix, Vector

import body
import kit

# Joint positions recorded while building the left glove, used by the rig.
HAND = {}
FINGERS = ("thumb", "index", "middle", "ring", "pinky")


def hand_frame():
    """Left hand frame at the wrist: f fingers, n back of hand, s thumb side."""
    c, u, b, w = body.arm_frame(0.70)
    return body.WRIST.copy(), w, u, -b


def _quad_ring(center, lat, nrm, w, t):
    return [center - lat * w / 2 + nrm * t / 2, center + lat * w / 2 + nrm * t / 2,
            center + lat * w / 2 - nrm * t / 2, center - lat * w / 2 - nrm * t / 2]


def _match(base, pts):
    """Order pts (cyclic or mirrored) so they pair with the base quad corners."""
    best, best_d = None, 1e9
    for rev in (False, True):
        seq = pts[::-1] if rev else pts
        for sh in range(4):
            cand = seq[sh:] + seq[:sh]
            d = sum((cand[i] - base[i].co).length for i in range(4))
            if d < best_d:
                best, best_d = cand, d
    return best


def _extrude(bm, base, pts):
    new = [bm.verts.new(p) for p in _match(base, pts)]
    for k in range(4):
        bm.faces.new((base[k], base[(k + 1) % 4], new[(k + 1) % 4], new[k]))
    return new


def _finger(bm, base_face, name, start, direction, lateral, lengths, width, thick,
            curl=math.radians(8), layer=None, fid=0):
    """Extrude a 3-phalanx finger from a quad. Records joints in HAND[name]."""
    base = list(base_face.verts)
    bm.faces.remove(base_face)
    lat = lateral.normalized()
    d = direction.normalized()
    joints = [start.copy()]
    pos = start.copy()
    rot = Matrix.Rotation(curl, 3, lat)

    def ring(center, dvec, w, t):
        nrm = lat.cross(dvec).normalized()
        return _quad_ring(center, lat, nrm, w, t)

    cur = base
    seq = []                      # (distance on the finger, scale, joint id)
    L1, L2, L3 = lengths
    seq.append((0.010, 1.0, 0))
    seq.append((0.028, 1.0, 0))
    seq.append((L1 - 0.013, 0.97, 0))
    seq.append((L1, 0.95, 1))
    seq.append((L1 + 0.013, 0.97, 1))
    seq.append((L1 + L2 - 0.011, 0.94, 1))
    seq.append((L1 + L2, 0.92, 2))
    seq.append((L1 + L2 + 0.011, 0.93, 2))
    seq.append((L1 + L2 + L3 - 0.016, 0.88, 2))
    seq.append((L1 + L2 + L3, 0.55, 2))
    # walk along the bent finger
    seg_dir = [d, rot @ d, rot @ (rot @ d)]
    seg_start = [start, start + seg_dir[0] * L1, start + seg_dir[0] * L1 + seg_dir[1] * L2]
    bounds = [0.0, L1, L1 + L2]
    for dist, sc, _ in seq:
        if dist < L1:
            si = 0
        elif dist < L1 + L2:
            si = 1
        else:
            si = 2
        center = seg_start[si] + seg_dir[si] * (dist - bounds[si])
        dvec = seg_dir[si]
        # at a joint, turn the ring halfway
        for j, bpos in ((1, L1), (2, L1 + L2)):
            if abs(dist - bpos) < 1e-6:
                dvec = (seg_dir[j - 1] + seg_dir[j]).normalized()
        cur = _extrude(bm, cur, ring(center, dvec, width * sc, thick * sc))
        if layer is not None:
            for v in cur:
                v[layer[0]] = fid
                v[layer[1]] = dist
    bm.faces.new(cur)
    tip = seg_start[2] + seg_dir[2] * L3
    HAND[name] = [seg_start[0].copy(), seg_start[1].copy(), seg_start[2].copy(), tip.copy()]
    HAND[name + "_lat"] = lat.copy()
    HAND[name + "_len"] = (L1, L2, L3)


def build_glove(col):
    """Left glove: palm, five fingers, cuff. Returns the object."""
    W, f, n, s = hand_frame()
    bm = kit.new_bm()
    l_f = bm.verts.layers.int.new("finger")     # 0 palm, 1..5 thumb..pinky, 9 cuff
    l_s = bm.verts.layers.float.new("fdist")    # distance from the knuckle along the finger

    # palm rings: (distance along f, width, thickness)
    spec = [(-0.005, 0.190, 0.125), (0.055, 0.272, 0.136), (0.130, 0.305, 0.136), (0.205, 0.312, 0.106)]
    rings = []
    for a, wd, th in spec:
        c = W + f * a
        top = [c + s * (wd * (i / 4.0 - 0.5)) + n * th / 2 for i in range(5)]
        bot = [c + s * (wd * (i / 4.0 - 0.5)) - n * th / 2 for i in range(5)]
        ring = [bm.verts.new(p) for p in top] + [bm.verts.new(p) for p in bot[::-1]]
        rings.append(ring)
    for ra, rb in zip(rings, rings[1:]):
        kit.bridge(bm, ra, rb)
    # wrist cap
    r0 = rings[0]
    for i in range(4):
        bm.faces.new((r0[i], r0[i + 1], r0[9 - i - 1], r0[9 - i]))
    # knuckle faces -> fingers
    r3 = rings[3]
    knuckle = []
    for i in range(4):
        knuckle.append(bm.faces.new((r3[i], r3[i + 1], r3[9 - i - 1], r3[9 - i])))
    kn_c = W + f * spec[3][0]
    wd = spec[3][1]
    names = ("pinky", "ring", "middle", "index")
    scale = {"pinky": 0.80, "ring": 0.95, "middle": 1.0, "index": 0.93}
    spread = {"pinky": -9, "ring": -3, "middle": 2, "index": 7}
    for i, name in enumerate(names):
        start = kn_c + s * (wd * ((i + 0.5) / 4.0 - 0.5))
        d = Matrix.Rotation(math.radians(spread[name]), 3, n) @ f
        k = scale[name]
        _finger(bm, knuckle[i], name, start, d, s.copy(),
                (0.088 * k, 0.066 * k, 0.056 * k), wd / 4 * 0.88, 0.076,
                layer=(l_f, l_s), fid={"index": 2, "middle": 3, "ring": 4, "pinky": 5}[name])
    # thumb from the side face between palm rings 1 and 2 (thumb side)
    side = bm.faces.get((rings[1][4], rings[2][4], rings[2][5], rings[1][5]))
    start = (rings[1][4].co + rings[2][4].co + rings[2][5].co + rings[1][5].co) / 4
    d = (s * 0.78 + f * 0.55 - n * 0.28).normalized()
    flex = (f * 0.55 - n * 0.75 - s * 0.35).normalized()
    lat = d.cross(flex).normalized()
    _finger(bm, side, "thumb", start, d, lat, (0.078, 0.064, 0.056), 0.084, 0.080,
            curl=math.radians(10), layer=(l_f, l_s), fid=1)

    # cuff: lathe-like band around the wrist
    prof = [(0.580, 0.150), (0.572, 0.192), (0.640, 0.180), (0.708, 0.160), (0.712, 0.085)]
    crings = []
    for sdist, r in prof:
        c, u, b, w = body.arm_frame(sdist)
        ring = [bm.verts.new(c + u * (r * math.cos(2 * math.pi * k / 12)) + b * (r * math.sin(2 * math.pi * k / 12)))
                for k in range(12)]
        for v in ring:
            v[l_f] = 9
        crings.append(ring)
    kit.loft(bm, crings)
    kit.cap_quads(bm, crings[-1], body.arm_frame(0.712)[0])[l_f] = 9
    kit.cap_quads(bm, crings[0], body.arm_frame(0.575)[0])[l_f] = 9
    kit.crease_edges(bm, kit.loop_edges(bm, crings[1]) + kit.loop_edges(bm, crings[3]), 0.75)

    HAND["wrist"] = W.copy()
    HAND["f"], HAND["n"], HAND["s"] = f.copy(), n.copy(), s.copy()
    HAND["palm_end"] = kn_c.copy()
    ob = kit.new_object("Glove.L", bm, col)
    kit.add_subsurf(ob)
    return ob


def build_cuff_stitches(col):
    """Small stitches along the upper edge of the left glove cuff."""
    bm = kit.new_bm()
    for k in range(10):
        phi = 2 * math.pi * (k + 0.5) / 10
        c, u, b, w = body.arm_frame(0.596)
        nrm = u * math.cos(phi) + b * math.sin(phi)
        p = c + nrm * 0.189
        tang = nrm.cross(w).normalized()
        m = Matrix((tang, w, nrm)).transposed().to_4x4()
        m.translation = p
        kit.box(bm, (0, 0, 0), (0.009, 0.034, 0.005), matrix=m)
    ob = kit.new_object("GloveStitches.L", bm, col, smooth=False)
    return ob


BOOT_RINGS = [
    # centre (x, y, z), tilt deg, rx, rr
    ((0.283, -0.024, 0.338), 0, 0.158, 0.158),
    ((0.300, -0.015, 0.270), 0, 0.140, 0.143),
    ((0.322, -0.006, 0.200), 8, 0.124, 0.130),
    ((0.336, -0.010, 0.150), 35, 0.126, 0.150),
    ((0.340, -0.050, 0.118), 65, 0.132, 0.138),
    ((0.342, -0.130, 0.105), 90, 0.142, 0.098),
    ((0.343, -0.225, 0.098), 90, 0.150, 0.092),
    ((0.343, -0.305, 0.090), 90, 0.138, 0.078),
]
SOLE_TOP = 0.050
FOOT = {"ankle": Vector((0.340, 0.0, 0.115)), "ball": Vector((0.343, -0.235, 0.050)),
        "toe": Vector((0.343, -0.375, 0.050)), "heel": Vector((0.340, 0.135, 0.0))}


def build_boot(col):
    bm = kit.new_bm()
    l_r = bm.verts.layers.int.new("ring")
    n = 12
    rings = []
    for idx, (c, tilt, rx, rr) in enumerate(BOOT_RINGS):
        t = math.radians(tilt)
        a = Vector((0, math.cos(t), -math.sin(t)))
        ring = []
        for k in range(n):
            beta = 2 * math.pi * k / n
            p = Vector(c) + Vector((1, 0, 0)) * (rx * math.sin(beta)) - a * (rr * math.cos(beta))
            p.z = max(p.z, SOLE_TOP - 0.005)
            v = bm.verts.new(p)
            v[l_r] = idx
            ring.append(v)
        rings.append(ring)
    kit.loft(bm, rings)
    tip = kit.cap_quads(bm, rings[-1], (0.343, -0.362, 0.084))
    tip[l_r] = len(BOOT_RINGS)
    # inner lip so the opening is not paper thin
    c0 = Vector(BOOT_RINGS[0][0])
    lip = [bm.verts.new(c0 + (v.co - c0) * 0.86 + Vector((0, 0, -0.012))) for v in rings[0]]
    for v in lip:
        v[l_r] = 0
    kit.bridge(bm, lip, rings[0])
    ob = kit.new_object("Boot.L", bm, col)
    kit.add_subsurf(ob)
    return ob


def build_boot_cuff(col):
    """Folded cuff at the top of the left boot, shaped on the boot's own rings."""
    bm = kit.new_bm()

    def ring_at(f, scale):
        (c0, t0, rx0, rr0), (c1, t1, rx1, rr1) = BOOT_RINGS[0], BOOT_RINGS[1]
        c = Vector(c0).lerp(Vector(c1), f)
        rx, rr = kit.lerp(rx0, rx1, f) * scale, kit.lerp(rr0, rr1, f) * scale
        return [bm.verts.new(c + Vector((rx * math.sin(2 * math.pi * k / 12), -rr * math.cos(2 * math.pi * k / 12), 0)))
                for k in range(12)]

    prof = [(-0.08, 0.93), (-0.15, 1.15), (0.35, 1.150), (0.92, 1.13), (0.98, 0.97)]
    rings = [ring_at(f, sc) for f, sc in prof]
    kit.loft(bm, rings)
    kit.bridge(bm, rings[-1], rings[0])
    kit.crease_edges(bm, kit.loop_edges(bm, rings[1]) + kit.loop_edges(bm, rings[3]), 0.7)
    ob = kit.new_object("BootCuff.L", bm, col)
    kit.add_subsurf(ob)
    return ob


def build_sole(col):
    bm = kit.new_bm()
    n = 20
    cx, cy = 0.343, -0.118
    top, bot = [], []
    for k in range(n):
        a = 2 * math.pi * k / n
        x = cx + 0.162 * kit.spow(math.sin(a), 2 / 3.0)
        y = cy + 0.262 * kit.spow(-math.cos(a), 2 / 2.8)
        # slightly narrower heel
        if y > cy:
            x = cx + (x - cx) * 0.9
        top.append(bm.verts.new((x, y, SOLE_TOP)))
        bot.append(bm.verts.new((x, y, 0.0)))
    kit.bridge(bm, bot, top)
    bm.faces.new(top)
    bm.faces.new(bot[::-1])
    ob = kit.new_object("Sole.L", bm, col, smooth=True)
    kit.add_bevel(ob, 0.014, 3)
    return ob


def _wrap_tube(bm, point_fn, s0, s1, wraps, n, base_off, step, tilt, layer_tag=None):
    """Bandage: stepped overlapping wraps along a limb.

    point_fn(s, angle, offset) gives the limb surface. Returns rings.
    """
    rings = []
    span = (s1 - s0) / wraps
    stations = [(s0 - 0.004 * (1 if s1 > s0 else -1), 0.001, 0.0)]
    for j in range(wraps):
        a = s0 + span * j
        sign = 1 if j % 2 == 0 else -1
        stations.append((a + span * 0.04, base_off + step, sign * tilt))
        stations.append((a + span * 0.55, base_off + step * 0.55, sign * tilt))
        stations.append((a + span * 0.98, base_off, sign * tilt))
    stations.append((s1 + 0.004 * (1 if s1 > s0 else -1), 0.001, 0.0))
    crease = []
    for idx, (sv, off, tl) in enumerate(stations):
        ring = []
        for k in range(n):
            ang = 2 * math.pi * k / n
            ring.append(bm.verts.new(point_fn(sv + tl * math.cos(ang), ang, off)))
        rings.append(ring)
        if idx % 3 == 1:
            crease.append(ring)
    kit.loft(bm, rings)
    for r in crease:
        kit.crease_edges(bm, kit.loop_edges(bm, r), 0.55)
    return rings


def build_arm_bandage(col):
    bm = kit.new_bm()
    _wrap_tube(bm, body.arm_point, 0.388, 0.574, 5, 12, 0.014, 0.012, 0.008)
    ob = kit.new_object("BandageArm.L", bm, col)
    kit.add_subsurf(ob)
    return ob


def build_leg_bandage(col):
    bm = kit.new_bm()

    def fn(z, ang, off):
        # level slices of the leaning leg, so the lower edge meets the boot cuff all around
        zz = z
        for _ in range(4):
            zz += z - body.leg_point(zz, ang, off).z
        return body.leg_point(zz, ang, off)

    _wrap_tube(bm, fn, 0.458, 0.366, 3, 12, 0.012, 0.011, 0.004)
    ob = kit.new_object("BandageLeg.L", bm, col)
    kit.add_subsurf(ob)
    return ob


def build_all(col):
    """Builds left parts and their mirrored right copies. Returns dict of objects."""
    out = {}
    makers = [build_glove, build_cuff_stitches, build_boot, build_boot_cuff, build_sole,
              build_arm_bandage, build_leg_bandage]
    for mk in makers:
        ob = mk(col)
        out[ob.name] = ob
        rname = ob.name[:-2] + ".R"
        out[rname] = kit.mirrored_copy(ob, rname, col)
    return out
