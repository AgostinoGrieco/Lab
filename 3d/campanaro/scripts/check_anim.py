"""Frame by frame check of the animation. Writes a CSV and prints a verdict.

blender -b campanaro.blend -P check_anim.py -- report.csv
Checks, on every frame: boots and soles never below the floor, a planted foot never moves,
IK feet and hands reach their controls, the mace head never goes below the floor,
frame 240 equals frame 1.
"""
import math
import sys

import bpy
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
out = argv[0] if argv else "/tmp/check_anim.csv"
scene = bpy.context.scene
rig = bpy.data.objects["Rig"]
pb = rig.pose.bones
dg = bpy.context.evaluated_depsgraph_get()

FLOOR_TOL = 0.0010      # m: allowed below the floor
CONTACT = 0.0040        # m: a foot counts as planted when its sole is this close to the floor
SLIDE_TOL = 0.0010      # m per frame for a planted foot
REACH_TOL = 0.0020      # m between an IK control and its bone
MACE_TOL = 0.0020


def world_coords(name):
    ob = bpy.data.objects[name].evaluated_get(dg)
    me = ob.to_mesh()
    co = np.empty(len(me.vertices) * 3, dtype=np.float64)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    m = np.array(ob.matrix_world)
    w = co @ m[:3, :3].T + m[:3, 3]
    ob.to_mesh_clear()
    return w


rows, fails = [], []
prev = {}
worst = {"floor": 0.0, "slide": 0.0, "reach_foot": 0.0, "reach_hand": 0.0, "mace": 0.0}
planted_frames = {"L": 0, "R": 0}
snap = {}
for f in range(scene.frame_start, scene.frame_end + 1):
    scene.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    row = {"frame": f}
    for s in "LR":
        zmin = min(world_coords(f"Sole.{s}")[:, 2].min(), world_coords(f"Boot.{s}")[:, 2].min())
        foot = rig.matrix_world @ pb[f"foot.{s}"].head
        ball = rig.matrix_world @ pb[f"foot.{s}"].tail
        ctrl = rig.matrix_world @ pb[f"CTRL_foot_ik.{s}"].head
        reach = (foot - ctrl).length
        planted = zmin < CONTACT
        slide = 0.0
        if planted and prev.get(s) and prev[s][2]:
            slide = max((foot - prev[s][0]).length, (ball - prev[s][1]).length)
        prev[s] = (foot.copy(), ball.copy(), planted)
        planted_frames[s] += planted
        row.update({f"zmin_{s}": zmin, f"planted_{s}": int(planted), f"slide_{s}": slide, f"reach_foot_{s}": reach})
        worst["floor"] = min(worst["floor"], zmin)
        worst["slide"] = max(worst["slide"], slide)
        worst["reach_foot"] = max(worst["reach_foot"], reach)
        if zmin < -FLOOR_TOL:
            fails.append(f"f{f}: foot {s} {zmin * 1000:.1f} mm below the floor")
        if slide > SLIDE_TOL:
            fails.append(f"f{f}: planted foot {s} slides {slide * 1000:.1f} mm")
        if reach > REACH_TOL:
            fails.append(f"f{f}: leg {s} does not reach its control by {reach * 1000:.1f} mm")
        hand = rig.matrix_world @ pb[f"hand.{s}"].head
        hc = rig.matrix_world @ pb[f"CTRL_hand_ik.{s}"].head
        hr = (hand - hc).length
        row[f"reach_hand_{s}"] = hr
        worst["reach_hand"] = max(worst["reach_hand"], hr)
        if hr > 0.004:
            fails.append(f"f{f}: arm {s} does not reach its control by {hr * 1000:.1f} mm")
    mz = world_coords("MaceHead")[:, 2].min()
    grip_gap = ((rig.matrix_world @ pb["CTRL_mace"].head) - (rig.matrix_world @ pb["hand.R"].head)).length
    row["mace_zmin"] = mz
    row["mace_to_hand"] = grip_gap
    row["in_hand"] = pb["CTRL_mace"]["in_hand"]
    worst["mace"] = min(worst["mace"], mz)
    if mz < -MACE_TOL:
        fails.append(f"f{f}: mace head {mz * 1000:.1f} mm below the floor")
    rows.append(row)
    if f in (scene.frame_start, scene.frame_end):
        snap[f] = {b.name: b.matrix.copy() for b in pb}

gaps = [r["mace_to_hand"] for r in rows]
gap_var = max(gaps) - min(gaps)
if gap_var > 0.004:
    fails.append(f"hand leaves the mace grip by {gap_var * 1000:.1f} mm")
loop = 0.0
a, b = snap[scene.frame_start], snap[scene.frame_end]
for name in a:
    if name in ("bell", "clapper"):
        continue
    loop = max(loop, (a[name].translation - b[name].translation).length)
if loop > 0.002:
    fails.append(f"loop: frame {scene.frame_end} differs from frame {scene.frame_start} by {loop * 1000:.1f} mm")

cols = list(rows[0].keys())
with open(out, "w") as fh:
    fh.write(",".join(cols) + "\n")
    for r in rows:
        fh.write(",".join(f"{r[c]:.5f}" if isinstance(r[c], float) else str(r[c]) for c in cols) + "\n")

print(f"CHECK frames {scene.frame_start}-{scene.frame_end} ({len(rows)} frames)")
print(f"CHECK lowest boot/sole point: {worst['floor'] * 1000:+.2f} mm (limit {-FLOOR_TOL * 1000:.1f})")
print(f"CHECK planted frames: left {planted_frames['L']}, right {planted_frames['R']}")
print(f"CHECK worst slide of a planted foot: {worst['slide'] * 1000:.2f} mm per frame (limit {SLIDE_TOL * 1000:.1f})")
print(f"CHECK worst IK miss: feet {worst['reach_foot'] * 1000:.2f} mm, hands {worst['reach_hand'] * 1000:.2f} mm")
print(f"CHECK lowest mace head point: {worst['mace'] * 1000:+.2f} mm (limit {-MACE_TOL * 1000:.1f})")
print(f"CHECK hand to mace grip distance varies by {gap_var * 1000:.2f} mm")
print(f"CHECK loop difference frame 1 vs {scene.frame_end}: {loop * 1000:.2f} mm")
for msg in fails[:40]:
    print("FAIL", msg)
print("CHECK RESULT:", "PASS" if not fails else f"FAIL ({len(fails)} problems)")
