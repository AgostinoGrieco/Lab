"""Prints what is inside the .blend: objects, modifiers, materials, rig, animation.

blender -b campanaro.blend -P file_report.py -- out.txt
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402

import body  # noqa: E402

out = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "/tmp/file_report.txt"
L = []
scene = bpy.context.scene
r = scene.render
L.append(f"FILE {bpy.data.filepath}")
L.append(f"Blender {bpy.app.version_string}")
L.append(f"RENDER {r.resolution_x}x{r.resolution_y} at {r.resolution_percentage}%, {r.fps} fps, frames {scene.frame_start}-{scene.frame_end}, "
         f"engine {r.engine}, Cycles samples {scene.cycles.samples}, view transform {scene.view_settings.view_transform}")
cam = scene.camera
L.append(f"CAMERA lens {cam.data.lens:.0f} mm, location {tuple(round(v, 2) for v in cam.location)}, DOF f/{cam.data.dof.aperture_fstop} at {cam.data.dof.focus_distance:.2f} m")
for ob in scene.objects:
    if ob.type == "LIGHT":
        L.append(f"LIGHT {ob.name}: {ob.data.type}, {ob.data.energy:.0f} W, size {ob.data.size:.1f} m")
L.append("")
meshes = [o for o in bpy.data.collections["Character"].all_objects if o.type == "MESH"]
L.append(f"OBJECTS in collection Character: {len(meshes)} meshes")
for ob in sorted(meshes, key=lambda o: o.name):
    mods = ", ".join(f"{m.type}" + (f"(levels {m.levels}/{m.render_levels})" if m.type == "SUBSURF" else "") for m in ob.modifiers) or "-"
    mats = ", ".join(s.material.name for s in ob.material_slots if s.material) or "-"
    par = f"bone {ob.parent_bone}" if ob.parent_type == "BONE" else ("armature" if any(m.type == "ARMATURE" for m in ob.modifiers) else "-")
    smooth = "flat" if ob.data.polygons and not ob.data.polygons[0].use_smooth else "smooth"
    L.append(f"  {ob.name:18s} verts {len(ob.data.vertices):5d} | {smooth:6s} | modifiers: {mods} | materials: {mats} | follows: {par}")
L.append("")
L.append("EDGE LOOPS AROUND THE JOINTS (body mesh)")
for k, v in body.loops_report(bpy.data.objects["Body"]).items():
    L.append(f"  {k}: {len(v) if isinstance(v, list) else v} " + (str(v) if isinstance(v, list) else ""))
L.append("")
rig = bpy.data.objects["Rig"]
# the torso of the body is hidden under the tunic: the loops that bend on screen are the tunic's
L.append("EDGE LOOPS OF THE TUNIC AROUND THE SPINE JOINTS (rows of the mesh within 8.5 cm of the joint)")
tun = bpy.data.objects["Tunic"]
zone = tun.data.attributes["zone"].data
row = tun.data.attributes["row"].data
heights = {}
for v in tun.data.vertices:
    if zone[v.index].value != 2:
        heights.setdefault(row[v.index].value, []).append(v.co.z)
rows_z = {r: sorted(z)[len(z) // 2] for r, z in heights.items()}
for jn in ("spine_01", "spine_02", "spine_03"):
    jz = rig.data.bones[jn].head_local.z
    near = sorted(round(z, 3) for z in rows_z.values() if abs(z - jz) <= 0.085)
    L.append(f"  {jn} at z {jz:.3f}: {len(near)} loops at z {near}")
L.append("  wrist: the three loops wr1-wr3 are on the body, inside the glove cuff; the glove itself follows the hand bone")
L.append("")
L.append(f"RIG: {len(rig.data.bones)} bones")
for c in rig.data.collections:
    names = [b.name for b in c.bones]
    L.append(f"  {c.name} ({len(names)}): " + ", ".join(names))
L.append("  colours: " + ", ".join(sorted({f"{'left' if b.name.endswith('.L') else 'right' if b.name.endswith('.R') else 'centre'}={b.color.palette}" for b in rig.pose.bones})))
for b in rig.pose.bones:
    for c in b.constraints:
        extra = f", pole {c.pole_subtarget}, chain {c.chain_count}" if c.type == "IK" else ""
        L.append(f"  constraint {b.name}: {c.type} '{c.name}' -> {getattr(c, 'subtarget', '')}{extra}")
for b in rig.pose.bones:
    for k in b.keys():
        if not k.startswith("_"):
            L.append(f"  slider {b.name}[\"{k}\"]")
L.append(f"  drivers: {len(rig.animation_data.drivers)}")
act = rig.animation_data.action
if act:
    keys = sum(len(fc.keyframe_points) for fc in act.fcurves)
    L.append("")
    L.append(f"ANIMATION '{act.name}': {len(act.fcurves)} curves, {keys} keys, range {act.frame_range[0]:.0f}-{act.frame_range[1]:.0f}")
L.append("")
L.append("MATERIALS: " + ", ".join(sorted(m.name for m in bpy.data.materials if m.users)))
open(out, "w").write("\n".join(L) + "\n")
print("REPORT", out, len(L), "lines")
