"""Renders a frame range to PNG, skipping frames that already exist (so it can be resumed).

blender -b campanaro.blend -P render_anim.py -- out_dir engine percent samples first last [step]
"""
import os
import sys
import time

import bpy

argv = sys.argv[sys.argv.index("--") + 1:]
out_dir, engine, pct, samples, first, last = argv[0], argv[1], int(argv[2]), int(argv[3]), int(argv[4]), int(argv[5])
step = int(argv[6]) if len(argv) > 6 else 1
scene = bpy.context.scene
scene.render.engine = {"cycles": "CYCLES", "eevee": "BLENDER_EEVEE_NEXT"}[engine]
scene.render.resolution_percentage = pct
if engine == "cycles":
    scene.cycles.samples = samples
else:
    scene.eevee.taa_render_samples = samples
os.makedirs(out_dir, exist_ok=True)
t0 = time.time()
done = 0
for f in range(first, last + 1, step):
    path = os.path.join(out_dir, f"{f:04d}.png")
    if os.path.exists(path) and os.path.getsize(path) > 1000:
        continue
    scene.frame_set(f)
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    done += 1
    print(f"RENDERED {f} in total {time.time() - t0:.0f} s ({done} frames)", flush=True)
print("RANGE DONE", first, last, flush=True)
