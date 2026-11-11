"""Named poses: the idle (reference) pose and the extreme test poses."""
from mathutils import Vector

import props

MACE_LEN = 0.500          # grip centre -> head centre
GRIP_F, GRIP_N = 0.120, 0.108


def mace_hand(P, head_pos, lean=(0.10, 0.05, 0.44), outward=(-1, 0, 0), key_curl=0.82):
    """Right hand holding the mace with its head at head_pos.

    lean = vector from the head centre up to the grip. Returns the wrist position.
    """
    head = Vector(head_pos)
    up = Vector(lean).normalized() * MACE_LEN
    grip = head + up
    m = (-up).normalized()                      # pinky side, towards the head
    n = Vector(outward) - m * Vector(outward).dot(m)
    n.normalize()                               # back of the hand
    f = n.cross(m)                              # wrist -> knuckles (right hand)
    wrist = grip - f * GRIP_F + n * GRIP_N
    P.at("CTRL_hand_ik.R", wrist)
    P.orient("CTRL_hand_ik.R", f, n)
    P.prop("CTRL_hand_ik.R", "curl", key_curl)
    return wrist


def idle(P, breath=0.0, glance=1.0):
    """The reference pose: wide stance, mace resting on the floor, look to his left."""
    P.move("CTRL_torso", (0.0, 0.0, -0.062 + 0.006 * breath))
    P.rot("CTRL_torso", ("X", 3.0))
    P.rot("spine_02", ("X", -1.5 - 1.2 * breath))
    P.rot("spine_03", ("X", -2.0 - 1.6 * breath))
    P.scale("spine_03", 1.0 + 0.012 * breath)
    for s, sg in (("L", 1), ("R", -1)):
        P.move(f"CTRL_foot_ik.{s}", (sg * 0.075, 0.0, 0.0))
        P.rot(f"CTRL_foot_ik.{s}", ("Z", sg * 20.0))
        P.rot(f"clavicle.{s}", ("Y", sg * (-3.0 - 2.5 * breath)))
    mace_hand(P, (-0.90, -0.22, 0.245), lean=(0.10, 0.05, 0.48))
    P.move("CTRL_elbow_pole.R", (-0.55, -0.1, 0.0))
    # left arm hangs, slightly forward, fingers half closed
    P.at("CTRL_hand_ik.L", (0.840, -0.20, 0.790 + 0.006 * breath))
    P.orient("CTRL_hand_ik.L", (-0.10, -0.22, -0.97), (0.55, -0.82, 0.12))
    P.prop("CTRL_hand_ik.L", "curl", 0.55)
    P.move("CTRL_elbow_pole.L", (0.65, -0.1, 0.0))
    # head: turned and glancing to his left, grumpy brows
    P.rot("neck", ("Z", 5.0 * glance))
    P.rot("head", ("Z", 10.0 * glance), ("X", 2.0))
    P.move("CTRL_eyes_target", (0.62 * glance, 0.0, -0.02))
    P.rot("brow.L", ("Y", 6.0))
    P.move("brow.L", (0.0, 0.0, 0.006))
    P.rot("brow.R", ("Y", 4.0))
    P.move("brow.R", (0.0, 0.0, -0.004))
    P.rot("lid.L", ("X", 0.0))
    P.rot("lid.R", ("X", 0.0))
    P.rot("jaw", ("X", 0.0))


def extreme(P, name):
    """Test poses that push the joints. Each starts from the rest pose."""
    P.reset()
    if name == "braccia_in_alto":
        for s, sg in (("L", 1), ("R", -1)):
            P.at(f"CTRL_hand_ik.{s}", (sg * 0.50, -0.05, 1.93))
            P.orient(f"CTRL_hand_ik.{s}", (sg * 0.1, 0, 1), (0, 1, 0))
            P.move(f"CTRL_elbow_pole.{s}", (sg * 0.6, 0.0, 0.6))
            P.rot(f"clavicle.{s}", ("Y", sg * -25.0))
            P.prop(f"CTRL_hand_ik.{s}", "curl", 1.0)
        P.rot("spine_03", ("X", -8.0))
        P.rot("head", ("X", -15.0))
    elif name == "accovacciato":
        P.move("CTRL_torso", (0.0, 0.04, -0.20))
        P.rot("CTRL_torso", ("X", 22.0))
        P.rot("spine_02", ("X", 10.0))
        for s, sg in (("L", 1), ("R", -1)):
            P.move(f"CTRL_foot_ik.{s}", (sg * 0.10, 0.0, 0.0))
            P.rot(f"CTRL_foot_ik.{s}", ("Z", sg * 25.0))
            P.at(f"CTRL_hand_ik.{s}", (sg * 0.42, -0.62, 0.95))
            P.orient(f"CTRL_hand_ik.{s}", (0, -1, 0.1), (0, 0, 1))
            P.move(f"CTRL_elbow_pole.{s}", (sg * 0.6, 0.0, 0.0))
            P.prop(f"CTRL_hand_ik.{s}", "curl", 0.3)
        P.rot("head", ("X", -20.0))
    elif name == "torsione":
        for b in ("spine_01", "spine_02", "spine_03"):
            P.rot(b, ("Z", 18.0), ("Y", 6.0))
        P.rot("neck", ("Z", -15.0))
        P.rot("head", ("Z", -30.0), ("Y", -8.0))
        P.rot("jaw", ("X", 24.0))
        P.at("CTRL_hand_ik.L", (0.55, 0.45, 1.25))
        P.at("CTRL_hand_ik.R", (-0.25, -0.70, 1.20))
        P.orient("CTRL_hand_ik.R", (0.3, -1, 0), (0, 0, 1))
        P.prop("CTRL_hand_ik.L", "curl", 1.0)
        P.rot("mustache_tip.L", ("Y", 25.0))
        P.rot("mustache_tip.R", ("Y", -25.0))
        P.rot("lid.L", ("X", -38.0))
        P.rot("lid.R", ("X", -38.0))
    elif name == "gamba_alzata":
        P.move("CTRL_torso", (-0.13, 0.0, -0.02))
        P.rot("CTRL_torso", ("Y", -6.0))
        P.at("CTRL_foot_ik.L", (0.30, -0.42, 0.50))
        P.rot("CTRL_foot_ik.L", ("X", -35.0))
        P.at("CTRL_hand_ik.L", (0.50, -0.25, 1.05))
        P.at("CTRL_hand_ik.R", (-0.95, 0.0, 1.40))
        P.orient("CTRL_hand_ik.R", (-1, 0, 0.2), (0, 0, 1))
        P.prop("CTRL_hand_ik.R", "curl", 1.0)
    elif name == "piegato_avanti":
        P.move("CTRL_torso", (0.0, 0.10, -0.06))
        P.rot("CTRL_torso", ("X", 30.0))
        P.rot("spine_01", ("X", 14.0))
        P.rot("spine_02", ("X", 14.0))
        P.rot("spine_03", ("X", 10.0))
        P.rot("head", ("X", -25.0))
        for s, sg in (("L", 1), ("R", -1)):
            P.at(f"CTRL_hand_ik.{s}", (sg * 0.36, -0.72, 0.42))
            P.orient(f"CTRL_hand_ik.{s}", (0, -0.3, -1), (0, -1, 0.3))
            P.move(f"CTRL_elbow_pole.{s}", (sg * 0.7, -0.3, 0.0))
    elif name == "braccia_incrociate":
        P.at("CTRL_hand_ik.L", (-0.10, -0.42, 1.12))
        P.orient("CTRL_hand_ik.L", (-1, -0.2, 0.2), (0, -1, 0))
        P.at("CTRL_hand_ik.R", (0.12, -0.46, 1.00))
        P.orient("CTRL_hand_ik.R", (1, -0.2, 0.2), (0, -1, 0))
        for s, sg in (("L", 1), ("R", -1)):
            P.move(f"CTRL_elbow_pole.{s}", (sg * 0.5, -0.6, -0.5))
            P.prop(f"CTRL_hand_ik.{s}", "curl", 0.9)
        P.rot("head", ("Z", 25.0))
        P.rot("jaw", ("X", 10.0))
    P.prop("CTRL_mace", "in_hand", 1.0)


EXTREMES = ["braccia_in_alto", "accovacciato", "torsione", "gamba_alzata", "piegato_avanti", "braccia_incrociate"]
