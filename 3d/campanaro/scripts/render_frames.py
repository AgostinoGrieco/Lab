"""Renders chosen frames from the scene camera.

blender -b file.blend -P render_frames.py -- out_dir engine percent samples frame [frame ...] [view=side|back|front]
"""
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
out_dir, engine, pct, samples = argv[0], argv[1], int(argv[2]), int(argv[3])
frames = [int(a) for a in argv[4:] if a.isdigit()]
view = next((a.split("=")[1] for a in argv if a.startswith("view=")), None)
scene = bpy.context.scene
scene.render.engine = {"cycles": "CYCLES", "eevee": "BLENDER_EEVEE_NEXT", "workbench": "BLENDER_WORKBENCH"}[engine]
scene.render.resolution_percentage = pct
if engine == "cycles":
    scene.cycles.samples = samples
elif engine == "eevee":
    scene.eevee.taa_render_samples = samples
if view:
    cam = scene.camera
    tgt = Vector((0.0, 0.1, 1.15))
    az = {"side": 90, "back": 165, "front": 0, "right": -75}[view]
    a, e = math.radians(az), math.radians(6)
    cam.location = tgt + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * 9.0
    cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
os.makedirs(out_dir, exist_ok=True)
for f in frames:
    scene.frame_set(f)
    scene.render.filepath = os.path.join(out_dir, f"f{f:04d}{'_' + view if view else ''}.png")
    bpy.ops.render.render(write_still=True)
    print("FRAME", f, scene.render.filepath)
