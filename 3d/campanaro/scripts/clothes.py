"""Tunic, apron, belt with buckle, harness straps with buckles and rivets."""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

import body
import kit
from kit import spow

RID = body.RIDX
TUNIC_OFF = 0.014
TUNIC_THICK = 0.010
APRON_OFF = 0.032
BELT_Z = 0.86

# skirt rings below the belt: (yf, ys, yb, z, rx)
SKIRT = [
    (-0.335, 0.0, 0.282, 0.780, 0.405),
    (-0.368, 0.0, 0.312, 0.690, 0.445),
    (-0.400, 0.0, 0.346, 0.600, 0.488),
    (-0.425, 0.0, 0.372, 0.520, 0.522),
]
SKIRT_P = 2.3


def skirt_point(theta, row, extra=0.0):
    """Point on the skirt. row 0 = just under the belt ... 3 = hem (float ok)."""
    row = max(0.0, min(len(SKIRT) - 1.0, row))
    i = min(int(row), len(SKIRT) - 2)
    f = row - i
    a, b = SKIRT[i], SKIRT[i + 1]
    yf, ys, yb, z, rx = (kit.lerp(a[k], b[k], f) for k in range(5))
    c, s = math.cos(theta), math.sin(theta)
    e = 2.0 / SKIRT_P
    k = abs(c) ** e
    p = Vector((rx * spow(s, e), ys + ((yf if c >= 0 else yb) - ys) * k, z))
    if extra:
        n = Vector((p.x / (rx * rx), (p.y - ys) / ((yf if c >= 0 else yb) ** 2), 0)).normalized()
        p += n * extra
    return p


def _neck_top(theta_deg):
    """Ring parameter of the neckline for a column (V at the front)."""
    table = [(0, 7.85), (11.25, 8.60), (22.5, 9.35), (33.75, 9.85), (45, 10.0), (180, 10.0)]
    return kit.interp_table(table, abs(theta_deg))


def build_tunic(col):
    bm = kit.new_bm()
    l_zone = bm.verts.layers.int.new("zone")       # 0 body fit, 1 skirt, 2 sleeve
    l_row = bm.verts.layers.int.new("row")
    half = 16
    rng = random.Random(7)
    # rows bottom -> top. ("skirt", row) or ("body", t)
    rows = [("skirt", 3), ("skirt", 2), ("skirt", 1), ("skirt", 0),
            ("body", 4.0), ("body", 4.5), ("body", 5.0), ("body", 5.5), ("body", 6.0), ("body", 6.5),
            ("body", 7.0), ("body", 7.5),
            ("body", 8.0), ("body", 8.5), ("body", 9.0), ("body", 10.0)]
    grid = []
    for ri, (kind, val) in enumerate(rows):
        row = []
        for c in range(half + 1):
            th = math.pi * c / half
            deg = 180.0 * c / half
            if kind == "skirt":
                p = skirt_point(th, val)
                if val == 3:                       # torn hem
                    p.z += 0.020 if c % 2 == 0 else -0.022
                v = bm.verts.new(p)
                v[l_zone] = 1
            else:
                t = val
                if t > 7.0:
                    top = _neck_top(deg)
                    t = 7.0 + (t - 7.0) * (top - 7.0) / 3.0
                    if val == 10.0 and deg < 60 and c % 2 == 1:
                        t -= 0.10                  # torn neckline
                v = bm.verts.new(body.surf(th, t, TUNIC_OFF))
                v[l_zone] = 0
            if c in (0, half):
                v.co.x = 0.0
            v[l_row] = ri
            row.append(v)
        grid.append(row)
    rA, rC = 10, 14                                # rows of holeA and holeC
    for r in range(len(rows) - 1):
        for c in range(half):
            if rA <= r < rC and 6 <= c < 10:
                continue
            bm.faces.new((grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]))
    for r in range(rA + 1, rC):
        for c in range(7, 10):
            bm.verts.remove(grid[r][c])
    # sleeve
    hole = ([grid[rC][c] for c in (8, 9, 10)] + [grid[r][10] for r in (rA + 3, rA + 2, rA + 1)]
            + [grid[rA][c] for c in (10, 9, 8, 7, 6)] + [grid[r][6] for r in (rA + 1, rA + 2, rA + 3)]
            + [grid[rC][c] for c in (6, 7)])
    prev = hole
    stations = [(0.030, 0.016, False), (0.050, 0.026, False), (0.070, 0.042, True)]
    sleeve_end = None
    for s, off, torn in stations:
        ring = []
        for k in range(16):
            phi = 2 * math.pi * k / 16
            ss = s + ((0.016 if k % 2 == 0 else -0.018) if torn else 0.0)
            # shorter under the arm
            under = max(0.0, -math.cos(phi))
            ss -= 0.045 * under * (s / 0.070)
            v = bm.verts.new(body.arm_point(ss, phi, off + 0.004 * (1 - under)))
            v[l_zone] = 2
            ring.append(v)
        kit.bridge(bm, prev, ring)
        prev = ring
        sleeve_end = ring
    kit.mirror_x(bm)
    # creased open borders keep the torn zig-zag sharp
    border = [e for e in bm.edges if e.is_boundary]
    kit.crease_edges(bm, border, 0.85)
    for e in border:
        for v in e.verts:
            v.co.z += rng.uniform(-0.006, 0.006)
    ob = kit.new_object("Tunic", bm, col)
    kit.add_solidify(ob, TUNIC_THICK)
    kit.add_subsurf(ob)
    return ob


def build_apron(col):
    """Bib over the belly plus a hanging front panel with a stitched slit."""
    bm = kit.new_bm()
    l_zone = bm.verts.layers.int.new("zone")       # 0 bib (body fit), 1 panel
    rng = random.Random(3)
    n_side = 9                                     # columns each side for the bib
    panel_cols = 4                                 # columns each side for the panel
    slit_col = 1                                   # slit on the character's left
    step = math.pi / 16
    # bib rows (top -> belt): ring parameter t
    bib_rows = [6.05, 5.5, 5.0, 4.5, 4.0]
    verts = {}
    for ri, t in enumerate(bib_rows):
        for c in range(-n_side, n_side + 1):
            p = body.surf(c * step, t, APRON_OFF)
            if ri == 0:
                p.z += 0.004 * math.cos(c * 1.7)
            v = bm.verts.new(p)
            v[l_zone] = 0
            verts[(ri, c)] = v
    for ri in range(len(bib_rows) - 1):
        for c in range(-n_side, n_side):
            bm.faces.new((verts[(ri, c)], verts[(ri, c + 1)], verts[(ri + 1, c + 1)], verts[(ri + 1, c)]))
    # panel rows below the belt: skirt rows 0..3 then two hanging rows
    base = len(bib_rows) - 1
    panel = [("skirt", 0.0), ("skirt", 1.0), ("skirt", 2.0), ("skirt", 3.0), ("hang", 0.475), ("hang", 0.430)]
    slit_w = [0.0, 0.004, 0.010, 0.016, 0.022, 0.030]
    for pi, (kind, val) in enumerate(panel):
        ri = base + 1 + pi
        for c in range(-panel_cols, panel_cols + 1):
            th = c * step
            if kind == "skirt":
                p = skirt_point(th, val, 0.022)
            else:
                p = skirt_point(th, 3.0, 0.022)
                p.z = val
                p.y += 0.012 * (0.52 - val) / 0.1
                p.x *= 0.97 if val < 0.45 else 0.985
                if val < 0.45:
                    p.z += 0.016 if c % 2 == 0 else -0.012     # ragged bottom edge
            for side in ((0,) if c != slit_col else (-1, 1)):
                q = p.copy()
                if side:
                    q.x += side * slit_w[pi]
                v = bm.verts.new(q)
                v[l_zone] = 1
                verts[(ri, c, side)] = v

    def pv(ri, c, toward):
        """Panel vertex; at the slit column pick the copy on the given side."""
        if ri == base:
            return verts[(ri, c)]
        if c == slit_col:
            return verts[(ri, c, toward)]
        return verts[(ri, c, 0)]

    for pi in range(len(panel)):
        r0, r1 = base + pi, base + pi + 1
        for c in range(-panel_cols, panel_cols):
            a_side = 1 if c == slit_col else 0      # left of the quad sits right of the slit
            b_side = -1 if c + 1 == slit_col else 0
            bm.faces.new((pv(r0, c, a_side), pv(r0, c + 1, b_side), pv(r1, c + 1, b_side), pv(r1, c, a_side)))
    border = [e for e in bm.edges if e.is_boundary]
    kit.crease_edges(bm, border, 0.8)
    ob = kit.new_object("Apron", bm, col)
    kit.add_solidify(ob, 0.008)
    kit.add_subsurf(ob)

    # stitches across the slit
    bm = kit.new_bm()
    for pi in (2, 3, 4):
        ri = base + 1 + pi
        a = verts_cache_point(panel, pi, slit_col, step, slit_w, -1)
        b = verts_cache_point(panel, pi, slit_col, step, slit_w, 1)
        mid = (a + b) / 2 + Vector((0, -0.014, 0.03 if pi < 4 else 0.05))
        m = Matrix.Translation(mid)
        kit.box(bm, (0, 0, 0), (0.085, 0.012, 0.016), matrix=m)
    st = kit.new_object("ApronStitches", bm, col)
    kit.add_bevel(st, 0.004, 2)
    return ob, st


def verts_cache_point(panel, pi, c, step, slit_w, side):
    kind, val = panel[pi]
    th = c * step
    if kind == "skirt":
        p = skirt_point(th, val, 0.022)
    else:
        p = skirt_point(th, 3.0, 0.022)
        p.z = val
        p.y += 0.012 * (0.52 - val) / 0.1
    p.x += side * slit_w[pi]
    return p


def belt_point(theta, off):
    return body.surf(theta, float(RID["belt"]), off)


def build_belt(col):
    bm = kit.new_bm()
    n = 32

    def fn(k):
        th = 2 * math.pi * k / n
        return body.surf(th, float(RID["belt"])), body.surf_normal(th, float(RID["belt"]))

    loops = kit.band(bm, fn, n, 0.030, 0.064, 0.062)
    for lp in loops:
        kit.crease_edges(bm, kit.loop_edges(bm, lp), 0.6)
    ob = kit.new_object("Belt", bm, col)
    kit.add_subsurf(ob)
    return ob


def frame_mesh(bm, w, h, bar, depth, matrix):
    """Rectangular frame (buckle) in the local XZ plane, depth along -Y."""
    outer = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
    inner = [(-w / 2 + bar, -h / 2 + bar), (w / 2 - bar, -h / 2 + bar),
             (w / 2 - bar, h / 2 - bar), (-w / 2 + bar, h / 2 - bar)]
    loops = []
    for pts, y in ((outer, 0.0), (outer, -depth), (inner, -depth), (inner, 0.0)):
        loops.append([bm.verts.new(matrix @ Vector((x, y, z))) for x, z in pts])
    for i in range(4):
        kit.bridge(bm, loops[i], loops[(i + 1) % 4])
    return loops


def build_buckle(col):
    bm = kit.new_bm()
    c = belt_point(0.0, 0.058)
    m = Matrix.Translation(c)
    frame_mesh(bm, 0.235, 0.190, 0.042, 0.040, m)
    # prong and the belt keeper
    kit.box(bm, (0.035, -0.028, 0.0), (0.125, 0.020, 0.034), matrix=m)
    ob = kit.new_object("Buckle", bm, col, smooth=True)
    kit.add_bevel(ob, 0.010, 3)
    return ob


STRAP_PATH = [
    (0.315, -0.300, 0.840), (0.330, -0.300, 1.000), (0.342, -0.295, 1.120), (0.345, -0.270, 1.220),
    (0.345, -0.200, 1.320), (0.340, -0.100, 1.420), (0.338, 0.000, 1.455), (0.335, 0.100, 1.440),
    (0.325, 0.200, 1.380), (0.315, 0.270, 1.250), (0.305, 0.280, 1.080), (0.300, 0.270, 0.900),
]
STRAP_W = 0.170


def build_straps(col, target):
    """Left strap as a ribbon shrink-wrapped on the tunic. Returns (strap, hardware)."""
    path = kit.catmull([Vector(p) for p in STRAP_PATH], 4)
    bm = kit.new_bm()
    rows = []
    for i, p in enumerate(path):
        t = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        wd = Vector((1, 0, 0)) - t * t.x
        wd.normalize()
        rows.append([bm.verts.new(p + wd * (STRAP_W * k)) for k in (-0.5, 0.0, 0.5)])
    for a, b in zip(rows, rows[1:]):
        kit.bridge(bm, a, b, closed=False)
    ob = kit.new_object("Strap.L", bm, col)
    m = ob.modifiers.new("Shrinkwrap", "SHRINKWRAP")
    m.target = target
    m.wrap_method = "NEAREST_SURFACEPOINT"
    m.wrap_mode = "OUTSIDE_SURFACE"
    m.offset = 0.024
    bpy.context.view_layer.update()
    kit.apply_modifier(ob, "Shrinkwrap")
    kit.add_solidify(ob, 0.016)
    sub = kit.add_subsurf(ob)
    # crease the long edges a little
    me = ob.data
    # hardware positions from the wrapped ribbon centre line
    centers = [me.vertices[i * 3 + 1].co.copy() for i in range(len(path))]
    normals = [me.vertices[i * 3 + 1].normal.copy() for i in range(len(path))]

    def station(z_target, front=True):
        best, bi = 1e9, 0
        for i, c in enumerate(centers):
            if (c.y < 0) != front:
                continue
            d = abs(c.z - z_target)
            if d < best:
                best, bi = d, i
        c = centers[bi]
        t = (centers[min(bi + 1, len(centers) - 1)] - centers[max(bi - 1, 0)]).normalized()
        n = normals[bi]
        if n.dot(Vector((c.x * 0.3, c.y, 0))) < 0:
            n = -n
        x = t.cross(n).normalized()
        if x.x < 0:
            x = -x
        zax = n.cross(x).normalized() * -1
        if zax.z < 0:
            zax = -zax
        mat = Matrix((x, -n, zax)).transposed().to_4x4()
        mat.translation = c + n * 0.012
        return mat

    hw = kit.new_bm()
    m_b = station(1.185)
    frame_mesh(hw, 0.215, 0.160, 0.040, 0.034, m_b)
    kit.uv_sphere(hw, (0.0, -0.012, 0.0), 0.027, 10, 6, scale=(1, 0.7, 1), matrix=m_b)
    hardware = kit.new_object("StrapBuckle.L", hw, col)
    kit.add_bevel(hardware, 0.007, 3)

    rv = kit.new_bm()
    for z in (1.345, 1.075, 0.975):
        mm = station(z)
        kit.uv_sphere(rv, (0, -0.004, 0), 0.020, 10, 6, scale=(1, 0.6, 1), matrix=mm)
    mm = station(1.30, front=False)
    kit.uv_sphere(rv, (0, -0.004, 0), 0.020, 10, 6, scale=(1, 0.6, 1), matrix=mm)
    rivets = kit.new_object("StrapRivets.L", rv, col)
    return ob, hardware, rivets


def build_all(col, body_ob):
    out = {}
    tunic = build_tunic(col)
    out["Tunic"] = tunic
    apron, stitches = build_apron(col)
    out["Apron"], out["ApronStitches"] = apron, stitches
    out["Belt"] = build_belt(col)
    out["Buckle"] = build_buckle(col)
    strap, hardware, rivets = build_straps(col, tunic)
    for ob in (strap, hardware, rivets):
        out[ob.name] = ob
        rname = ob.name[:-2] + ".R"
        out[rname] = kit.mirrored_copy(ob, rname, col)
    return out
