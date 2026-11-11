"""Bell (Screw + Boolean crack), clapper, carrying frame and mace."""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

import clothes
import kit
import parts

BELL_TOP = Vector((0.100, 0.890, 2.020))
BELL_SCALE = 1.00
BELL_AXIS = Vector((0.465, 0.080, -0.885)).normalized()      # top -> mouth
BELL_LEN = 1.0
BELL_PIVOT = BELL_TOP - BELL_AXIS * (0.125 * BELL_SCALE)        # centre of the hole of the crown loop
MACE = {}
BOOM = {}
HEAD_R = 0.215


def bell_matrix():
    z = -BELL_AXIS
    front = Vector((0, -1, 0))
    x = (front - z * front.dot(z)).normalized()
    y = z.cross(x)
    m = Matrix((x, y, z)).transposed().to_4x4() @ Matrix.Scale(BELL_SCALE, 4)
    m.translation = BELL_TOP
    return m


BELL_PROFILE = [
    # (h along the axis from the top, radius) outer wall, lip, inner wall
    (-0.036, 0.000), (-0.032, 0.110), (-0.014, 0.230), (0.000, 0.306), (0.004, 0.328),
    (0.055, 0.334), (0.063, 0.328), (0.071, 0.304), (0.082, 0.296), (0.115, 0.296),
    (0.300, 0.322), (0.520, 0.356), (0.720, 0.398), (0.860, 0.440), (0.940, 0.476),
    (0.985, 0.502), (1.000, 0.514), (1.014, 0.510), (1.018, 0.490),
    (1.000, 0.462), (0.940, 0.430), (0.860, 0.396), (0.720, 0.356), (0.520, 0.316),
    (0.300, 0.284), (0.125, 0.256), (0.105, 0.110), (0.105, 0.000),
]


def build_bell(col, hidden_col):
    mw = bell_matrix()
    # profile: vertices and edges only, in the local XZ plane
    me = bpy.data.meshes.new("Bell")
    verts = [(r, 0.0, -h) for h, r in BELL_PROFILE]
    edges = [(i, i + 1) for i in range(len(verts) - 1)]
    me.from_pydata(verts, edges, [])
    me.update()
    bell = bpy.data.objects.new("Bell", me)
    col.objects.link(bell)
    bell.matrix_world = mw
    sc = bell.modifiers.new("Screw", "SCREW")
    sc.axis = "Z"
    sc.angle = math.radians(360)
    sc.steps = 24
    sc.render_steps = 24
    sc.use_merge_vertices = True
    sc.merge_threshold = 0.001
    sc.use_smooth_shade = True
    sc.use_normal_calculate = True
    kit.add_subsurf(bell)

    # jagged crack cutter: zig-zag prism through one side of the wall
    target = Vector((0.45, -0.90, 0.0))
    local = mw.to_3x3().inverted() @ target
    local.z = 0
    e_r = local.normalized()
    e_t = Vector((-e_r.y, e_r.x, 0))
    zig = [(0.17, 0.000), (0.30, -0.040), (0.41, 0.045), (0.53, -0.030), (0.63, 0.055),
           (0.75, -0.020), (0.85, 0.065), (0.95, 0.005), (1.07, 0.040)]
    bm = kit.new_bm()
    sections = []
    for i, (h, w) in enumerate(zig):
        gap = kit.lerp(0.022, 0.060, i / (len(zig) - 1))
        if i == 0:
            gap = 0.004
        quad = []
        for rho in (0.08, 0.72):
            for sgn in (-1, 1):
                quad.append(bm.verts.new(e_r * rho + e_t * (w + sgn * gap) + Vector((0, 0, -h))))
        sections.append(quad)                    # [in-, in+, out-, out+]
    for a, b in zip(sections, sections[1:]):
        bm.faces.new((a[0], a[1], b[1], b[0]))   # inner side
        bm.faces.new((a[2], b[2], b[3], a[3]))   # outer side
        bm.faces.new((a[0], b[0], b[2], a[2]))   # minus wall
        bm.faces.new((a[1], a[3], b[3], b[1]))   # plus wall
    a, b = sections[0], sections[-1]
    bm.faces.new((a[0], a[2], a[3], a[1]))
    bm.faces.new((b[0], b[1], b[3], b[2]))
    cutter = kit.new_object("BellCrackCutter", bm, hidden_col, smooth=False)
    cutter.matrix_world = mw
    cutter.display_type = "WIRE"
    cutter.hide_render = True
    bo = bell.modifiers.new("Crack", "BOOLEAN")
    bo.operation = "DIFFERENCE"
    bo.object = cutter
    bo.solver = "EXACT"
    kit.add_edge_split(bell, 42)

    # crown loop on top
    bm = kit.new_bm()
    m = Matrix.Rotation(math.radians(90), 4, "Z") @ Matrix.Translation((0, 0.040, 0.125))
    clothes.frame_mesh(bm, 0.300, 0.250, 0.060, 0.080, m)
    crown = kit.new_object("BellCrown", bm, col)
    crown.matrix_world = mw
    kit.add_bevel(crown, 0.028, 4, angle=math.radians(40))

    # clapper hanging inside
    bm = kit.new_bm()
    prof = [(0.095, 0.0), (0.100, 0.018), (0.740, 0.018), (0.770, 0.055), (0.850, 0.092),
            (0.930, 0.055), (0.950, 0.0)]
    kit.lathe(bm, (0, 0, 0), Vector((0, 0, -1)), prof, n=12, up_hint=Vector((1, 0, 0)))
    clapper = kit.new_object("BellClapper", bm, col)
    clapper.matrix_world = mw
    kit.add_subsurf(clapper)
    return bell, cutter, crown, clapper


FRAME_Y = 0.388
POST = 0.066
TALL_X = 0.120
TALL_TOP = 1.880


def build_frame(col):
    """Wooden rack on the back. Slots: 0 wood. Gold caps are a second object."""
    bm = kit.new_bm()
    y = FRAME_Y
    for sx in (-1, 1):
        kit.box(bm, (sx * TALL_X, y, (0.84 + TALL_TOP) / 2), (POST, POST, TALL_TOP - 0.84))   # tall posts
        kit.box(bm, (sx * 0.430, y, 1.300), (POST, POST, 0.680))        # side posts
    kit.box(bm, (0, y, 1.665), (0.820, POST * 0.9, POST))                # top bar
    # yoke between the tall posts and a boom that runs back through the crown loop: the bell hangs and can swing
    hp = BELL_PIVOT
    kit.box(bm, (0, y, TALL_TOP + 0.030), (TALL_X * 2, 0.050, 0.050))
    # crane arm: rises from the yoke to the hanging point and goes on a little past it
    pts = [Vector((hp.x, y, TALL_TOP + 0.030)), Vector((hp.x, y + 0.120, hp.z + 0.004)),
           Vector((hp.x, hp.y + 0.13, hp.z + 0.004))]
    for a, b in zip(pts, pts[1:]):
        d = b - a
        rot = d.to_track_quat("Y", "Z").to_matrix().to_4x4()
        mat = Matrix.Translation((a + b) / 2) @ rot
        bmesh.ops.create_cube(bm, size=1.0, matrix=mat @ Matrix.Diagonal((0.055, d.length + 0.04, 0.050, 1.0)))
    BOOM["end"] = pts[-1]
    kit.box(bm, (0, y, 0.940), (0.820, POST * 0.9, POST))                # bottom bar
    frame = kit.new_object("Frame", bm, col, smooth=True)
    kit.add_bevel(frame, 0.010, 2)

    bm = kit.new_bm()
    cap = 0.108
    spots = [(sx * TALL_X, y, TALL_TOP + 0.030) for sx in (-1, 1)]
    spots += [(sx * 0.430, y, z) for sx in (-1, 1) for z in (1.665, 0.940)]
    e = BOOM["end"]
    spots += [(e.x, e.y + 0.02, e.z)]
    for c in spots:
        kit.box(bm, c, (cap, cap, cap))
        kit.uv_sphere(bm, (c[0], c[1] - cap / 2, c[2]), 0.022, 10, 6, scale=(1, 0.7, 1))
    caps = kit.new_object("FrameCaps", bm, col, smooth=True)
    kit.add_bevel(caps, 0.012, 3)
    return frame, caps


def build_mace(col):
    """Mace built on the left hand frame, then mirrored to the right hand.

    The handle runs along the knuckle line and the head leaves on the pinky side.
    Slots of the handle: 0 wood, 1 gold, 2 leather.
    """
    W, f, n, s = parts.hand_frame()
    grip = W + f * 0.120 - n * 0.108
    axis = -s
    prof = [(-0.070, 0.0), (-0.070, 0.030), (-0.062, 0.040), (-0.052, 0.040), (-0.046, 0.037),
            (-0.044, 0.036), (0.000, 0.039), (0.160, 0.036),
            (0.162, 0.054), (0.186, 0.054),
            (0.188, 0.066), (0.222, 0.072), (0.226, 0.058),
            (0.228, 0.084), (0.264, 0.088), (0.270, 0.064),
            (0.272, 0.046), (0.330, 0.046), (0.330, 0.0)]
    mats = [1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 2, 2, 1, 1, 1, 0, 0, 0]
    bm = kit.new_bm()
    kit.lathe(bm, grip, axis, prof, n=12, mats=mats, crease=(1, 2, 3, 4, 8, 9, 13, 14), up_hint=n)
    bmesh.ops.scale(bm, vec=(-1, 1, 1), verts=bm.verts[:])
    handle = kit.new_object("MaceHandle", bm, col)
    kit.add_subsurf(handle)

    head_c = grip + axis * 0.500
    bm = kit.new_bm()
    res = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=HEAD_R)
    rng = random.Random(11)
    for v in res["verts"]:
        v.co *= 1.0 + rng.uniform(-0.055, 0.055)
        v.co += head_c
    bmesh.ops.scale(bm, vec=(-1, 1, 1), verts=bm.verts[:])
    head = kit.new_object("MaceHead", bm, col, smooth=False)

    mir = Vector((-1, 1, 1))
    MACE["grip"] = Vector((grip.x * -1, grip.y, grip.z))
    MACE["axis"] = Vector((axis.x * -1, axis.y, axis.z))
    MACE["head"] = Vector((head_c.x * -1, head_c.y, head_c.z))
    MACE["head_r"] = HEAD_R
    return handle, head


def build_all(col, hidden_col):
    out = {}
    for ob in build_bell(col, hidden_col):
        out[ob.name] = ob
    for ob in build_frame(col):
        out[ob.name] = ob
    for ob in build_mace(col):
        out[ob.name] = ob
    return out
