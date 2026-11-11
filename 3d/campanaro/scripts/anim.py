"""Animation, 240 frames at 30 fps: idle -> mace strike -> proud pose -> idle.

Every key pose is the idle pose plus overrides, so each key writes every control.
build(obs, blocking=True) keeps only the main poses with stepped keys.
"""
import math

import bpy
from mathutils import Matrix, Quaternion, Vector

import pose_lib
import poses

FPS = 30
LAST = 240
IMPACT = 118

# --------------------------------------------------------------------------- poses
H0 = (-0.90, -0.22, 0.0)            # where the mace head rests in the idle (z is solved)
L0 = (0.10, 0.05, 0.48)             # head centre -> grip, idle
OUT0 = (-1.0, 0.0, 0.0)             # back of the right hand


def mace(head=H0, lean=L0, out=OUT0, plant=False, lift=0.0):
    return {"head": head, "lean": lean, "out": out, "plant": plant, "lift": lift}


def hand(at, y, z):
    return {"at": at, "y": y, "z": z}


IDLE = {
    "torso": (0.0, 0.0, -0.062), "lean": 3.0, "side": 0.0, "twist": 0.0,
    "hips": (0, 0, 0), "s1": (0, 0, 0), "s2": (-1.5, 0, 0), "s3": (-2.0, 0, 0), "breath": 0.0,
    "neck": (0, 0, 6), "head": (2, 0, 13),
    "eyes": (0.62, -0.02), "lids": (0, 0), "browL": (6, 0.006), "browR": (4, -0.004), "jaw": 0.0,
    "stache": (0, 0),
    "shrug": (3, 3), "sh_fwd": (0, 0),
    "footL": (0.075, 0.0, 0.0, 20, 0), "footR": (-0.075, 0.0, 0.0, -20, 0),
    "mace": mace(plant=True), "curlR": 0.82, "poleR": (-0.55, -0.10, 0.0),
    "handL": hand((0.840, -0.20, 0.790), (-0.10, -0.22, -0.97), (0.55, -0.82, 0.12)), "curlL": 0.30,
    "poleL": (0.65, -0.10, 0.0),
}

RH = ["CTRL_hand_ik.R", "CTRL_elbow_pole.R", "CTRL_mace"]
LH = ["CTRL_hand_ik.L", "CTRL_elbow_pole.L"]
FL = ["CTRL_foot_ik.L"]
STACHE = ["mustache_tip.L", "mustache_tip.R"]
EYES = ["CTRL_eyes_target", "lid.L", "lid.R"]


def mix(base, over):
    q = dict(base)
    q.update(over)
    return q


def timeline():
    """Returns [(frame, pose, only, breakdown)] in time order."""
    T = []

    def K(frame, base, only=None, bd=False, **over):
        q = mix(base, over)
        T.append((frame, q, only, bd))
        return q

    angry = {"browL": (-12, -0.008), "browR": (12, -0.008)}
    # ---- 1) idle: breathing, glance to his left (reference), dart right, back ----------
    K(1, IDLE)
    K(20, IDLE, breath=1.0)
    K(34, IDLE, breath=0.2)
    K(36, IDLE, only=EYES, bd=True, eyes=(0.05, -0.03), lids=(70, 70))
    right = K(38, IDLE, breath=0.0, eyes=(-0.55, -0.02), head=(2, 0, -5), neck=(0, 0, -2),
              browL=(2, 0.0), browR=(-4, 0.008))
    K(47, right, bd=True, breath=0.5, head=(2, 0, -7))
    K(54, right, breath=0.95, head=(2, 0, -7))
    K(56, IDLE, only=EYES, bd=True, eyes=(0.05, -0.03), lids=(70, 70))
    K(58, IDLE, breath=0.85)
    K(75, IDLE)
    # ---- 2) strike ---------------------------------------------------------------------
    K(81, IDLE, only=EYES, bd=True, eyes=(-0.12, -0.22), lids=(35, 35))
    antic = K(88, IDLE, torso=(0.02, -0.03, -0.125), lean=11.0, twist=-4.0, s2=(4, 0, 0), s3=(6, 0, 0),
              neck=(0, 0, -2), head=(6, 0, -8), eyes=(-0.12, -0.22), lids=(12, 12), jaw=2.0,
              shrug=(2, -2), sh_fwd=(0, 6), curlR=1.0, curlL=1.0, **angry,
              handL=hand((0.800, -0.08, 0.770), (-0.05, -0.25, -0.97), (0.60, -0.78, 0.15)))
    K(92, antic, torso=(0.02, -0.03, -0.130), lean=12.0)
    # lift: the hand pulls up, the heavy head lags outwards
    up = mix(antic, {"poleR": (1.0, 0.0, 2.0)})       # elbow back and out, clear of the mace
    K(93, up, only=RH, mace=mace(lift=0.015))
    K(97, up, only=RH, bd=True, mace=mace((-0.93, -0.24, 0.50), (0.14, 0.03, 0.48)))
    K(100, antic, only=FL)
    K(102, up, bd=True, torso=(-0.03, 0.0, -0.075), lean=1.0, twist=-4.0, s2=(-2, 0, -2), s3=(-4, 0, -2),
      head=(0, 0, 2), jaw=7.0, shrug=(2, 6), sh_fwd=(0, -4),
      mace=mace((-1.04, -0.14, 0.98), (0.27, 0.02, 0.42)),
      footL=(0.070, -0.02, 0.05, 18, -4),
      handL=hand((0.860, -0.18, 0.900), (0.25, -0.35, -0.90), (0.55, -0.70, 0.45)))
    top = K(108, up, torso=(-0.055, 0.03, -0.045), lean=-6.0, side=-2.0, twist=-6.0,
            s1=(-3, 0, -2), s2=(-4, 0, -3), s3=(-6, 0, -3), neck=(0, 0, 2), head=(4, 0, 6),
            eyes=(-0.05, -0.30), lids=(0, 0), jaw=9.0, shrug=(3, 9), sh_fwd=(4, 0), **angry,
            mace=mace((-1.13, 0.00, 1.44), (0.42, -0.02, 0.24)),
            footL=(0.060, -0.06, 0.15, 12, 8),
            handL=hand((0.900, -0.34, 1.060), (0.45, -0.60, -0.66), (0.35, -0.50, 0.79)),
            poleL=(0.80, -0.20, 0.20))
    K(111, top, torso=(-0.060, 0.04, -0.040), lean=-8.0, twist=-8.0,
      mace=mace((-1.18, 0.03, 1.60), (0.47, -0.03, 0.10)),
      footL=(0.060, -0.07, 0.17, 12, 8))
    # down: the hand leads, the head whips after it
    K(113, top, only=RH, bd=True, mace=mace((-1.10, -0.22, 1.46), (0.45, 0.03, 0.20)))
    K(115, top, bd=True, torso=(-0.04, -0.10, -0.095), lean=9.0, side=-2.0, twist=-3.0,
      s1=(1, 0, 0), s2=(2, 0, 0), s3=(2, 0, 0), head=(-4, 0, 2), shrug=(4, 6), sh_fwd=(0, 4), jaw=12.0,
      mace=mace((-1.00, -0.66, 1.06), (0.30, 0.14, 0.37)),
      footL=(0.088, -0.19, 0.045, 24, 0),
      handL=hand((0.860, -0.10, 0.950), (0.20, 0.10, -0.97), (0.70, -0.70, 0.10)))
    hit_foot = (0.090, -0.20, 0.0, 25, 0)
    K(116, top, only=FL, footL=hit_foot)
    K(117, top, only=RH, bd=True, mace=mace((-0.82, -1.00, 0.56), (0.10, 0.20, 0.45)), poleR=(0.0, -2.0, 1.5))
    HIT = (-0.72, -1.00, 0.0)
    impact = K(IMPACT, IDLE, torso=(-0.03, -0.20, -0.170), lean=24.0, side=-3.0, twist=8.0,
               s1=(5, 0, 2), s2=(7, 0, 3), s3=(8, 0, 3), neck=(-8, 0, -3), head=(-24, 0, -8),
               eyes=(-0.15, -0.25), lids=(-8, -8), jaw=14.0, shrug=(4, -2), sh_fwd=(-4, 12), **angry,
               mace=mace(HIT, (0.06, 0.24, 0.435), plant=True), curlR=1.0, curlL=1.0,
               poleR=(0.0, -2.0, 1.5), footL=hit_foot,
               handL=hand((0.800, 0.12, 0.840), (0.15, 0.50, -0.85), (0.80, -0.55, -0.20)),
               poleL=(0.80, 0.10, 0.20))
    K(119, impact, only=RH, bd=True, mace=mace(HIT, (0.06, 0.24, 0.435), lift=0.030))
    K(120, impact, only=RH, bd=True, mace=mace(HIT, (0.06, 0.25, 0.430), lift=0.008))
    squash = K(121, impact, torso=(-0.03, -0.21, -0.215), lean=27.0, s1=(6, 0, 2), s2=(9, 0, 3), s3=(10, 0, 3),
               head=(-16, 0, -8), lids=(32, 32), jaw=4.0, stache=(-12, -12),
               browL=(-14, -0.012), browR=(14, -0.012), shrug=(8, 4),
               mace=mace(HIT, (0.06, 0.24, 0.435), plant=True))
    K(127, impact, torso=(-0.03, -0.19, -0.135), lean=20.0, s1=(3, 0, 2), s2=(4, 0, 2), s3=(4, 0, 2),
      head=(-26, 0, -6), lids=(0, 0), jaw=8.0, stache=(9, 9), shrug=(2, -3))
    settle = K(136, impact, torso=(-0.03, -0.195, -0.155), lean=22.0, s1=(4, 0, 2), s2=(5, 0, 2), s3=(6, 0, 2),
               head=(-23, 0, -7), lids=(6, 6), jaw=3.0, shrug=(3, -1))
    K(142, settle, torso=(-0.03, -0.195, -0.150), breath=0.5)
    # ---- recover: pull the mace back, step back ------------------------------------------
    K(143, settle, only=RH, mace=mace(HIT, (0.06, 0.24, 0.435), lift=0.015))
    K(144, settle, only=FL)
    K(147, settle, only=FL, bd=True, footL=(0.090, -0.19, 0.045, 24, -3))
    K(149, settle, bd=True, torso=(-0.01, -0.11, -0.105), lean=11.0, twist=3.0, s1=(2, 0, 1), s2=(2, 0, 1),
      s3=(2, 0, 1), head=(-6, 0, -4), eyes=(-0.10, -0.12), jaw=0.0, browL=(-4, 0.0), browR=(6, 0.0),
      mace=mace((-0.80, -0.72, 0.50), (0.02, 0.16, 0.47)), poleR=(-0.55, -0.10, 0.0),
      footL=(0.085, -0.09, 0.060, 22, 0),
      handL=hand((0.830, -0.05, 0.800), (0.0, 0.05, -1.0), (0.65, -0.75, 0.0)))
    K(153, IDLE, only=FL, bd=True, footL=(0.075, -0.005, 0.030, 20, 0))
    K(154, IDLE, only=FL)
    K(155, IDLE, only=RH, bd=True, curlR=1.0, mace=mace((-0.90, -0.34, 0.42), (0.12, 0.02, 0.48)))
    K(160, IDLE, only=RH, bd=True, curlR=0.9, mace=mace(lift=0.030))
    K(161, IDLE, torso=(0.0, -0.01, -0.075), lean=4.0, head=(0, 0, 2), neck=(0, 0, 1), eyes=(0.15, 0.0),
      browL=(4, 0.004), browR=(-2, 0.004), curlL=0.8)
    # ---- 3) proud pose, mustache twitch ---------------------------------------------------
    proud = K(170, IDLE, torso=(-0.010, 0.012, -0.056), lean=-3.0, s2=(-2, 0, 0), s3=(-5, 0, 0), breath=2.2,
              neck=(0, 0, 6), head=(-1, 0, 14), eyes=(0.40, 0.0), lids=(20, 20),
              browL=(10, 0.026), browR=(-10, 0.026), shrug=(1, 0), sh_fwd=(-6, 0), side=-1.5,
              handL=hand((0.725, -0.060, 0.990), (-0.80, 0.18, -0.57), (0.35, -0.86, 0.30)), curlL=1.0,
              poleL=(0.95, -0.55, 0.0))
    K(174, proud, bd=True, torso=(-0.010, 0.012, -0.060), breath=2.0, head=(1, 0, 13))
    K(182, proud, breath=2.3, head=(-2, 0, 15))
    tw = [(184, (15, -5)), (187, (-5, 13)), (190, (13, -3)), (193, (-3, 11)), (196, (6, 6)), (199, (0, 0))]
    for i, (f, st) in enumerate(tw):
        K(f, proud, only=STACHE, bd=(i != 0), stache=st)
    K(188, proud, bd=True, only=["brow.L", "brow.R"], browL=(14, 0.034), browR=(-6, 0.020))
    K(198, proud, bd=True, only=["brow.L", "brow.R"])
    K(193, proud, only=EYES, bd=True, lids=(70, 70))
    K(196, proud, only=EYES, bd=True, lids=(20, 20))
    K(202, proud, breath=2.0, head=(-1, 0, 14), lids=(20, 20))
    # ---- back to the idle (frame 240 = frame 1) ----------------------------------------------
    K(214, IDLE, bd=True, torso=(0.0, 0.0, -0.070), lean=4.0, breath=0.0, head=(4, 0, 9), lids=(18, 18),
      handL=hand((0.800, -0.15, 0.840), (-0.25, -0.15, -0.95), (0.50, -0.82, 0.25)), curlL=0.75,
      poleL=(0.80, -0.30, 0.0))
    K(226, IDLE, breath=1.0)
    K(LAST, IDLE)
    return sorted(T, key=lambda k: k[0])


# --------------------------------------------------------------------------- applying
def xyz(v):
    return (("X", v[0]), ("Y", v[1]), ("Z", v[2]))


class Stage:
    def __init__(self, rig, obs):
        self.rig = rig
        self.P = poses.Poser(rig)
        P = self.P
        P.reset()
        bpy.context.view_layer.update()
        head = obs["MaceHead"]
        self.head_rest = [head.matrix_world @ v.co for v in head.data.vertices]
        self.c_rest = P.rest("CTRL_hand_ik.R").copy()
        self.m_rest = P.rest("CTRL_mace").copy()
        self.plant_z = {}

    def grip(self, m):
        head = Vector(m["head"])
        up = Vector(m["lean"]).normalized() * pose_lib.MACE_LEN
        gp = head + up
        ax = (-up).normalized()
        n = Vector(m["out"]) - ax * Vector(m["out"]).dot(ax)
        n.normalize()
        f = n.cross(ax)
        wrist = gp - f * pose_lib.GRIP_F + n * pose_lib.GRIP_N
        x = f.cross(n)
        C = Matrix((x, f, n)).transposed().to_4x4()
        C.translation = wrist
        return wrist, f, n, C

    def solve_mace(self, m):
        """Head height so that the lowest facet touches the floor (+ lift)."""
        key = (tuple(m["head"][:2]), tuple(m["lean"]), tuple(m["out"]))
        on_floor = m["plant"] or m["lift"] > 0.0 or m["head"][2] == 0.0
        m = dict(m)
        if on_floor:
            if key not in self.plant_z:
                probe = dict(m)
                probe["head"] = (m["head"][0], m["head"][1], 1.0)
                _, _, _, C = self.grip(probe)
                T = C @ self.c_rest.inverted()
                self.plant_z[key] = 1.0 - min((T @ v).z for v in self.head_rest) + 0.0004
            m["head"] = (m["head"][0], m["head"][1], self.plant_z[key] + m["lift"])
        return m

    def apply(self, q):
        P = self.P
        b = q["breath"]
        t = q["torso"]
        P.move("CTRL_torso", (t[0], t[1], t[2] + 0.006 * b))
        P.rot("CTRL_torso", ("X", q["lean"]), ("Y", q["side"]), ("Z", q["twist"]))
        P.rot("hips", *xyz(q["hips"]))
        P.rot("spine_01", *xyz(q["s1"]))
        s2, s3 = q["s2"], q["s3"]
        P.rot("spine_02", *xyz((s2[0] - 1.2 * b, s2[1], s2[2])))
        P.rot("spine_03", *xyz((s3[0] - 1.6 * b, s3[1], s3[2])))
        P.scale("spine_03", 1.0 + 0.012 * b)
        P.rot("neck", *xyz(q["neck"]))
        P.rot("head", *xyz(q["head"]))
        P.move("CTRL_eyes_target", (q["eyes"][0], 0.0, q["eyes"][1]))
        P.rot("jaw", ("X", q["jaw"]))
        for i, (s, sg) in enumerate((("L", 1), ("R", -1))):
            P.rot(f"lid.{s}", ("X", q["lids"][i]))
            br = q["browL" if s == "L" else "browR"]
            P.rot(f"brow.{s}", ("Y", br[0]))
            P.move(f"brow.{s}", (0.0, 0.0, br[1]))
            P.rot(f"mustache_tip.{s}", ("Y", -sg * q["stache"][i]))
            P.rot(f"clavicle.{s}", ("Y", -sg * (q["shrug"][i] + 2.5 * b)), ("Z", -sg * q["sh_fwd"][i]))
            ft = q["footL" if s == "L" else "footR"]
            P.move(f"CTRL_foot_ik.{s}", ft[:3])
            P.rot(f"CTRL_foot_ik.{s}", ("X", ft[4]), ("Z", ft[3]))
        # left hand
        h = q["handL"]
        P.at("CTRL_hand_ik.L", (h["at"][0], h["at"][1], h["at"][2] + 0.006 * b))
        P.orient("CTRL_hand_ik.L", h["y"], h["z"])
        P.prop("CTRL_hand_ik.L", "curl", q["curlL"])
        P.move("CTRL_elbow_pole.L", q["poleL"])
        # right hand and mace
        m = self.solve_mace(q["mace"])
        wrist, f, n, C = self.grip(m)
        P.at("CTRL_hand_ik.R", wrist)
        P.orient("CTRL_hand_ik.R", f, n)
        P.prop("CTRL_hand_ik.R", "curl", q["curlR"])
        P.move("CTRL_elbow_pole.R", q["poleR"])
        if m["plant"]:
            # free mace, placed exactly where the grip is: it cannot move while it rests
            T = C @ self.c_rest.inverted()
            P.basis("CTRL_mace", self.m_rest.inverted() @ T @ self.m_rest)
            P.prop("CTRL_mace", "in_hand", 0.0)
        else:
            P.basis("CTRL_mace", Matrix.Identity(4))
            P.prop("CTRL_mace", "in_hand", 1.0)


# --------------------------------------------------------------------------- curves
OFFSETS = {      # overlap: frames of delay, applied to the keys of the action part
    "spine_02": 1, "spine_03": 1, "clavicle.L": 1, "clavicle.R": 1, "neck": 2, "head": 2, "jaw": 2,
    "brow.L": 3, "brow.R": 3, "CTRL_elbow_pole.L": 1,
}
HAND_L_DELAY = {"location": 2, "rotation_quaternion": 3}
SHIFT_RANGE = (86, 204)


def bone_of(fc):
    p = fc.data_path
    if not p.startswith('pose.bones["'):
        return None, None
    name = p.split('"')[1]
    return name, p.split("].", 1)[1] if "]." in p else p[p.rindex("["):]


def finish_curves(action, blocking):
    for fc in action.fcurves:
        name, channel = bone_of(fc)
        if not blocking:
            delay = OFFSETS.get(name, 0)
            if name == "CTRL_hand_ik.L":
                delay = HAND_L_DELAY.get(channel, 0)
            if delay:
                for kp in fc.keyframe_points:
                    if SHIFT_RANGE[0] <= kp.co.x <= SHIFT_RANGE[1]:
                        kp.co.x += delay
        for kp in fc.keyframe_points:
            kp.interpolation = "CONSTANT" if blocking else "BEZIER"
            kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"
        fc.update()


# --------------------------------------------------------------------------- secondary motion
def jiggle(rig, name, hz, zeta, length, max_deg, hard=False, restitution=0.45, inward=None, gain=1.0, only=None):
    """Bakes a damped spring on a bone: its tip lags behind the motion of its parent.

    only = set of frames where the spring is alive (elsewhere the bone keeps its own keys).
    """
    scene = bpy.context.scene
    pb = rig.pose.bones[name]
    frames = list(range(1, LAST + 1))
    mats = []
    for f in frames:
        scene.frame_set(f)
        mats.append(pb.matrix.copy())
    n = len(frames)
    tip = [m @ Vector((0, length, 0)) for m in mats]
    acc = [(tip[(i + 1) % n] - tip[i] * 2 + tip[i - 1]) * FPS * FPS for i in range(n)]
    w = 2 * math.pi * hz
    e_max = length * math.tan(math.radians(max_deg))
    e, v = Vector(), Vector()
    if inward is not None:
        # the limit direction travels with the parent (the rack leans with the torso)
        rest = rig.data.bones[name].matrix_local.to_3x3().inverted() @ inward[0]
        inward_dirs = [(m.to_3x3() @ rest).normalized() for m in mats]
    sub = 8
    dt = 1.0 / FPS / sub
    out, hits = [None] * n, []
    for rnd in range(3):
        for i in range(n):
            if only is not None and frames[i] not in only:
                e, v = Vector(), Vector()
                out[i] = e.copy()
                continue
            for k in range(sub):
                a = -e * w * w - v * (2 * zeta * w) - acc[i] * gain
                v += a * dt
                e += v * dt
                if inward is not None:
                    w_in = inward_dirs[i]
                    d = e.dot(w_in)
                    if d > inward[1]:
                        e -= w_in * (d - inward[1])
                        vd = v.dot(w_in)
                        if vd > 0:
                            v -= w_in * vd
                if hard and e.length > e_max:
                    r = e.normalized()
                    e = r * e_max
                    vr = v.dot(r)
                    if vr > 0:
                        v -= r * (1 + restitution) * vr
                        if rnd == 2 and vr > 0.25 and (not hits or hits[-1] != frames[i]):
                            hits.append(frames[i])
            out[i] = e.copy()
    last = None
    peak = 0.0
    for i, f in enumerate(frames):
        if only is not None and f not in only:
            last = None
            continue
        e = out[i]
        if not hard and e.length > 1e-9:
            e = e * (e_max * math.tanh(e.length / e_max) / e.length)
        p = mats[i].translation
        r = (tip[i] - p).normalized()
        d = (tip[i] + e - p).normalized()
        peak = max(peak, math.degrees(r.angle(d)))
        Q = r.rotation_difference(d)
        M = mats[i].to_quaternion()
        ql = M.inverted() @ Q @ M
        if last is not None and last.dot(ql) < 0:
            ql = -ql
        last = ql.copy()
        pb.rotation_quaternion = ql
        pb.keyframe_insert("rotation_quaternion", frame=f)
    print(f"JIGGLE {name}: peak {peak:.1f} deg, hits at {hits}")
    return hits


def ring(rig, hits):
    """A short shiver of the bell wall each time the clapper strikes it."""
    pb = rig.pose.bones["bell"]
    for f in range(1, LAST + 1):
        s = 0.0
        for h in hits:
            if f >= h:
                s += 0.010 * math.exp(-(f - h) / 7.0) * math.cos((f - h) * math.pi * 0.9)
        pb.scale = (1.0 + s, 1.0 - s * 0.4, 1.0 + s)
        pb.keyframe_insert("scale", frame=f)


# --------------------------------------------------------------------------- build
def build(obs, blocking=False):
    scene = bpy.context.scene
    rig = bpy.data.objects["Rig"]
    scene.frame_start, scene.frame_end = 1, LAST
    scene.render.fps = FPS
    scene.render.use_simplify = True
    scene.render.simplify_subdivision = 0
    if rig.animation_data and rig.animation_data.action:
        bpy.data.actions.remove(rig.animation_data.action)
    st = Stage(rig, obs)
    T = timeline()
    prev = None
    for frame, q, only, bd in T:
        if only and set(only) == set(RH):
            plant = q["mace"]["plant"]
            if prev is not None and prev[1] != plant:
                assert frame - prev[0] == 1, f"mace switch needs adjacent keys: {prev[0]} -> {frame}"
        if only is None or "CTRL_mace" in only:
            prev = (frame, q["mace"]["plant"])
    for frame, q, only, bd in T:
        if blocking and bd:
            continue
        st.apply(q)
        st.P.key(frame, names=only)
    action = rig.animation_data.action
    action.name = "Campanaro_blocking" if blocking else "Campanaro_8s"
    finish_curves(action, blocking)
    if not blocking:
        hits = jiggle(rig, "bell", hz=1.25, zeta=0.12, length=0.70, max_deg=8.0,
                      inward=(Vector((0, -1, 0)), 0.020))
        hits = jiggle(rig, "clapper", hz=2.1, zeta=0.07, length=0.86, max_deg=19.0, hard=True)
        ring(rig, [h for h in hits if h >= IMPACT - 2][:6])
        scene["impact_frame"] = IMPACT
        scene["bell_hits"] = [h for h in hits if h >= IMPACT - 2][:6]      # read by make_audio.py
        # overlap: while it is carried, the heavy mace head trails behind the hand
        mace_pb = rig.pose.bones["CTRL_mace"]
        air = []
        for f in range(1, LAST + 1):
            scene.frame_set(f)
            air.append(mace_pb["in_hand"] > 0.5)
        carried = set()
        for f in range(1, LAST + 1):
            lo = hi = f
            while lo > 1 and air[lo - 2]:
                lo -= 1
            while hi < LAST and air[hi]:
                hi += 1
            if air[f - 1] and hi - lo >= 5 and lo < f < hi:      # not the first/last frame of a run
                carried.add(f)
        jiggle(rig, "CTRL_mace", hz=3.0, zeta=0.50, length=0.50, max_deg=13.0, gain=0.85, only=carried)
        for fc in action.fcurves:
            fc.update()
    scene.render.use_simplify = False
    scene.frame_set(1)
    keys = sum(len(fc.keyframe_points) for fc in action.fcurves)
    print(f"ANIM {action.name}: {len(action.fcurves)} curves, {keys} keys, frames 1-{LAST} at {FPS} fps")
