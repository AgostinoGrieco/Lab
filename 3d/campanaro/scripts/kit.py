"""Modeling kit for the Campanaro character.

Small helpers on top of bmesh: rings, lofts, caps, bands, objects, modifiers.
Convention: the character faces -Y, his left is +X, up is +Z. Units are metres.
"""
import math

import bmesh
import bpy
from mathutils import Matrix, Vector

SUBSURF_LEVEL = 2


# ----------------------------------------------------------------------------
# scene / object helpers
# ----------------------------------------------------------------------------
def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.render.fps = 30
    return scene


def collection(name, parent=None):
    col = bpy.data.collections.get(name)
    if col is None:
        col = bpy.data.collections.new(name)
        (parent or bpy.context.scene.collection).children.link(col)
    return col


def new_object(name, bm, col, smooth=True):
    """Turn a bmesh into a linked object. Normals are made consistent."""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = smooth
    ob = bpy.data.objects.new(name, me)
    col.objects.link(ob)
    return ob


def unwrap(ob, margin=0.02):
    """Automatic UV map (Smart UV Project) so the mesh can take baked textures in a game engine."""
    if ob.type != "MESH" or not ob.data.polygons or ob.name not in bpy.context.view_layer.objects:
        return False
    vl = bpy.context.view_layer
    for o in vl.objects:
        o.select_set(False)
    hidden = ob.hide_get()
    ob.hide_set(False)
    ob.select_set(True)
    vl.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=margin)
    bpy.ops.object.mode_set(mode="OBJECT")
    ob.select_set(False)
    ob.hide_set(hidden)
    return True


def add_subsurf(ob, levels=SUBSURF_LEVEL, name="Subdivision"):
    m = ob.modifiers.new(name, "SUBSURF")
    m.levels = levels
    m.render_levels = levels
    return m


def add_solidify(ob, thickness, offset=1.0, name="Solidify"):
    m = ob.modifiers.new(name, "SOLIDIFY")
    m.thickness = thickness
    m.offset = offset
    m.use_even_offset = False
    return m


def add_bevel(ob, width, segments=2, name="Bevel", angle=math.radians(55)):
    m = ob.modifiers.new(name, "BEVEL")
    m.width = width
    m.segments = segments
    m.limit_method = "ANGLE"
    m.angle_limit = angle
    m.harden_normals = False
    return m


def add_edge_split(ob, angle_deg=40, name="EdgeSplit"):
    m = ob.modifiers.new(name, "EDGE_SPLIT")
    m.split_angle = math.radians(angle_deg)
    m.use_edge_sharp = True
    return m


def apply_modifier(ob, name):
    with bpy.context.temp_override(object=ob, active_object=ob, selected_objects=[ob]):
        bpy.ops.object.modifier_apply(modifier=name)


def set_active(ob):
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob


# ----------------------------------------------------------------------------
# math helpers
# ----------------------------------------------------------------------------
def new_bm():
    """New bmesh with the edge crease layer already present.

    Adding a layer later would invalidate the element references held by callers.
    """
    bm = bmesh.new()
    bm.edges.layers.float.new("crease_edge")
    return bm


def lerp(a, b, t):
    return a + (b - a) * t


def spow(v, e):
    """Signed power, used for superellipses."""
    return math.copysign(abs(v) ** e, v)


def smoothstep(e0, e1, x):
    if e0 == e1:
        return 0.0 if x < e0 else 1.0
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def interp_table(table, x):
    """Piecewise linear interpolation in a list of (x, y) pairs sorted by x."""
    if x <= table[0][0]:
        return table[0][1]
    for (x0, y0), (x1, y1) in zip(table, table[1:]):
        if x <= x1:
            t = (x - x0) / (x1 - x0) if x1 != x0 else 0.0
            return lerp(y0, y1, t)
    return table[-1][1]


def catmull(points, samples_per_seg=6):
    """Catmull-Rom spline through a list of Vectors. Returns list of Vectors."""
    pts = [Vector(p) for p in points]
    ext = [pts[0] * 2 - pts[1]] + pts + [pts[-1] * 2 - pts[-2]]
    out = []
    for i in range(1, len(ext) - 2):
        p0, p1, p2, p3 = ext[i - 1], ext[i], ext[i + 1], ext[i + 2]
        for s in range(samples_per_seg):
            t = s / samples_per_seg
            t2, t3 = t * t, t * t * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t
                              + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2
                              + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    out.append(pts[-1].copy())
    return out


def frame_from_axis(axis, up_hint=Vector((0, 0, 1))):
    """Orthonormal frame (u, v, w) with w along axis and u close to up_hint."""
    w = Vector(axis).normalized()
    u = Vector(up_hint) - w * Vector(up_hint).dot(w)
    if u.length < 1e-6:
        u = Vector((1, 0, 0)) - w * w.x
    u.normalize()
    v = w.cross(u)
    return u, v, w


# ----------------------------------------------------------------------------
# ring / loft helpers (bmesh)
# ----------------------------------------------------------------------------
def ring_points(center, u, v, ru, rv, n, phase=0.0, p=2.0, mod=None):
    """Points of a superellipse ring. Angle 0 points along +u, 90 deg along +v."""
    pts = []
    e = 2.0 / p
    for k in range(n):
        a = phase + 2 * math.pi * k / n
        cu, cv = spow(math.cos(a), e), spow(math.sin(a), e)
        m = mod(a, k) if mod else 1.0
        pts.append(Vector(center) + Vector(u) * (ru * cu * m) + Vector(v) * (rv * cv * m))
    return pts


def add_ring(bm, pts):
    return [bm.verts.new(p) for p in pts]


def bridge(bm, a, b, closed=True, skip=None):
    """Quads between two vertex loops of equal length. skip = set of segment ids."""
    n = len(a)
    faces = []
    rng = range(n) if closed else range(n - 1)
    for k in rng:
        if skip and k in skip:
            faces.append(None)
            continue
        k2 = (k + 1) % n
        try:
            faces.append(bm.faces.new((a[k], a[k2], b[k2], b[k])))
        except ValueError:
            faces.append(None)
    return faces


def loft(bm, rings, closed=True):
    out = []
    for a, b in zip(rings, rings[1:]):
        out.append(bridge(bm, a, b, closed))
    return out


def cap_fan(bm, ring, tip):
    """Close a ring with a centre vertex. Fine for small hidden caps."""
    c = bm.verts.new(tip)
    n = len(ring)
    for k in range(n):
        bm.faces.new((ring[k], ring[(k + 1) % n], c))
    return c


def cap_quads(bm, ring, tip, push=0.5):
    """Close an even ring with quads around a centre vertex (no triangles).

    Every second ring vertex is linked to the centre: n/2 quads.
    """
    n = len(ring)
    assert n % 2 == 0
    c = bm.verts.new(tip)
    for k in range(0, n, 2):
        bm.faces.new((ring[k], ring[(k + 1) % n], ring[(k + 2) % n], c))
    return c


def band(bm, centers_fn, n, inner, outer, half_h, up=Vector((0, 0, 1)), closed=True):
    """Rectangular-section ring following centers_fn(k) -> (point, outward normal).

    Returns the four loops (inner-bottom, outer-bottom, outer-top, inner-top).
    """
    loops = [[], [], [], []]
    for k in range(n):
        p, nrm = centers_fn(k)
        p, nrm = Vector(p), Vector(nrm).normalized()
        upv = Vector(up)
        loops[0].append(bm.verts.new(p + nrm * inner - upv * half_h))
        loops[1].append(bm.verts.new(p + nrm * outer - upv * half_h))
        loops[2].append(bm.verts.new(p + nrm * outer + upv * half_h))
        loops[3].append(bm.verts.new(p + nrm * inner + upv * half_h))
    for i in range(4):
        bridge(bm, loops[i], loops[(i + 1) % 4], closed)
    if not closed:
        for idx in (0, -1):
            bm.faces.new([loops[i][idx] for i in range(4)])
    return loops


def crease_edges(bm, edges, value=1.0):
    lay = bm.edges.layers.float.get("crease_edge") or bm.edges.layers.float.new("crease_edge")
    for e in edges:
        e[lay] = value


def loop_edges(bm, ring, closed=True):
    out = []
    n = len(ring)
    rng = range(n) if closed else range(n - 1)
    for k in rng:
        e = bm.edges.get((ring[k], ring[(k + 1) % n]))
        if e:
            out.append(e)
    return out


def box(bm, center, size, matrix=None):
    """Axis aligned box (optionally transformed). Returns its vertices."""
    cx, cy, cz = center
    sx, sy, sz = size[0] / 2, size[1] / 2, size[2] / 2
    vs = []
    for dz in (-sz, sz):
        for dx, dy in ((-sx, -sy), (sx, -sy), (sx, sy), (-sx, sy)):
            co = Vector((cx + dx, cy + dy, cz + dz))
            if matrix is not None:
                co = matrix @ co
            vs.append(bm.verts.new(co))
    b, t = vs[:4], vs[4:]
    bm.faces.new(b[::-1])
    bm.faces.new(t)
    for k in range(4):
        bm.faces.new((b[k], b[(k + 1) % 4], t[(k + 1) % 4], t[k]))
    return vs


def uv_sphere(bm, center, radius, segments=12, rings=8, scale=(1, 1, 1), matrix=None):
    res = bmesh.ops.create_uvsphere(bm, u_segments=segments, v_segments=rings, radius=radius)
    m = Matrix.Translation(Vector(center)) @ Matrix.Diagonal((*scale, 1.0))
    if matrix is not None:
        m = matrix @ m
    bmesh.ops.transform(bm, matrix=m, verts=res["verts"])
    return res["verts"]


def tube_along(bm, path, radius_fn, n=8, up_hint=Vector((0, 0, 1)), squash=(1.0, 1.0),
               cap_start=True, cap_end=True, phase=0.0):
    """Loft a tube along a polyline. radius_fn(t) with t in 0..1.

    squash = (along u, along v) multipliers. Returns list of rings.
    """
    pts = [Vector(p) for p in path]
    m = len(pts)
    rings = []
    prev_u = None
    for i, p in enumerate(pts):
        if i == 0:
            axis = pts[1] - pts[0]
        elif i == m - 1:
            axis = pts[-1] - pts[-2]
        else:
            axis = (pts[i + 1] - pts[i]).normalized() + (pts[i] - pts[i - 1]).normalized()
        hint = prev_u if prev_u is not None else up_hint
        u, v, w = frame_from_axis(axis, hint)
        prev_u = u
        t = i / (m - 1)
        r = radius_fn(t)
        rings.append(add_ring(bm, ring_points(p, u, v, r * squash[0], r * squash[1], n, phase)))
    loft(bm, rings)
    if cap_start:
        cap_quads(bm, rings[0], pts[0] - (pts[1] - pts[0]).normalized() * radius_fn(0) * 0.6)
    if cap_end:
        cap_quads(bm, rings[-1], pts[-1] + (pts[-1] - pts[-2]).normalized() * radius_fn(1) * 0.6)
    return rings


def mirror_x(bm, merge=0.0005):
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.mirror(bm, geom=geom, axis="X", merge_dist=merge)


def mirrored_copy(ob, name, col):
    """Object copy mirrored on X with its own mesh data (for .L -> .R parts)."""
    me = ob.data.copy()
    me.name = name
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.scale(bm, vec=(-1, 1, 1), verts=bm.verts[:])
    bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    bm.to_mesh(me)
    bm.free()
    new = bpy.data.objects.new(name, me)
    col.objects.link(new)
    for m in ob.modifiers:
        nm = new.modifiers.new(m.name, m.type)
        for prop in m.bl_rna.properties:
            if prop.is_readonly or prop.identifier in {"name", "type"}:
                continue
            try:
                setattr(nm, prop.identifier, getattr(m, prop.identifier))
            except Exception:
                pass
    for slot in ob.material_slots:
        pass
    return new


def lathe(bm, origin, axis, profile, n=16, mats=None, crease=(), up_hint=Vector((0, 0, 1)), crease_value=0.8):
    """Revolve a profile [(h, r), ...] around an axis. r == 0 makes an apex.

    mats[i] is the material index of the band between profile points i and i+1.
    crease = profile indices whose ring gets an edge crease.
    """
    u, v, w = frame_from_axis(axis, up_hint)
    origin = Vector(origin)
    rings = []
    for i, (h, r) in enumerate(profile):
        c = origin + w * h
        if r <= 1e-9:
            rings.append(bm.verts.new(c))
        else:
            rings.append(add_ring(bm, ring_points(c, u, v, r, r, n)))
    for i in range(len(profile) - 1):
        a, b = rings[i], rings[i + 1]
        faces = []
        if isinstance(a, list) and isinstance(b, list):
            faces = bridge(bm, a, b)
        elif isinstance(a, list):
            for k in range(0, n, 2):
                faces.append(bm.faces.new((a[k], a[(k + 1) % n], a[(k + 2) % n], b)))
        elif isinstance(b, list):
            for k in range(0, n, 2):
                faces.append(bm.faces.new((b[k], b[(k + 1) % n], b[(k + 2) % n], a)))
        if mats:
            for f in faces:
                if f is not None:
                    f.material_index = mats[i]
    for i in crease:
        if isinstance(rings[i], list):
            crease_edges(bm, loop_edges(bm, rings[i]), crease_value)
    return rings
