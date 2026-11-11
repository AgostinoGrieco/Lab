"""Bell (Screw + Boolean crack), clapper, carrying frame and mace."""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

import clothes
import kit
import parts

BELL_TOP = Vector((0.140, 0.680, 2.030))
BELL_AXIS = Vector((0.340, 0.200, -0.920)).normalized()      # top -> mouth
BELL_LEN = 1.0
MACE = {}


def bell_matrix():
    z = -BELL_AXIS
    front = Vector((0, -1, 0))
    x = (front - z * front.dot(z)).normalized()
    y = z.cross(x)
    m = Matrix((x, y, z)).transposed().to_4x4()
    m.translation = BELL_TOP
    return m


BELL_PROFILE = [
    # (h along the axis from the top, radius) outer wall, lip, inner wall
    (-0.036, 0.000), (-0.032, 0.100), (-0.014, 0.190), (0.000, 0.252), (0.004, 0.274),
    (0.050, 0.280), (0.058, 0.274), (0.066, 0.246), (0.076, 0.232), (0.110, 0.228),
    (0.300, 0.248), (0.520, 0.278), (0.720, 0.320), (0.860, 0.366), (0.940, 0.412),
    (0.985, 0.442), (1.000, 0.454), (1.014, 0.450), (1.018, 0.430),
    (1.000, 0.404), (0.940, 0.368), (0.860, 0.324), (0.720, 0.280), (0.520, 0.240),
    (0.300, 0.210), (0.120, 0.188), (0.100, 0.100), (0.100, 0.000),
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
        gap = kit.lerp(0.010, 0.040, i / (len(zig) - 1))
        if i == 0:
            gap = 0.002
        quad = []
        for rho in (0.08, 0.66):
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
    m = Matrix.Translation((0, 0.035, 0.105))
    clothes.frame_mesh(bm, 0.235, 0.190, 0.056, 0.070, m)
    crown = kit.new_object("BellCrown", bm, col)
    crown.matrix_world = mw
    kit.add_bevel(crown, 0.028, 4, angle=math.radians(40))

    # clapper hanging inside
    bm = kit.new_bm()
    prof = [(0.095, 0.0), (0.100, 0.016), (0.760, 0.016), (0.790, 0.050), (0.860, 0.082),
            (0.930, 0.050), (0.948, 0.0)]
    kit.lathe(bm, (0, 0, 0), Vector((0, 0, -1)), prof, n=12, up_hint=Vector((1, 0, 0)))
    clapper = kit.new_object("BellClapper", bm, col)
    clapper.matrix_world = mw
    kit.add_subsurf(clapper, 1)
    return bell, cutter, crown, clapper


FRAME_Y = 0.388
POST = 0.066


def build_frame(col):
    """Wooden rack on the back. Slots: 0 wood. Gold caps are a second object."""
    bm = kit.new_bm()
    y = FRAME_Y
    for sx in (-1, 1):
        kit.box(bm, (sx * 0.150, y, 1.370), (POST, POST, 1.060))        # tall posts
        kit.box(bm, (sx * 0.400, y, 1.240), (POST, POST, 0.640))        # side posts
        # hooks reaching back under the bell
        m = Matrix.Translation((sx * 0.150, y + 0.085, 1.845)) @ Matrix.Rotation(math.radians(-28), 4, "X")
        kit.box(bm, (0, 0, 0), (POST * 0.85, 0.200, POST * 0.85), matrix=m)
    kit.box(bm, (0, y, 1.585), (0.760, POST * 0.9, POST))                # top bar
    kit.box(bm, (0, y, 0.895), (0.760, POST * 0.9, POST))                # bottom bar
    frame = kit.new_object("Frame", bm, col, smooth=True)
    kit.add_bevel(frame, 0.010, 2)

    bm = kit.new_bm()
    cap = 0.108
    spots = [(sx * 0.150, y, 1.925) for sx in (-1, 1)]
    spots += [(sx * 0.400, y, z) for sx in (-1, 1) for z in (1.585, 0.895)]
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
    prof = [(-0.150, 0.0), (-0.150, 0.040), (-0.136, 0.052), (-0.116, 0.052), (-0.106, 0.040),
            (-0.104, 0.036), (0.000, 0.039), (0.134, 0.036),
            (0.136, 0.050), (0.166, 0.050),
            (0.168, 0.060), (0.210, 0.066), (0.214, 0.052),
            (0.216, 0.076), (0.256, 0.080), (0.262, 0.060),
            (0.264, 0.046), (0.300, 0.046), (0.300, 0.0)]
    mats = [1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 2, 2, 1, 1, 1, 0, 0, 0]
    bm = kit.new_bm()
    kit.lathe(bm, grip, axis, prof, n=12, mats=mats, crease=(1, 2, 3, 4, 8, 9, 13, 14), up_hint=n)
    bmesh.ops.scale(bm, vec=(-1, 1, 1), verts=bm.verts[:])
    handle = kit.new_object("MaceHandle", bm, col)
    kit.add_subsurf(handle)

    head_c = grip + axis * 0.455
    bm = kit.new_bm()
    res = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.215)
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
    MACE["head_r"] = 0.215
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
