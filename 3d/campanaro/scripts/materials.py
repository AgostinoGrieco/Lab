"""Stylized materials: flat saturated colours, soft gradients, little roughness variation."""
import bpy
from mathutils import Vector

PALETTE = {
    "skin": "#EDA276", "blush": "#E46A45", "nose": "#EA5F45", "mouth": "#4A1F1A",
    "blue": "#1B46CC", "orange": "#DB6C19", "orange_dark": "#B9520F",
    "belt": "#5A3022", "strap": "#84452D", "leather_dark": "#48251A",
    "gold": "#CC861C", "patina": "#3F6E5A",
    "bandage": "#F6E7C8", "glove": "#6B3A26", "boot": "#8D4A2B", "sole": "#5E3021",
    "hair": "#5C3824", "wood": "#D9822F", "frame_wood": "#8C4A2C",
    "eye": "#FBF7EE", "pupil": "#24140E", "bg": "#E2E3E4",
}


def srgb(hex_str):
    h = hex_str.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


class Tree:
    """Tiny helper to place nodes left to right."""

    def __init__(self, mat):
        self.nt = mat.node_tree
        self.nt.nodes.clear()
        self.x = -1400

    def node(self, kind, **props):
        n = self.nt.nodes.new(kind)
        n.location = (self.x, 0)
        self.x += 180
        for k, v in props.items():
            setattr(n, k, v)
        return n

    def link(self, a, b):
        self.nt.links.new(a, b)

    def math(self, op, a, b=None, c=None, clamp=False):
        n = self.node("ShaderNodeMath", operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b, c)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                self.link(v, n.inputs[i])
        return n.outputs[0]

    def mix(self, fac, a, b, blend="MIX"):
        n = self.node("ShaderNodeMix", data_type="RGBA", blend_type=blend)
        for sock, v in ((n.inputs[0], fac), (n.inputs[6], a), (n.inputs[7], b)):
            if isinstance(v, (int, float)):
                sock.default_value = v
            elif isinstance(v, tuple):
                sock.default_value = v
            else:
                self.link(v, sock)
        return n.outputs[2]


def make(name, color, rough=0.55, metallic=0.0, sss=0.0, noise=0.05, noise_scale=30.0,
         edge_dark=0.0, gradient=0.22, coords="REST", patina=False, emission=0.0,
         blush=False, specular=0.5, rough_var=0.06):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    t = Tree(mat)
    base = srgb(PALETTE[color]) if color in PALETTE else srgb(color)

    # coordinates that stick to the surface while it deforms
    if coords == "REST":
        co = t.node("ShaderNodeAttribute", attribute_name="rest_position").outputs["Vector"]
    else:
        co = t.node("ShaderNodeTexCoord").outputs["Object"]

    noise_n = t.node("ShaderNodeTexNoise")
    noise_n.inputs["Scale"].default_value = noise_scale
    noise_n.inputs["Detail"].default_value = 3.0
    t.link(co, noise_n.inputs["Vector"])
    nfac = noise_n.outputs["Fac"]

    # subtle value noise on the flat colour
    col = t.mix(0.0, base, base)
    val = t.math("MULTIPLY_ADD", nfac, noise * 2.0, 1.0 - noise)
    mul = t.node("ShaderNodeMix", data_type="RGBA", blend_type="MULTIPLY")
    mul.inputs[0].default_value = 1.0
    t.link(col, mul.inputs[6])
    comb = t.node("ShaderNodeCombineColor")
    for i in range(3):
        t.link(val, comb.inputs[i])
    t.link(comb.outputs[0], mul.inputs[7])
    col = mul.outputs[2]

    if blush:
        att = t.node("ShaderNodeAttribute", attribute_name="blush").outputs["Fac"]
        col = t.mix(att, col, srgb(PALETTE["blush"]))

    rough_sock = None
    if patina:
        big = t.node("ShaderNodeTexNoise")
        big.inputs["Scale"].default_value = 2.3
        big.inputs["Detail"].default_value = 7.0
        big.inputs["Roughness"].default_value = 0.66
        big.inputs["Distortion"].default_value = 0.6
        t.link(co, big.inputs["Vector"])
        ramp = t.node("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.525
        ramp.color_ramp.elements[1].position = 0.600
        t.link(big.outputs["Fac"], ramp.inputs["Fac"])
        mask = ramp.outputs["Color"]
        pat = srgb(PALETTE["patina"])
        col = t.mix(mask, col, pat)
        met = t.math("MULTIPLY", t.math("SUBTRACT", 1.0, mask), metallic)
        rough_sock = t.math("MULTIPLY_ADD", mask, 0.45, rough)
    else:
        met = None

    # soft top-down gradient: surfaces facing down get darker and warmer
    geo = t.node("ShaderNodeNewGeometry")
    sep = t.node("ShaderNodeSeparateXYZ")
    t.link(geo.outputs["Normal"], sep.inputs[0])
    g = t.node("ShaderNodeMapRange")
    g.inputs["From Min"].default_value = -1.0
    g.inputs["From Max"].default_value = 1.0
    g.inputs["To Min"].default_value = 1.0 - gradient
    g.inputs["To Max"].default_value = 1.0 + gradient * 0.25
    t.link(sep.outputs["Z"], g.inputs["Value"])
    gcol = t.node("ShaderNodeCombineColor")
    t.link(g.outputs[0], gcol.inputs[0])
    t.link(t.math("POWER", g.outputs[0], 1.15), gcol.inputs[1])
    t.link(t.math("POWER", g.outputs[0], 1.35), gcol.inputs[2])
    col = t.mix(1.0, col, gcol.outputs[0], "MULTIPLY")

    if edge_dark > 0:
        lw = t.node("ShaderNodeLayerWeight")
        lw.inputs["Blend"].default_value = 0.35
        k = t.math("MULTIPLY", lw.outputs["Facing"], edge_dark, clamp=True)
        col = t.mix(k, col, srgb(PALETTE["leather_dark"]))

    bsdf = t.node("ShaderNodeBsdfPrincipled")
    t.link(col, bsdf.inputs["Base Color"])
    if met is not None:
        t.link(met, bsdf.inputs["Metallic"])
    else:
        bsdf.inputs["Metallic"].default_value = metallic
    if rough_sock is None:
        rough_sock = t.math("MULTIPLY_ADD", nfac, rough_var * 2, rough - rough_var)
    t.link(rough_sock, bsdf.inputs["Roughness"])
    bsdf.inputs["Specular IOR Level"].default_value = specular
    if sss > 0:
        bsdf.inputs["Subsurface Weight"].default_value = sss
        bsdf.inputs["Subsurface Radius"].default_value = (1.0, 0.35, 0.2)
        bsdf.inputs["Subsurface Scale"].default_value = 0.035
    if emission > 0:
        bsdf.inputs["Emission Color"].default_value = base
        bsdf.inputs["Emission Strength"].default_value = emission
    out = t.node("ShaderNodeOutputMaterial")
    t.link(bsdf.outputs[0], out.inputs[0])
    mat.diffuse_color = base
    mat.roughness = rough
    mat.metallic = metallic
    return mat


def build_library():
    m = {}
    m["Skin"] = make("Skin", "skin", rough=0.48, sss=0.22, noise=0.015, blush=True, gradient=0.20, specular=0.35)
    m["Nose"] = make("Nose", "nose", rough=0.40, sss=0.25, noise=0.01, gradient=0.16, specular=0.4)
    m["MouthInside"] = make("MouthInside", "mouth", rough=0.7, noise=0.0, gradient=0.0)
    m["TunicBlue"] = make("TunicBlue", "blue", rough=0.72, noise=0.07, noise_scale=38, gradient=0.26, specular=0.25)
    m["ApronOrange"] = make("ApronOrange", "orange", rough=0.70, noise=0.07, noise_scale=34, gradient=0.24, specular=0.25)
    m["Stitch"] = make("Stitch", "orange_dark", rough=0.7, noise=0.03)
    m["LeatherBelt"] = make("LeatherBelt", "belt", rough=0.55, noise=0.06, noise_scale=22, edge_dark=0.55)
    m["LeatherStrap"] = make("LeatherStrap", "strap", rough=0.55, noise=0.06, noise_scale=22, edge_dark=0.55)
    m["LeatherGlove"] = make("LeatherGlove", "glove", rough=0.58, noise=0.05, noise_scale=20, edge_dark=0.5)
    m["LeatherBoot"] = make("LeatherBoot", "boot", rough=0.55, noise=0.05, noise_scale=20, edge_dark=0.5)
    m["LeatherSole"] = make("LeatherSole", "sole", rough=0.65, noise=0.05, edge_dark=0.4)
    m["Bandage"] = make("Bandage", "bandage", rough=0.8, noise=0.05, noise_scale=45, gradient=0.20, specular=0.2)
    m["Hair"] = make("Hair", "hair", rough=0.55, noise=0.08, noise_scale=55, edge_dark=0.3)
    m["EyeWhite"] = make("EyeWhite", "eye", rough=0.25, noise=0.0, gradient=0.10)
    m["Pupil"] = make("Pupil", "pupil", rough=0.2, noise=0.0, gradient=0.0)
    m["Highlight"] = make("Highlight", "#FFFFFF", rough=0.2, noise=0.0, gradient=0.0, emission=2.0)
    m["HeadphoneBlue"] = make("HeadphoneBlue", "blue", rough=0.42, noise=0.02, gradient=0.22)
    m["Gold"] = make("Gold", "gold", rough=0.36, metallic=0.62, noise=0.05, noise_scale=12, gradient=0.10, rough_var=0.10)
    m["GoldPatina"] = make("GoldPatina", "gold", rough=0.38, metallic=0.62, noise=0.06, noise_scale=10,
                           gradient=0.10, coords="OBJECT", patina=True)
    m["Wood"] = make("Wood", "wood", rough=0.6, noise=0.08, noise_scale=26, gradient=0.2)
    m["FrameWood"] = make("FrameWood", "frame_wood", rough=0.62, noise=0.08, noise_scale=26, edge_dark=0.3)
    return m


ASSIGN = {
    "Body": ["Skin", "Skin"],          # the mouth line is the separate Mouth object
    "Tunic": ["TunicBlue"], "Apron": ["ApronOrange"], "ApronStitches": ["Stitch"],
    "Belt": ["LeatherBelt"], "Buckle": ["Gold"],
    "Strap": ["LeatherStrap"], "StrapBuckle": ["Gold"], "StrapRivets": ["Gold"],
    "Glove": ["LeatherGlove"], "GloveStitches": ["Bandage"],
    "Boot": ["LeatherBoot"], "BootCuff": ["LeatherStrap"], "Sole": ["LeatherSole"],
    "BandageArm": ["Bandage"], "BandageLeg": ["Bandage"],
    "Eye": ["EyeWhite"], "Pupil": ["Pupil"], "Highlight": ["Highlight"],
    "LidUpper": ["Skin"], "LidLower": ["Skin"],
    "Brow": ["Hair"], "Mustache": ["Hair"], "Mouth": ["MouthInside"], "Nose": ["Nose"],
    "HeadphoneCup": ["HeadphoneBlue", "Gold"], "Headband": ["LeatherStrap", "LeatherBelt"],
    "Bell": ["GoldPatina"], "BellCrown": ["GoldPatina"], "BellClapper": ["Gold"],
    "BellCrackCutter": ["GoldPatina"],
    "Frame": ["FrameWood"], "FrameCaps": ["Gold"],
    "MaceHandle": ["Wood", "Gold", "LeatherBelt"], "MaceHead": ["GoldPatina"],
}


def paint_blush(body_ob):
    """Per-vertex blush mask on the cheeks (follows the mesh when it deforms)."""
    me = body_ob.data
    att = me.attributes.get("blush") or me.attributes.new("blush", "FLOAT", "POINT")
    import body as _b
    centers = [_b.head_xf((0.150, -0.262, 1.492)), _b.head_xf((-0.150, -0.262, 1.492))]
    for v in me.vertices:
        d = min((v.co - c).length for c in centers)
        k = max(0.0, 1.0 - d / 0.14)
        att.data[v.index].value = min(1.0, k * 1.5) * 0.75


def apply(obs):
    lib = build_library()
    for name, ob in obs.items():
        key = name.split(".")[0]
        if key not in ASSIGN or ob.type != "MESH":
            continue
        # materials.clear() resets every face to slot 0: keep the indices set while modelling
        idx = [0] * len(ob.data.polygons)
        ob.data.polygons.foreach_get("material_index", idx)
        ob.data.materials.clear()
        for mname in ASSIGN[key]:
            ob.data.materials.append(lib[mname])
        ob.data.polygons.foreach_set("material_index", [min(i, len(ASSIGN[key]) - 1) for i in idx])
        if key not in ("Bell", "BellCrackCutter"):
            ob.add_rest_position_attribute = True
    paint_blush(obs["Body"])
    return lib
