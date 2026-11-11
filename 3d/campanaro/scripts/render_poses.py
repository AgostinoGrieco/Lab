"""Renders the extreme test poses of the rig from the scene camera.

blender -b campanaro.blend -P render_poses.py -- out_dir [engine] [percent]
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy  # noqa: E402

import pose_lib  # noqa: E402
import poses  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:]
out_dir = argv[0]
engine = argv[1] if len(argv) > 1 else "eevee"
pct = int(argv[2]) if len(argv) > 2 else 50
scene = bpy.context.scene
rig = bpy.data.objects["Rig"]
if rig.animation_data:
    rig.animation_data.action = None
P = poses.Poser(rig)
scene.render.engine = {"cycles": "CYCLES", "eevee": "BLENDER_EEVEE_NEXT"}[engine]
scene.render.resolution_percentage = pct
scene.cycles.samples = 40
os.makedirs(out_dir, exist_ok=True)
for name in pose_lib.EXTREMES:
    pose_lib.extreme(P, name)
    scene.render.filepath = os.path.join(out_dir, f"posa_{name}.png")
    bpy.ops.render.render(write_still=True)
    print("POSE", name, scene.render.filepath)
