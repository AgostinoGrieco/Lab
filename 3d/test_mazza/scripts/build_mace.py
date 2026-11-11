# Mazza del Campanaro: test "da zero" (R-0020).
# Si lancia dentro Blender: ARGS = {"stages": [...], "out": cartella}; exec(...)
# v10
# Tappe: build (modello), mats (materiali), studio (luci e camere), render, save.
import bpy, bmesh, math, os, json, collections
import numpy as np
from mathutils import Vector

ARGS = globals().get("ARGS", {})
SCENE_NAME = "Test_Mazza"
OUT = ARGS.get("out", os.path.join(os.path.expanduser("~"), "Documents", "Runeraid3D", "test_mazza"))
P = dict(
    D=0.42, n_facets=112, seed=11, relax=4, depth_var=0.035, bevel=0.0055,
    lean=(0.41, 0.64, 1.0), shoulder=(0.200, 0.070),
    res=800, samples=48, ortho=1.30, elev=7.0, device="CPU",
    world=0.32, key=640.0, fill=60.0, rim=110.0,
    gold_metal=0.68, gold_rough=0.42, patina_thr=0.548, patina_soft=0.05, patina_max=0.88,
    shadow=0.50, shadow_r=0.34, shaft_k=0.80, grooves=6,
)
P.update(ARGS.get("params", {}))
R = P["D"] * 0.5
log = []


def scene():
    return bpy.data.scenes[SCENE_NAME]


def srgb(hexcol, a=1.0):
    h = hexcol.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    lin = [(v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c]
    return (lin[0], lin[1], lin[2], a)


def link(obj, parent=None):
    scene().collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def purge(prefixes):
    sc = scene()
    for o in list(sc.collection.all_objects):
        if o.name.startswith(prefixes):
            bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.lights, bpy.data.cameras):
        for b in list(coll):
            if b.name.startswith(prefixes) and b.users == 0:
                coll.remove(b)


# ---------------------------------------------------------------- modello

def facet_normals(n, seed, iters):
    rng = np.random.default_rng(seed)
    p = rng.normal(size=(n, 3))
    p /= np.linalg.norm(p, axis=1)[:, None]
    for _ in range(iters):
        d = p[:, None, :] - p[None, :, :]
        dist = np.linalg.norm(d, axis=2) + np.eye(n)
        f = (d / dist[:, :, None] ** 3).sum(axis=1)
        f -= (f * p).sum(axis=1)[:, None] * p
        p += 0.004 * f
        p /= np.linalg.norm(p, axis=1)[:, None]
    return p, rng


def make_head(parent):
    """Sfera martellata: intersezione di piani tangenti, una faccia piana per piano."""
    n, rng = facet_normals(P["n_facets"], P["seed"], P["relax"])
    zc, rc = P["shoulder"]
    sup = np.maximum(R, zc * n[:, 2] + rc * np.sqrt(np.clip(1.0 - n[:, 2] ** 2, 0.0, 1.0)))
    d = sup * (1.0 - P["depth_var"] * rng.random(len(n)))
    dual = n / d[:, None]
    bm = bmesh.new()
    vs = [bm.verts.new(tuple(v)) for v in dual]
    bm.verts.index_update()
    bmesh.ops.convex_hull(bm, input=vs)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.verts.index_update()
    tris = [tuple(v.index for v in f.verts) for f in bm.faces]
    bm.free()

    pv = np.array([np.linalg.solve(n[list(t)], d[list(t)]) for t in tris])
    fan = collections.defaultdict(list)
    for ti, t in enumerate(tris):
        for i in t:
            fan[i].append(ti)

    out = bmesh.new()
    bverts = [out.verts.new(tuple(v)) for v in pv]
    lay = out.faces.layers.float.new("facet_rand")
    made = 0
    for i, tl in fan.items():
        if len(tl) < 3:
            continue
        c = pv[tl].mean(axis=0)
        nrm = n[i]
        a = np.cross(nrm, [0.0, 0.0, 1.0])
        if np.linalg.norm(a) < 1e-6:
            a = np.cross(nrm, [0.0, 1.0, 0.0])
        a /= np.linalg.norm(a)
        b2 = np.cross(nrm, a)
        ang = [math.atan2(float(np.dot(pv[t] - c, b2)), float(np.dot(pv[t] - c, a))) for t in tl]
        order = [t for _, t in sorted(zip(ang, tl))]
        try:
            f = out.faces.new([bverts[t] for t in order])
        except ValueError:
            continue
        f[lay] = float(rng.random())
        f.smooth = True
        made += 1
    bmesh.ops.remove_doubles(out, verts=out.verts[:], dist=0.004)
    bmesh.ops.recalc_face_normals(out, faces=out.faces[:])
    me = bpy.data.meshes.new("MZ_Testa")
    out.to_mesh(me)
    nfaces = len(out.faces)
    out.free()
    ob = link(bpy.data.objects.new("MZ_Testa", me), parent)
    bev = ob.modifiers.new("Smusso", "BEVEL")
    bev.width = P["bevel"]
    bev.segments = 3
    bev.limit_method = "ANGLE"
    bev.angle_limit = math.radians(4.0)
    bev.profile = 0.6
    wn = ob.modifiers.new("Normali", "WEIGHTED_NORMAL")
    wn.mode = "FACE_AREA"
    wn.weight = 60
    wn.keep_sharp = False
    log.append("testa: %d facce piane (su %d piani)" % (nfaces, made))
    return ob


def arc(cx, cz, rad, a0, a1, k):
    return [(cx + rad * math.cos(math.radians(a0 + (a1 - a0) * i / k)),
             cz + rad * math.sin(math.radians(a0 + (a1 - a0) * i / k))) for i in range(k + 1)]


def ring_profile(r_in, r0, r1, z0, z1, rad, k=6):
    """Sezione arrotondata di un anello: dal bordo interno in basso a quello in alto."""
    pts = [(r_in, z0)]
    pts += arc(r0 - rad, z0 + rad, rad, -90.0, 0.0, k)
    pts += arc(r1 - rad, z1 - rad, rad, 0.0, 90.0, k)
    pts += [(r_in, z1)]
    return pts


def lathe(name, prof, parent, seg=48, groove=None, cap_top=False):
    bm = bmesh.new()
    glay = bm.verts.layers.float.new("groove")
    rings = []
    for (r, z) in prof:
        ring = []
        for s in range(seg):
            th = 2.0 * math.pi * s / seg
            g = groove(th, z) if groove else 0.0
            rr = r * (1.0 - 0.030 * g)
            v = bm.verts.new((rr * math.cos(th), rr * math.sin(th), z))
            v[glay] = g
            ring.append(v)
        rings.append(ring)
    for a, b in zip(rings[:-1], rings[1:]):
        for s in range(seg):
            f = bm.faces.new((a[s], a[(s + 1) % seg], b[(s + 1) % seg], b[s]))
            f.smooth = True
    if cap_top:
        f = bm.faces.new(rings[-1])
        f.smooth = True
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    nq = len(bm.faces)
    bm.free()
    ob = link(bpy.data.objects.new(name, me), parent)
    log.append("%s: %d facce" % (name, nq))
    return ob


def shaft_groove(th, z):
    n = int(P["grooves"])
    w = 0.060
    step = 2.0 * math.pi / n
    dlt = abs(((th + step * 0.5) % step) - step * 0.5)
    g = math.exp(-(dlt / w) ** 2)
    fade = max(0.0, min(1.0, (0.740 - z) / 0.02))
    return g * fade


def build():
    purge(("MZ_",))
    root = link(bpy.data.objects.new("MZ_Mazza", None))
    root.empty_display_size = 0.1
    make_head(root)
    # manico: fusto con scanalature e pomolo
    dz = 0.048
    k = P["shaft_k"]
    shaft = [(0.060, 0.150), (0.066, 0.200), (0.0655, 0.330), (0.064, 0.345), (0.0625, 0.380),
             (0.0600, 0.500), (0.0585, 0.600), (0.0580, 0.655), (0.0600, 0.672), (0.0655, 0.690),
             (0.0670, 0.703), (0.0640, 0.716), (0.0540, 0.727), (0.0380, 0.735), (0.0180, 0.739), (0.004, 0.740)]
    shaft = [(r * k, z + dz) for (r, z) in shaft]
    lathe("MZ_Fusto", shaft, root, seg=96, groove=shaft_groove, cap_top=True)
    # quote assolute dal centro della testa (v9: pila più corta, anelli meno gonfi)
    lathe("MZ_Flangia", ring_profile(0.050, 0.1040, 0.0980, 0.196, 0.246, 0.016), root)
    lathe("MZ_Collo", [(0.050, 0.236), (0.0780, 0.240), (0.0780, 0.298), (0.050, 0.302)], root)
    lathe("MZ_Anello_Scuro", ring_profile(0.055, 0.1000, 0.1000, 0.248, 0.294, 0.018), root)
    lathe("MZ_Anello_Oro", ring_profile(0.055, 0.0935, 0.0935, 0.292, 0.332, 0.009, k=5), root)
    lathe("MZ_Anello_Mano", ring_profile(0.050, 0.0690, 0.0690, 0.330, 0.388, 0.015), root)
    # posa come nelle viste: testa a terra, manico inclinato
    h = Vector(P["lean"]).normalized()
    root.rotation_euler = Vector((0.0, 0.0, 1.0)).rotation_difference(h).to_euler()
    rot = root.rotation_euler.to_matrix()
    head = bpy.data.objects["MZ_Testa"]
    zmin = min((rot @ v.co).z for v in head.data.vertices)
    root.location = (0.0, 0.0, -zmin)


# ---------------------------------------------------------------- materiali

def new_mat(name):
    m = bpy.data.materials.get(name)
    if m is not None:
        bpy.data.materials.remove(m)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return m, nt, bsdf


def sock(coll, ident):
    for s in coll:
        if s.identifier == ident:
            return s
    raise KeyError(ident)


def n_noise(nt, coord, scale, detail=3.0, rough=0.55, distortion=0.0, mapping=None):
    src = coord
    if mapping is not None:
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = mapping
        nt.links.new(coord, mp.inputs["Vector"])
        src = mp.outputs["Vector"]
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = scale
    nz.inputs["Detail"].default_value = detail
    nz.inputs["Roughness"].default_value = rough
    nz.inputs["Distortion"].default_value = distortion
    nt.links.new(src, nz.inputs["Vector"])
    return nz.outputs[0]


def n_ramp(nt, fac, stops, interp="LINEAR"):
    rp = nt.nodes.new("ShaderNodeValToRGB")
    rp.color_ramp.interpolation = interp
    els = rp.color_ramp.elements
    while len(els) < len(stops):
        els.new(0.5)
    for e, (pos, col) in zip(els, stops):
        e.position = pos
        e.color = col if isinstance(col, tuple) else srgb(col)
    nt.links.new(fac, rp.inputs["Fac"])
    return rp.outputs["Color"]


def n_mix(nt, fac, a, b, kind="MIX"):
    mx = nt.nodes.new("ShaderNodeMix")
    mx.data_type = "RGBA"
    mx.blend_type = kind
    for ident, val in (("Factor_Float", fac), ("A_Color", a), ("B_Color", b)):
        s = sock(mx.inputs, ident)
        if hasattr(val, "is_linked"):
            nt.links.new(val, s)
        else:
            s.default_value = val
    return sock(mx.outputs, "Result_Color")


def n_attr(nt, name):
    at = nt.nodes.new("ShaderNodeAttribute")
    at.attribute_name = name
    return at.outputs["Fac"]


def n_bump(nt, height, strength, dist):
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = strength
    bp.inputs["Distance"].default_value = dist
    nt.links.new(height, bp.inputs["Height"])
    return bp.outputs["Normal"]


def assign(obname, mat):
    ob = bpy.data.objects[obname]
    ob.data.materials.clear()
    ob.data.materials.append(mat)


def mats():
    g = (1.0, 1.0, 1.0, 1.0)
    # --- oro della testa con patina
    m, nt, bsdf = new_mat("MZ_Oro_Testa")
    co = nt.nodes.new("ShaderNodeTexCoord").outputs["Object"]
    mott = n_noise(nt, co, 30.0, 4.0, 0.6)
    gold = n_ramp(nt, mott, [(0.30, "#C87812"), (0.52, "#DC8A16"), (0.75, "#E89A20")])
    facet = n_ramp(nt, n_attr(nt, "facet_rand"), [(0.0, (0.74, 0.74, 0.74, 1.0)), (1.0, g)])
    gold = n_mix(nt, 1.0, gold, facet, "MULTIPLY")
    # sfumatura "dipinta": giallo in alto, arancio bruciato in basso (quota nel mondo)
    sepz = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(nt.nodes.new("ShaderNodeNewGeometry").outputs["Position"], sepz.inputs[0])
    mz = nt.nodes.new("ShaderNodeMath")
    mz.operation = "DIVIDE"
    mz.inputs[1].default_value = P["D"]
    nt.links.new(sepz.outputs["Z"], mz.inputs[0])
    grad = n_ramp(nt, mz.outputs[0], [(0.0, (0.84, 0.66, 0.52, 1.0)), (0.55, (0.96, 0.92, 0.88, 1.0)), (1.0, g)])
    gold = n_mix(nt, 1.0, gold, grad, "MULTIPLY")
    edge = n_ramp(nt, nt.nodes.new("ShaderNodeNewGeometry").outputs["Pointiness"], [(0.502, (0, 0, 0, 1)), (0.545, (0.85, 0.85, 0.85, 1))])
    gold = n_mix(nt, edge, gold, srgb("#FFCF52"))
    big = n_noise(nt, co, 6.5, 2.0, 0.5, 1.0)
    fine = n_noise(nt, co, 30.0, 3.0, 0.6, 0.3)
    blend = n_mix(nt, 0.24, big, fine)
    t = P["patina_thr"]
    pm = P["patina_max"]
    mask = n_ramp(nt, blend, [(t, (0, 0, 0, 1)), (t + P["patina_soft"], (pm, pm, pm, 1))], "EASE")
    pat = n_ramp(nt, n_noise(nt, co, 16.0, 2.0, 0.5), [(0.35, "#3F7F6C"), (0.60, "#56937F"), (0.80, "#6CA590")])
    nt.links.new(n_mix(nt, mask, gold, pat), bsdf.inputs["Base Color"])
    nt.links.new(n_ramp(nt, mask, [(0.0, (P["gold_metal"],) * 3 + (1,)), (1.0, (0.05, 0.05, 0.05, 1))]), bsdf.inputs["Metallic"])
    nt.links.new(n_ramp(nt, mask, [(0.0, (P["gold_rough"],) * 3 + (1,)), (1.0, (0.70, 0.70, 0.70, 1))]), bsdf.inputs["Roughness"])
    nt.links.new(n_bump(nt, n_noise(nt, co, 55.0, 2.0, 0.5), 0.07, 0.0015), bsdf.inputs["Normal"])
    assign("MZ_Testa", m)
    # --- oro dell'anello
    m, nt, bsdf = new_mat("MZ_Oro_Anello")
    co = nt.nodes.new("ShaderNodeTexCoord").outputs["Object"]
    nt.links.new(n_ramp(nt, n_noise(nt, co, 9.0, 2.0), [(0.35, "#D88A16"), (0.70, "#EEA62A")]), bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.70
    bsdf.inputs["Roughness"].default_value = 0.38
    assign("MZ_Anello_Oro", m)
    # --- legno del fusto
    m, nt, bsdf = new_mat("MZ_Legno")
    co = nt.nodes.new("ShaderNodeTexCoord").outputs["Object"]
    grain = n_noise(nt, co, 9.0, 3.0, 0.6, 0.2, mapping=(9.0, 9.0, 0.7))
    wood = n_ramp(nt, grain, [(0.30, "#A45618"), (0.55, "#C46C20"), (0.78, "#DC8830")])
    wood = n_mix(nt, n_ramp(nt, n_attr(nt, "groove"), [(0.15, (0, 0, 0, 1)), (0.85, g)]), wood, srgb("#A85420"))
    nt.links.new(wood, bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.52
    nt.links.new(n_bump(nt, grain, 0.12, 0.001), bsdf.inputs["Normal"])
    assign("MZ_Fusto", m)
    # --- legni scuri degli anelli
    for name, cols, obs in (
        ("MZ_Bruno_Chiaro", ("#7A3414", "#9A4A1E", "#B55E28"), ("MZ_Flangia", "MZ_Anello_Mano")),
        ("MZ_Bruno_Scuro", ("#4A1E0D", "#632A14", "#7A3A1E"), ("MZ_Anello_Scuro", "MZ_Collo")),
    ):
        m, nt, bsdf = new_mat(name)
        co = nt.nodes.new("ShaderNodeTexCoord").outputs["Object"]
        nz = n_noise(nt, co, 14.0, 3.0, 0.6, 0.2, mapping=(1.0, 1.0, 0.25))
        nt.links.new(n_ramp(nt, nz, [(0.30, cols[0]), (0.55, cols[1]), (0.78, cols[2])]), bsdf.inputs["Base Color"])
        bsdf.inputs["Roughness"].default_value = 0.38
        nt.links.new(n_bump(nt, nz, 0.10, 0.001), bsdf.inputs["Normal"])
        for o in obs:
            assign(o, m)
    log.append("materiali: %d" % len([x for x in bpy.data.materials if x.name.startswith("MZ_")]))


# ---------------------------------------------------------------- studio

VIEWS = {"fronte": 0.0, "profilo": 90.0, "spalle": 180.0}
TARGET = Vector((0.14, 0.16, 0.47))


def studio():
    purge(("ST_",))
    sc = scene()
    w = bpy.data.worlds.get("ST_Mondo") or bpy.data.worlds.new("ST_Mondo")
    w.use_nodes = True
    wt = w.node_tree
    wt.nodes.clear()
    wo = wt.nodes.new("ShaderNodeOutputWorld")
    bg = wt.nodes.new("ShaderNodeBackground")
    sep = wt.nodes.new("ShaderNodeSeparateXYZ")
    wt.links.new(wt.nodes.new("ShaderNodeTexCoord").outputs["Generated"], sep.inputs[0])
    ma = wt.nodes.new("ShaderNodeMath")
    ma.operation = "MULTIPLY_ADD"
    ma.inputs[1].default_value = 0.5
    ma.inputs[2].default_value = 0.5
    wt.links.new(sep.outputs["Z"], ma.inputs[0])
    # cielo chiaro sopra, terra scura e calda sotto: da' i riflessi bruni sul lato in ombra
    sky = n_ramp(wt, ma.outputs[0], [(0.0, "#1E140E"), (0.44, "#2A1C12"), (0.56, "#D4D5D6"), (1.0, "#F4F5F6")])
    wt.links.new(sky, bg.inputs["Color"])
    wt.links.new(bg.outputs["Background"], wo.inputs["Surface"])
    bg.inputs["Strength"].default_value = P["world"]
    sc.world = w
    # pavimento che raccoglie solo l'ombra
    me = bpy.data.meshes.new("ST_Pavimento")
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=6.0)
    bm.to_mesh(me)
    bm.free()
    fl = link(bpy.data.objects.new("ST_Pavimento", me))
    fl.visible_camera = False
    m, nt, bsdf = new_mat("ST_Pavimento")
    bsdf.inputs["Base Color"].default_value = (0.30, 0.30, 0.31, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.9
    me.materials.append(m)
    # ombra a terra: alone morbido sotto la testa, come nelle immagini di riferimento
    me2 = bpy.data.meshes.new("ST_Ombra")
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=1.0)
    bm.to_mesh(me2)
    bm.free()
    sh = link(bpy.data.objects.new("ST_Ombra", me2))
    sh.location = (0.0, 0.0, 0.002)
    for attr in ("visible_diffuse", "visible_glossy", "visible_transmission", "visible_shadow", "visible_volume_scatter"):
        if hasattr(sh, attr):
            setattr(sh, attr, False)
    m, nt, bsdf = new_mat("ST_Ombra")
    bsdf.inputs["Base Color"].default_value = (0.02, 0.018, 0.016, 1.0)
    bsdf.inputs["Roughness"].default_value = 1.0
    for nm in ("Specular IOR Level", "Specular"):
        if nm in bsdf.inputs:
            bsdf.inputs[nm].default_value = 0.0
    vl = nt.nodes.new("ShaderNodeVectorMath")
    vl.operation = "LENGTH"
    nt.links.new(nt.nodes.new("ShaderNodeTexCoord").outputs["Object"], vl.inputs[0])
    a0 = P["shadow"]
    rr = P["shadow_r"]
    al = n_ramp(nt, vl.outputs["Value"], [(0.0, (a0, a0, a0, 1)), (rr * 0.45, (a0 * 0.5, a0 * 0.5, a0 * 0.5, 1)), (rr, (0, 0, 0, 1))], "EASE")
    nt.links.new(al, bsdf.inputs["Alpha"])
    me2.materials.append(m)
    rig = link(bpy.data.objects.new("ST_Rig", None))
    rig.location = (TARGET.x, TARGET.y, 0.0)

    def area(name, loc, energy, size, color, shadow=True):
        ld = bpy.data.lights.new(name, "AREA")
        ld.shape = "DISK"
        ld.size = size
        ld.energy = energy
        ld.color = color
        if hasattr(ld, "use_shadow"):
            ld.use_shadow = shadow
        ob = link(bpy.data.objects.new(name, ld), rig)
        ob.location = loc
        d = Vector((0.0, 0.0, TARGET.z)) - Vector(loc)
        ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        return ob
    # posizioni nel sistema della vista frontale: camera a -Y, sinistra dell'immagine = -X
    area("ST_Luce_Principale", (-0.6, -1.0, 5.4), P["key"], 6.5, (1.0, 0.97, 0.92))
    area("ST_Luce_Riempimento", (-2.8, -2.0, 1.4), P["fill"], 2.5, (1.0, 0.96, 0.90), shadow=False)
    area("ST_Luce_Contro", (-1.9, 2.6, 2.2), P["rim"], 1.6, (1.0, 0.95, 0.85), shadow=False)
    cd = bpy.data.cameras.new("ST_Camera")
    cd.type = "ORTHO"
    cd.ortho_scale = P["ortho"]
    cam = link(bpy.data.objects.new("ST_Camera", cd), rig)
    el = math.radians(P["elev"])
    cam.location = (0.0, -8.0 * math.cos(el), TARGET.z + 8.0 * math.sin(el))
    d = Vector((0.0, 0.0, TARGET.z)) - Vector(cam.location)
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    sc.camera = cam
    r = sc.render
    r.engine = "CYCLES"
    r.film_transparent = True
    r.resolution_x = r.resolution_y = P["res"]
    r.resolution_percentage = 100
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA"
    sc.cycles.device = P["device"]
    sc.cycles.samples = P["samples"]
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    log.append("studio pronto")


def render():
    from bpy_extras.object_utils import world_to_camera_view
    sc = scene()
    sc.render.resolution_x = sc.render.resolution_y = P["res"]
    sc.cycles.samples = P["samples"]
    sc.cycles.device = P["device"]
    rig = bpy.data.objects["ST_Rig"]
    head = bpy.data.objects["MZ_Testa"]
    meta = {}
    import time
    for name in ARGS.get("views", list(VIEWS)):
        rig.rotation_euler = (0.0, 0.0, math.radians(VIEWS[name]))
        bpy.context.view_layer.update()
        c = head.matrix_world.translation
        uv = world_to_camera_view(sc, sc.camera, c)
        px = P["res"] / P["ortho"]
        meta[name] = {"cx": uv.x * P["res"], "cy": (1.0 - uv.y) * P["res"], "diam": P["D"] * px, "res": P["res"]}
        sc.render.filepath = os.path.join(OUT, "render_%s.png" % name)
        t0 = time.time()
        bpy.ops.render.render(write_still=True, scene=sc.name)
        meta[name]["sec"] = round(time.time() - t0, 1)
    with open(os.path.join(OUT, "views.json"), "w", encoding="utf-8") as fh:
        json.dump(meta, fh)
    log.append("render: %s" % json.dumps(meta))


def save():
    p = os.path.join(OUT, "mazza_test.blend")
    bpy.ops.wm.save_as_mainfile(filepath=p, copy=True)
    log.append("salvato: " + p)


for st in ARGS.get("stages", []):
    {"build": build, "mats": mats, "studio": studio, "render": render, "save": save}[st]()
result = {"log": log}
