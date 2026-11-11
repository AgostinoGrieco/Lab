"""Armature, controls, constraints and skin weights for the Campanaro."""
import math

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.interpolate import poly_3d_calc

import body
import face
import kit
import parts
import props

SIDES = (("L", 1.0), ("R", -1.0))
FINGERS = ("thumb", "index", "middle", "ring", "pinky")
COLOR = {"L": "THEME04", "R": "THEME01", "C": "THEME09"}      # blue, red, yellow
BODY_DEFORM = ["hips", "spine_01", "spine_02", "spine_03", "neck", "head"] + [
    f"{n}.{s}" for s in "LR" for n in ("clavicle", "upperarm", "forearm", "hand", "thigh", "shin", "foot")]


def mx(v, sign):
    return Vector((v.x * sign, v.y, v.z))


# ----------------------------------------------------------------------------
# widgets
# ----------------------------------------------------------------------------
def make_widgets():
    col = kit.collection("Widgets")
    col.hide_render = True
    out = {}

    def wire(name, verts, edges):
        me = bpy.data.meshes.new(name)
        me.from_pydata(verts, edges, [])
        ob = bpy.data.objects.new(name, me)
        col.objects.link(ob)
        ob.hide_render = True
        return ob

    n = 24
    circ = [(math.cos(2 * math.pi * k / n), 0.0, math.sin(2 * math.pi * k / n)) for k in range(n)]
    out["circle"] = wire("WGT_circle", circ, [(k, (k + 1) % n) for k in range(n)])
    c = [(x, y, z) for z in (-1, 1) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    ce = [(0, 1), (1, 2), (2, 3), (3, 0), (4, 5), (5, 6), (6, 7), (7, 4), (0, 4), (1, 5), (2, 6), (3, 7)]
    out["cube"] = wire("WGT_cube", c, ce)
    sv, se = [], []
    for axis in range(3):
        base = len(sv)
        for k in range(n):
            a = 2 * math.pi * k / n
            p = [0.0, 0.0, 0.0]
            p[axis] = math.cos(a)
            p[(axis + 1) % 3] = math.sin(a)
            sv.append(tuple(p))
            se.append((base + k, base + (k + 1) % n))
    out["sphere"] = wire("WGT_sphere", sv, se)
    col.hide_viewport = True
    return out


# ----------------------------------------------------------------------------
# armature
# ----------------------------------------------------------------------------
def pole_angle(base, ik, pole_loc):
    def signed(u, v, n):
        a = u.angle(v)
        if u.cross(v).angle(n) < 1:
            a = -a
        return a
    pole_normal = (ik.tail - base.head).cross(pole_loc - base.head)
    proj = pole_normal.cross(base.tail - base.head)
    return signed(base.x_axis, proj, base.tail - base.head)


def build_armature():
    arm = bpy.data.armatures.new("RigData")
    rig = bpy.data.objects.new("Rig", arm)
    kit.collection("Character").objects.link(rig)
    kit.set_active(rig)
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm.edit_bones
    info = {"poles": {}, "deform": [], "controls": [], "mch": [], "face": [], "fingers": [], "props": []}

    def bone(name, head, tail, parent=None, deform=False, connect=False, roll_z=None, group="controls"):
        b = eb.new(name)
        b.head, b.tail = Vector(head), Vector(tail)
        if parent:
            b.parent = eb[parent]
            b.use_connect = connect
        b.use_deform = deform
        if roll_z is not None:
            b.align_roll(Vector(roll_z))
        info[group].append(name)
        return b

    bone("CTRL_root", (0, 0, 0), (0, 0.45, 0), group="controls")
    bone("CTRL_torso", (0, 0.0, 0.84), (0, 0.30, 0.84), "CTRL_root", group="controls")
    bone("hips", (0, 0, 0.84), (0, 0, 0.62), "CTRL_torso", deform=True, group="deform")
    bone("spine_01", (0, 0, 0.84), (0, 0, 0.99), "CTRL_torso", deform=True, group="deform")
    bone("spine_02", (0, 0, 0.99), (0, 0, 1.13), "spine_01", deform=True, connect=True, group="deform")
    bone("spine_03", (0, 0, 1.13), (0, 0, 1.34), "spine_02", deform=True, connect=True, group="deform")
    bone("neck", (0, 0.0, 1.34), (0, -0.02, 1.46), "spine_03", deform=True, group="deform")
    bone("head", (0, -0.02, 1.46), (0, -0.02, 1.80), "neck", deform=True, connect=True, group="deform")
    bone("jaw", (0, -0.07, 1.475), (0, -0.32, 1.31), "head", deform=True, group="face")

    # face
    for s, sg in SIDES:
        e = mx(face.EYE_C, sg)
        bone(f"eye.{s}", e, e + Vector((0, -0.07, 0)), "head", group="face", roll_z=(0, 0, 1))
        bone(f"lid.{s}", e, e + Vector((0, -0.06, 0.012)), "head", group="face", roll_z=(0, 0, 1))
        bc = mx(Vector(face.BROW_PATH[2]), sg)
        bone(f"brow.{s}", bc + Vector((0, 0.03, 0)), bc + Vector((0, -0.05, 0)), "head", group="face", roll_z=(0, 0, 1))
        p0 = mx(Vector(face.STACHE_HALF[0]), sg) + Vector((sg * 0.015, 0, 0))
        p1 = mx(Vector(face.STACHE_HALF[3]), sg)
        p2 = mx(Vector(face.STACHE_HALF[7]), sg)
        bone(f"mustache_base.{s}", p0, p1, "head", deform=True, group="face", roll_z=(0, 0, 1))
        bone(f"mustache_tip.{s}", p1, p2, f"mustache_base.{s}", deform=True, connect=True, group="face", roll_z=(0, -1, 0))
    bone("CTRL_eyes_target", (0, -1.20, face.EYE_C.z), (0, -1.20, face.EYE_C.z + 0.08), "head", group="controls")

    # arms, hands
    W, f, n, s_ax = parts.hand_frame()
    H = parts.HAND
    for s, sg in SIDES:
        sh, el, wr = mx(body.SHOULDER, sg), mx(body.ELBOW, sg), mx(body.WRIST, sg)
        nrm = mx(n, sg)
        bone(f"clavicle.{s}", (sg * 0.07, 0, 1.34), sh + Vector((-sg * 0.02, 0, 0.01)), "spine_03", deform=True, group="deform")
        bone(f"upperarm.{s}", sh, el, f"clavicle.{s}", deform=True, group="deform", roll_z=(0, 0, 1))
        bone(f"forearm.{s}", el, wr, f"upperarm.{s}", deform=True, connect=True, group="deform", roll_z=(0, 0, 1))
        palm_end = mx(H["palm_end"], sg)
        bone(f"hand.{s}", wr, palm_end, f"forearm.{s}", deform=True, group="deform", roll_z=nrm)
        b = bone(f"CTRL_hand_ik.{s}", wr, palm_end, "CTRL_root", group="controls", roll_z=nrm)
        pole = el + Vector((0, 0.75, 0.0))
        bone(f"CTRL_elbow_pole.{s}", pole, pole + Vector((0, 0.12, 0)), "CTRL_torso", group="controls")
        info["poles"][f"arm.{s}"] = pole
        bone(f"MCH_curl.{s}", wr + Vector((0, 0, 0.3)), wr + Vector((0, 0, 0.36)), "CTRL_root", group="mch")
        for fn in FINGERS:
            pts = [mx(p, sg) for p in H[fn]]
            lat = mx(H[fn + "_lat"], sg)
            for k in range(3):
                d = (pts[k + 1] - pts[k]).normalized()
                # local Z towards the flexing side so that +X rotation curls the finger
                z = d.cross(lat) * 1.0
                if fn == "thumb":
                    flex = mx((f * 0.55 - n * 0.75 - s_ax * 0.35), sg)
                    if z.dot(flex) < 0:
                        z = -z
                elif z.dot(-nrm) < 0:
                    z = -z
                parent = f"hand.{s}" if k == 0 else f"{fn}_{k:02d}.{s}"
                bone(f"{fn}_{k + 1:02d}.{s}", pts[k], pts[k + 1], parent, deform=True, connect=(k > 0),
                     roll_z=z, group="fingers")

    # legs
    for s, sg in SIDES:
        hip, kn, an = mx(body.HIP, sg), mx(body.KNEE, sg), mx(body.ANKLE, sg)
        ball, toe = mx(parts.FOOT["ball"], sg), mx(parts.FOOT["toe"], sg)
        bone(f"thigh.{s}", hip, kn, "hips", deform=True, group="deform", roll_z=(0, -1, 0))
        bone(f"shin.{s}", kn, an, f"thigh.{s}", deform=True, connect=True, group="deform", roll_z=(0, -1, 0))
        bone(f"foot.{s}", an, ball, f"shin.{s}", deform=True, group="deform", roll_z=(0, 0, 1))
        bone(f"toe.{s}", ball, toe, f"foot.{s}", deform=True, connect=True, group="deform", roll_z=(0, 0, 1))
        bone(f"CTRL_foot_ik.{s}", an, ball, "CTRL_root", group="controls", roll_z=(0, 0, 1))
        pole = kn + Vector((0, -0.80, 0.0))
        bone(f"CTRL_knee_pole.{s}", pole, pole + Vector((0, -0.12, 0)), f"CTRL_foot_ik.{s}", group="controls")
        info["poles"][f"leg.{s}"] = pole

    # props
    bm_ = props.bell_matrix()
    bone("bell", props.BELL_PIVOT, props.BELL_PIVOT + props.BELL_AXIS * 0.70, "spine_03", group="props", roll_z=(0, -1, 0))
    c0 = bm_ @ Vector((0, 0, -0.10))
    c1 = bm_ @ Vector((0, 0, -0.86))
    bone("clapper", c0, c1, "bell", group="props", roll_z=(0, -1, 0))
    g, ax = props.MACE["grip"], props.MACE["axis"]
    bone("CTRL_mace", g, g + ax * 0.50, "CTRL_root", group="props", roll_z=(0, 0, 1))

    # pole angles need edit bones
    pa = {}
    for s, sg in SIDES:
        pa[f"arm.{s}"] = pole_angle(eb[f"upperarm.{s}"], eb[f"forearm.{s}"], info["poles"][f"arm.{s}"])
        pa[f"leg.{s}"] = pole_angle(eb[f"thigh.{s}"], eb[f"shin.{s}"], info["poles"][f"leg.{s}"])
    bpy.ops.object.mode_set(mode="OBJECT")
    info["pole_angle"] = pa
    return rig, info


def driver(target, path, rig, expr_path, expression=None, index=-1):
    fc = target.driver_add(path, index) if index >= 0 else target.driver_add(path)
    d = fc.driver
    v = d.variables.new()
    v.name = "v"
    v.type = "SINGLE_PROP"
    v.targets[0].id = rig
    v.targets[0].data_path = expr_path
    if expression:
        d.type = "SCRIPTED"
        d.expression = expression
    else:
        d.type = "AVERAGE"
    return fc


def setup_pose(rig, info, widgets):
    arm = rig.data
    pb = rig.pose.bones
    kit.set_active(rig)
    bpy.ops.object.mode_set(mode="POSE")
    for b in pb:
        # quaternions for body controls; Euler where one axis matters (fingers, curl driver)
        euler = b.name.startswith(("MCH_",) + FINGERS)
        b.rotation_mode = "XYZ" if euler else "QUATERNION"

    def prop(bone_name, key, default, lo, hi, desc):
        b = pb[bone_name]
        b[key] = default
        ui = b.id_properties_ui(key)
        ui.update(min=lo, max=hi, soft_min=lo, soft_max=hi, description=desc, default=default)
        return f'pose.bones["{bone_name}"]["{key}"]'

    for s, sg in SIDES:
        # --- arm IK with pole, switchable to FK ---------------------------------
        ikfk = prop(f"CTRL_hand_ik.{s}", "ik_fk", 1.0, 0.0, 1.0, "1 = IK arm, 0 = FK arm")
        c = pb[f"forearm.{s}"].constraints.new("IK")
        c.name = "IK arm"
        c.target, c.subtarget = rig, f"CTRL_hand_ik.{s}"
        c.pole_target, c.pole_subtarget = rig, f"CTRL_elbow_pole.{s}"
        c.pole_angle = info["pole_angle"][f"arm.{s}"]
        c.chain_count = 2
        c.use_stretch = False
        driver(c, "influence", rig, ikfk)
        c = pb[f"hand.{s}"].constraints.new("COPY_ROTATION")
        c.name = "IK hand rotation"
        c.target, c.subtarget = rig, f"CTRL_hand_ik.{s}"
        driver(c, "influence", rig, ikfk)
        # --- finger curl slider --------------------------------------------------
        curl = prop(f"CTRL_hand_ik.{s}", "curl", 0.0, -0.3, 1.0, "Curls all the fingers of this hand")
        mch = pb[f"MCH_curl.{s}"]
        driver(mch, "rotation_euler", rig, curl, "v*1.45", index=0)
        for fn in FINGERS:
            for k in (1, 2, 3):
                c = pb[f"{fn}_{k:02d}.{s}"].constraints.new("COPY_ROTATION")
                c.name = "Curl"
                c.target, c.subtarget = rig, f"MCH_curl.{s}"
                c.use_x, c.use_y, c.use_z = True, False, False
                c.mix_mode = "ADD"
                c.target_space = c.owner_space = "LOCAL"
                if fn == "thumb":
                    c.influence = (0.25, 0.55, 0.65)[k - 1]
                else:
                    c.influence = (0.95, 1.0, 0.8)[k - 1]
        # --- leg IK with pole ------------------------------------------------------
        c = pb[f"shin.{s}"].constraints.new("IK")
        c.name = "IK leg"
        c.target, c.subtarget = rig, f"CTRL_foot_ik.{s}"
        c.pole_target, c.pole_subtarget = rig, f"CTRL_knee_pole.{s}"
        c.pole_angle = info["pole_angle"][f"leg.{s}"]
        c.chain_count = 2
        c.use_stretch = False
        c = pb[f"foot.{s}"].constraints.new("COPY_ROTATION")
        c.name = "IK foot rotation"
        c.target, c.subtarget = rig, f"CTRL_foot_ik.{s}"
        # --- eyes ------------------------------------------------------------------
        c = pb[f"eye.{s}"].constraints.new("DAMPED_TRACK")
        c.name = "Look at"
        c.target, c.subtarget = rig, "CTRL_eyes_target"
        c.track_axis = "TRACK_Y"
        # lock transforms that should not be animated
        for nme in (f"forearm.{s}", f"shin.{s}"):
            pb[nme].lock_ik_y = True
            pb[nme].lock_ik_z = True

    # --- mace: child of the right hand, switchable ------------------------------------
    in_hand = prop("CTRL_mace", "in_hand", 1.0, 0.0, 1.0, "1 = mace follows the right hand, 0 = free")
    bpy.context.view_layer.update()
    c = pb["CTRL_mace"].constraints.new("CHILD_OF")
    c.name = "In right hand"
    c.target, c.subtarget = rig, "hand.R"
    c.inverse_matrix = (rig.matrix_world @ pb["hand.R"].matrix).inverted()
    driver(c, "influence", rig, in_hand)

    # --- shapes, colours, collections ----------------------------------------------------
    shapes = {
        "CTRL_root": ("circle", 2.2), "CTRL_torso": ("cube", 1.3), "CTRL_eyes_target": ("circle", 1.2),
        "CTRL_mace": ("sphere", 0.5), "bell": ("sphere", 0.6), "clapper": ("circle", 0.25),
        "hips": ("circle", 2.3), "spine_01": ("circle", 3.2), "spine_02": ("circle", 3.6), "spine_03": ("circle", 2.6),
        "neck": ("circle", 2.6), "head": ("circle", 1.0), "jaw": ("cube", 0.25),
    }
    for s in "LR":
        shapes.update({f"CTRL_hand_ik.{s}": ("cube", 0.75), f"CTRL_foot_ik.{s}": ("cube", 0.8),
                       f"CTRL_elbow_pole.{s}": ("sphere", 0.5), f"CTRL_knee_pole.{s}": ("sphere", 0.5),
                       f"clavicle.{s}": ("circle", 0.5), f"upperarm.{s}": ("circle", 0.7),
                       f"forearm.{s}": ("circle", 0.65), f"hand.{s}": ("circle", 0.8),
                       f"brow.{s}": ("cube", 0.35), f"lid.{s}": ("circle", 0.6),
                       f"mustache_base.{s}": ("circle", 0.3), f"mustache_tip.{s}": ("circle", 0.35)})
    for name, (shape, scale) in shapes.items():
        b = pb[name]
        b.custom_shape = widgets[shape]
        b.custom_shape_scale_xyz = (scale, scale, scale)
        b.use_custom_shape_bone_size = True
    for b in pb:
        key = "L" if b.name.endswith(".L") else ("R" if b.name.endswith(".R") else "C")
        b.color.palette = COLOR[key]
        arm.bones[b.name].color.palette = COLOR[key]
    bpy.ops.object.mode_set(mode="OBJECT")

    cols = {}
    for cname in ("Controls", "Deform", "Fingers", "Face", "Props", "Mechanism"):
        cols[cname] = arm.collections.new(cname)
    table = {"controls": "Controls", "deform": "Deform", "fingers": "Fingers", "face": "Face",
             "props": "Props", "mch": "Mechanism"}
    for group, names in info.items():
        if group in table:
            for nme in names:
                cols[table[group]].assign(arm.bones[nme])
    cols["Mechanism"].is_visible = False
    arm.display_type = "OCTAHEDRAL"
    rig.show_in_front = True


# ----------------------------------------------------------------------------
# weights
# ----------------------------------------------------------------------------
def set_weights(ob, table):
    """table: {vertex index: {group name: weight}}. Replaces all weights of those verts."""
    idx = list(table.keys())
    for g in ob.vertex_groups:
        g.remove(idx)
    for i, ws in table.items():
        tot = sum(ws.values())
        if tot <= 0:
            continue
        for name, w in ws.items():
            if w <= 1e-4:
                continue
            g = ob.vertex_groups.get(name) or ob.vertex_groups.new(name=name)
            g.add([i], w / tot, "REPLACE")


def get_weights(ob):
    names = {g.index: g.name for g in ob.vertex_groups}
    return [{names[g.group]: g.weight for g in v.groups if g.weight > 1e-5} for v in ob.data.vertices]


def add_armature(ob, rig):
    m = ob.modifiers.new("Armature", "ARMATURE")
    m.object = rig
    with bpy.context.temp_override(object=ob, active_object=ob, selected_objects=[ob]):
        bpy.ops.object.modifier_move_to_index(modifier="Armature", index=0)
    ob.parent = rig
    return m


def bone_parent(ob, rig, bone_name):
    mw = ob.matrix_world.copy()
    ob.parent = rig
    ob.parent_type = "BONE"
    ob.parent_bone = bone_name
    bpy.context.view_layer.update()
    ob.matrix_world = mw


def skin_body(body_ob, rig):
    """Automatic (bone heat) weights on the body, then region fixes."""
    arm = rig.data
    saved = {b.name: b.use_deform for b in arm.bones}
    for b in arm.bones:
        b.use_deform = b.name in BODY_DEFORM
    mods = [(m.name, m.type, m.levels if m.type == "SUBSURF" else None) for m in body_ob.modifiers]
    body_ob.modifiers.clear()
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    body_ob.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    for b in arm.bones:
        b.use_deform = saved[b.name]
    auto = get_weights(body_ob)
    n_unweighted = sum(1 for w in auto if not w)
    print("AUTO WEIGHTS: vertices", len(auto), "unweighted", n_unweighted)
    kit.add_subsurf(body_ob)
    fix_body_weights(body_ob, auto)
    return auto


def fix_body_weights(body_ob, auto):
    """Region fixes on top of the automatic weights: shoulders, elbows, knees, belt, jaw."""
    me = body_ob.data
    part = me.attributes["part"].data
    ring = me.attributes["ring"].data
    colm = me.attributes["col"].data
    arm_names = [r[0] for r in body.ARM_RINGS]
    leg_names = [r[0] for r in body.LEG_RINGS]
    R = body.RIDX
    table = {}
    for v in me.vertices:
        i = v.index
        p, r, c = part[i].value, ring[i].value, colm[i].value
        s = "L" if v.co.x >= 0 else "R"
        w = dict(auto[i])
        if p == body.PART_ARM:
            name = arm_names[r] if r < len(arm_names) else "tip"
            up, fo, ha, cl = f"upperarm.{s}", f"forearm.{s}", f"hand.{s}", f"clavicle.{s}"
            fixed = {
                "bicep": {up: 1.0},
                "el1": {up: 0.78, fo: 0.22}, "el2": {up: 0.5, fo: 0.5}, "el3": {up: 0.22, fo: 0.78},
                "fore1": {fo: 1.0}, "fore2": {fo: 1.0},
                "wr1": {fo: 1.0}, "wr2": {fo: 0.85, ha: 0.15}, "wr3": {fo: 0.65, ha: 0.35},
                "tip": {fo: 0.5, ha: 0.5},
            }
            if name in fixed:
                w = fixed[name]
            else:
                # shoulder rings: the top follows the clavicle, the armpit follows the chest
                top = math.cos(2 * math.pi * c / body.ARM_N)          # 1 top, -1 armpit
                k = {"sh0": 0.42, "delt": 0.74, "sh2": 0.94}[name]
                rest = 1.0 - k
                w = {up: k, cl: rest * (0.55 + 0.35 * top), "spine_03": rest * (0.45 - 0.35 * top)}
        elif p == body.PART_LEG:
            name = leg_names[r] if r < len(leg_names) else "tip"
            th, sh, ft = f"thigh.{s}", f"shin.{s}", f"foot.{s}"
            fixed = {
                "th2": {th: 1.0},
                "kn1": {th: 0.78, sh: 0.22}, "kn2": {th: 0.5, sh: 0.5}, "kn3": {th: 0.22, sh: 0.78},
                "calf": {sh: 1.0}, "shin": {sh: 1.0},
                "an1": {sh: 0.8, ft: 0.2}, "an2": {sh: 0.5, ft: 0.5}, "an3": {sh: 0.2, ft: 0.8},
                "tip": {ft: 1.0},
            }
            if name in fixed:
                w = fixed[name]
            elif name == "th1":
                # hip crease: outer side follows the thigh, inner side keeps some pelvis
                inner = max(0.0, -math.sin(math.radians(-30 + 30 * c)))
                w = {th: 0.72 - 0.2 * inner, "hips": 0.28 + 0.2 * inner}
        elif p == body.PART_TORSO:
            if r == -1 or r == R["crotch"] or r == R["hipA"]:
                # keep the other leg from pulling across the crotch
                w = {k: x for k, x in w.items() if not k.startswith(("shin", "foot"))}
                if abs(v.co.x) < 0.02:
                    w = {"hips": 1.0}
            elif r in (R["hipB"], R["belly"]):
                w = {"hips": 1.0}
            elif r == R["belt"]:
                w = {"hips": 0.8, "spine_01": 0.2}
            elif r == R["waist"]:
                w = {"hips": 0.15, "spine_01": 0.6, "spine_02": 0.25}
            elif r == R["chest0"]:
                w = {"spine_01": 0.2, "spine_02": 0.6, "spine_03": 0.2}
            # arms must never pull the flanks
            if r <= R["chest0"]:
                w = {k: x for k, x in w.items() if not k.startswith(("upperarm", "forearm", "hand", "clavicle"))} or w
        elif p == body.PART_HEAD:
            w = {"head": 1.0}
            # jaw: front part of the rings below the mouth
            ring_k = {R["underchin"]: 0.45, R["chinB"]: 1.0, R["chinF"]: 1.0, R["lipL"]: 1.0, R["mouthL"]: 1.0}
            col_k = {0: 1.0, 1: 1.0, 2: 0.9, 3: 0.55, 4: 0.2}
            if r in ring_k and c in col_k:
                j = ring_k[r] * col_k[c]
                w = {"jaw": j, "head": 1.0 - j}
        if p == body.PART_TORSO and r == R["neck"]:
            w = {"neck": 0.6, "spine_03": 0.25, "head": 0.15}
        table[i] = w
    set_weights(body_ob, table)
    # hide what the clothes cover (keeps the body one mesh, avoids poke-through)
    g = body_ob.vertex_groups.new(name="under_clothes")
    arm_hide = {arm_names.index("fore1")}
    # knee under the bandage, and everything below it inside the boot (ring len(leg_names) is the foot tip)
    leg_hide = {leg_names.index(n) for n in ("kn1", "kn2", "kn3", "calf", "shin", "an1", "an2", "an3")}
    leg_hide.add(len(leg_names))
    hidden = [v.index for v in me.vertices
              if (part[v.index].value == body.PART_TORSO and R["hipB"] <= ring[v.index].value <= R["chest0"])
              or (part[v.index].value == body.PART_ARM and ring[v.index].value in arm_hide)
              or (part[v.index].value == body.PART_LEG and ring[v.index].value in leg_hide)]
    g.add(hidden, 1.0, "REPLACE")
    m = body_ob.modifiers.new("HideUnderClothes", "MASK")
    m.vertex_group = "under_clothes"
    m.invert_vertex_group = True


def smooth_weights(ob, passes=2, factor=0.5, only=None):
    """Laplacian smoothing of all weights over mesh edges (keeps them normalised)."""
    me = ob.data
    nbr = [[] for _ in me.vertices]
    for e in me.edges:
        a, b = e.vertices
        nbr[a].append(b)
        nbr[b].append(a)
    w = get_weights(ob)
    for _ in range(passes):
        new = []
        for i, wi in enumerate(w):
            if (only is not None and i not in only) or not nbr[i]:
                new.append(wi)
                continue
            acc = {}
            for j in nbr[i]:
                for k, x in w[j].items():
                    acc[k] = acc.get(k, 0.0) + x / len(nbr[i])
            mix = {}
            for k in set(acc) | set(wi):
                mix[k] = wi.get(k, 0.0) * (1 - factor) + acc.get(k, 0.0) * factor
            new.append(mix)
        w = new
    set_weights(ob, {i: wi for i, wi in enumerate(w) if only is None or i in only})


class Transfer:
    """Nearest-surface weight transfer from the body cage."""

    def __init__(self, src):
        me = src.data
        self.me = me
        self.bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
        self.w = get_weights(src)

    def at(self, co, keep=None, scale=None):
        """Weights of the nearest point of the source surface.

        keep = tuple of name prefixes to keep; scale = {prefix: factor}.
        """
        loc, nrm, fi, dist = self.bvh.find_nearest(co)
        poly = self.me.polygons[fi]
        cos = [self.me.vertices[i].co for i in poly.vertices]
        ws = list(poly_3d_calc(cos, loc))
        bad = any(k != k or k < -1e-4 or k > 1.0001 for k in ws) or abs(sum(ws) - 1.0) > 1e-3
        if bad:
            # the point sits on a vertex or an edge: take the closest vertex
            j = min(range(len(cos)), key=lambda q: (cos[q] - loc).length_squared)
            ws = [1.0 if q == j else 0.0 for q in range(len(cos))]
        acc = {}
        for k, vi in zip(ws, poly.vertices):
            for name, x in self.w[vi].items():
                if name == "under_clothes":
                    continue
                acc[name] = acc.get(name, 0.0) + k * x
        if scale:
            for name in list(acc):
                for pre, fac in scale.items():
                    if name.startswith(pre):
                        acc[name] *= fac
        if keep:
            kept = {n: x for n, x in acc.items() if n.startswith(keep)}
            acc = kept or {"spine_03": 1.0}
        return acc


def skirt_weights(co, strength=0.55):
    """Hips with a share of the thigh on that side, growing towards the hem."""
    k = max(0.0, min(1.0, (0.84 - co.z) / 0.34))
    side = kit.smoothstep(0.03, 0.22, abs(co.x))
    th = strength * k * side
    s = "L" if co.x >= 0 else "R"
    return {"hips": 1.0 - th, f"thigh.{s}": th}


def islands(me):
    """Connected components as lists of vertex indices."""
    parent = list(range(len(me.vertices)))

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a

    for e in me.edges:
        a, b = find(e.vertices[0]), find(e.vertices[1])
        if a != b:
            parent[a] = b
    groups = {}
    for i in range(len(me.vertices)):
        groups.setdefault(find(i), []).append(i)
    return list(groups.values())


def skin_all(obs, rig):
    body_ob = obs["Body"]
    skin_body(body_ob, rig)
    tr = Transfer(body_ob)

    # tunic and apron: body fit by transfer, skirt and panel by rule
    for name, strength in (("Tunic", 0.55), ("Apron", 0.38)):
        ob = obs[name]
        zone = ob.data.attributes["zone"].data
        table = {}
        for v in ob.data.vertices:
            if zone[v.index].value == 1:
                table[v.index] = skirt_weights(v.co, strength)
            else:
                table[v.index] = tr.at(v.co)
        set_weights(ob, table)
        add_armature(ob, rig)
    # stitches: each one rigid with the panel under it
    ob = obs["ApronStitches"]
    table = {}
    for isl in islands(ob.data):
        c = sum((ob.data.vertices[i].co for i in isl), Vector()) / len(isl)
        w = skirt_weights(c, 0.38)
        for i in isl:
            table[i] = w
    set_weights(ob, table)
    add_armature(ob, rig)

    for s in "LR":
        for name in (f"BandageArm.{s}", f"BandageLeg.{s}"):
            ob = obs[name]
            set_weights(ob, {v.index: tr.at(v.co) for v in ob.data.vertices})
            add_armature(ob, rig)
        ob = obs[f"Strap.{s}"]
        arm_off = {"upperarm": 0.0, "forearm": 0.0, "hand": 0.0, "clavicle": 0.25, "thigh": 0.0}
        set_weights(ob, {v.index: tr.at(v.co, scale=arm_off) for v in ob.data.vertices})
        add_armature(ob, rig)
        for name in (f"StrapBuckle.{s}", f"StrapRivets.{s}"):
            ob = obs[name]
            table = {}
            for isl in islands(ob.data):
                c = sum((ob.data.vertices[i].co for i in isl), Vector()) / len(isl)
                w = tr.at(c, keep=("spine", "hips"))
                for i in isl:
                    table[i] = w
            set_weights(ob, table)
            add_armature(ob, rig)
        skin_glove(obs[f"Glove.{s}"], rig, s)
        skin_boot(obs[f"Boot.{s}"], obs[f"Sole.{s}"], rig, s)
        bone_parent(obs[f"GloveStitches.{s}"], rig, f"forearm.{s}")
        bone_parent(obs[f"BootCuff.{s}"], rig, f"shin.{s}")
        for name in ("Eye", "Pupil", "Highlight"):
            bone_parent(obs[f"{name}.{s}"], rig, f"eye.{s}")
        bone_parent(obs[f"LidUpper.{s}"], rig, f"lid.{s}")
        bone_parent(obs[f"LidLower.{s}"], rig, "head")
        bone_parent(obs[f"Brow.{s}"], rig, f"brow.{s}")
        bone_parent(obs[f"HeadphoneCup.{s}"], rig, "head")
    skin_mustache(obs["Mustache"], rig)
    bone_parent(obs["Mouth"], rig, "jaw")
    for name in ("Nose", "Headband"):
        bone_parent(obs[name], rig, "head")
    for name in ("Belt", "Buckle"):
        bone_parent(obs[name], rig, "hips")
    for name in ("Frame", "FrameCaps"):
        bone_parent(obs[name], rig, "spine_03")
    for name in ("Bell", "BellCrown", "BellCrackCutter"):
        bone_parent(obs[name], rig, "bell")
    bone_parent(obs["BellClapper"], rig, "clapper")
    for name in ("MaceHandle", "MaceHead"):
        bone_parent(obs[name], rig, "CTRL_mace")


def skin_glove(ob, rig, s):
    me = ob.data
    fid = me.attributes["finger"].data
    fd = me.attributes["fdist"].data
    names = {1: "thumb", 2: "index", 3: "middle", 4: "ring", 5: "pinky"}
    table = {}
    for v in me.vertices:
        f = fid[v.index].value
        if f == 9:
            table[v.index] = {f"forearm.{s}": 1.0}
        elif f == 0:
            table[v.index] = {f"hand.{s}": 1.0}
        else:
            fn = names[f]
            L1, L2, L3 = parts.HAND[fn + "_len"]
            d = fd[v.index].value
            a = kit.smoothstep(-0.004, 0.026, d)              # hand -> phalanx 1
            b = kit.smoothstep(L1 - 0.017, L1 + 0.017, d)     # 1 -> 2
            c = kit.smoothstep(L1 + L2 - 0.015, L1 + L2 + 0.015, d)
            table[v.index] = {f"hand.{s}": 1 - a, f"{fn}_01.{s}": a * (1 - b),
                              f"{fn}_02.{s}": a * b * (1 - c), f"{fn}_03.{s}": a * b * c}
    set_weights(ob, table)
    add_armature(ob, rig)


def skin_boot(boot, sole, rig, s):
    ring = boot.data.attributes["ring"].data
    sh, ft, toe = f"shin.{s}", f"foot.{s}", f"toe.{s}"
    by_ring = {0: {sh: 1.0}, 1: {sh: 1.0}, 2: {sh: 0.85, ft: 0.15}, 3: {sh: 0.5, ft: 0.5},
               4: {sh: 0.12, ft: 0.88}, 5: {ft: 1.0}, 6: {ft: 0.55, toe: 0.45}, 7: {toe: 1.0}, 8: {toe: 1.0}}
    set_weights(boot, {v.index: by_ring[ring[v.index].value] for v in boot.data.vertices})
    add_armature(boot, rig)
    ball_y = parts.FOOT["ball"].y
    table = {}
    for v in sole.data.vertices:
        k = kit.smoothstep(ball_y + 0.03, ball_y - 0.03, v.co.y)
        table[v.index] = {ft: 1 - k, toe: k}
    set_weights(sole, table)
    add_armature(sole, rig)


def skin_mustache(ob, rig):
    table = {}
    x1 = face.STACHE_HALF[3][0]
    for v in ob.data.vertices:
        ax = abs(v.co.x)
        s = "L" if v.co.x >= 0 else "R"
        o = "R" if s == "L" else "L"
        tip = kit.smoothstep(x1 - 0.045, x1 + 0.045, ax)
        cross = 0.5 * (1.0 - kit.smoothstep(0.0, 0.035, ax))      # blend across the middle
        table[v.index] = {f"mustache_base.{s}": (1 - tip) * (1 - cross), f"mustache_base.{o}": (1 - tip) * cross,
                          f"mustache_tip.{s}": tip}
    set_weights(ob, table)
    add_armature(ob, rig)


def report(rig, info):
    lines = ["RIG REPORT"]
    lines.append("bones total: %d" % len(rig.data.bones))
    for cname in ("Controls", "Deform", "Fingers", "Face", "Props", "Mechanism"):
        names = [b.name for b in rig.data.collections[cname].bones]
        lines.append(f"{cname} ({len(names)}): " + ", ".join(names))
    for b in rig.pose.bones:
        for c in b.constraints:
            lines.append(f"constraint {b.name}: {c.type} '{c.name}' -> {getattr(c, 'subtarget', '')}")
    for b in rig.pose.bones:
        for k in b.keys():
            if not k.startswith("_"):
                lines.append(f"property {b.name}[\"{k}\"] = {b[k]}")
    return "\n".join(lines)


def build(obs):
    widgets = make_widgets()
    rig, info = build_armature()
    setup_pose(rig, info, widgets)
    skin_all(obs, rig)
    obs["Rig"] = rig
    rig["info_poles"] = str({k: tuple(v) for k, v in info["poles"].items()})
    print(report(rig, info))
    return rig
