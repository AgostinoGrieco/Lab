"""Imports a GLB into an empty scene and prints what a game engine would get.

blender -b -P check_glb.py -- file.glb
"""
import sys

import bpy

path = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.render.fps = 30
bpy.ops.import_scene.gltf(filepath=path)
meshes = [o for o in bpy.data.objects if o.type == "MESH"]
arms = [o for o in bpy.data.objects if o.type == "ARMATURE"]
tris = 0
no_uv = []
for o in meshes:
    o.data.calc_loop_triangles()
    tris += len(o.data.loop_triangles)
    if not o.data.uv_layers:
        no_uv.append(o.name)
skinned = sum(1 for o in meshes if any(m.type == "ARMATURE" for m in o.modifiers))
print(f"GLBCHECK meshes {len(meshes)} (skinned {skinned}), triangles {tris}, without UV: {no_uv or 'none'}")
for a in arms:
    print(f"GLBCHECK armature {a.name}: {len(a.data.bones)} bones")
for act in bpy.data.actions:
    print(f"GLBCHECK action {act.name}: frames {act.frame_range[0]:.0f}-{act.frame_range[1]:.0f}, {len(act.fcurves)} curves")
print(f"GLBCHECK materials {len(bpy.data.materials)}: " + ", ".join(sorted(m.name for m in bpy.data.materials)))
if arms and bpy.data.actions:
    sc = bpy.context.scene
    foot = arms[0].pose.bones.get("foot.R")
    hand = arms[0].pose.bones.get("hand.R")
    for f in (1, 111, 118, 182):
        sc.frame_set(f)
        bpy.context.view_layer.update()
        print(f"GLBCHECK frame {f}: hand.R at " + str(tuple(round(c, 3) for c in (arms[0].matrix_world @ hand.head))))
