"""Quick look renders: clay or material views from several angles, as one sheet."""
import math
import os
import sys

import bpy
from mathutils import Vector


def _look_at(cam, target):
    d = Vector(target) - cam.location
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def render_views(out_path, views, res=(540, 720), ortho_scale=2.6, target=(0, 0.1, 1.05),
                 engine="BLENDER_WORKBENCH", clay=True, samples=16, frame=None, hide=()):
    """views: list of (name, azimuth_deg, elevation_deg). Azimuth 0 = front."""
    scene = bpy.context.scene
    if frame is not None:
        scene.frame_set(frame)
    old_cam = scene.camera
    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = ortho_scale
    cam = bpy.data.objects.new("PreviewCam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    old = (scene.render.engine, scene.render.resolution_x, scene.render.resolution_y,
           scene.render.filepath, scene.render.resolution_percentage)
    scene.render.engine = engine
    scene.render.resolution_x, scene.render.resolution_y = res
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    if engine == "BLENDER_WORKBENCH":
        sh = scene.display.shading
        sh.light = "STUDIO"
        sh.color_type = "SINGLE" if clay else "MATERIAL"
        sh.single_color = (0.75, 0.75, 0.75)
        sh.show_cavity = True
        sh.cavity_type = "BOTH"
        sh.show_shadows = False
        sh.show_object_outline = True
        scene.display.render_aa = "8"
    elif engine == "CYCLES":
        scene.cycles.samples = samples
        scene.cycles.use_denoising = True
    hidden = []
    for ob in scene.objects:
        if any(ob.name.startswith(h) for h in hide) and not ob.hide_render:
            ob.hide_render = True
            hidden.append(ob)
    paths = []
    base, ext = os.path.splitext(out_path)
    for name, az, el in views:
        a, e = math.radians(az), math.radians(el)
        dist = 8.0
        cam.location = Vector(target) + Vector((math.sin(a) * math.cos(e) * dist,
                                                 -math.cos(a) * math.cos(e) * dist,
                                                 math.sin(e) * dist))
        _look_at(cam, target)
        scene.render.filepath = f"{base}_{name}{ext}"
        bpy.ops.render.render(write_still=True)
        paths.append(scene.render.filepath)
    for ob in hidden:
        ob.hide_render = False
    (scene.render.engine, scene.render.resolution_x, scene.render.resolution_y,
     scene.render.filepath, scene.render.resolution_percentage) = old
    scene.camera = old_cam
    bpy.data.objects.remove(cam)
    try:
        from PIL import Image
    except ImportError:
        Image = None
    if Image is None:
        import subprocess
        subprocess.run(["python3", os.path.join(os.path.dirname(__file__), "sheet.py"), out_path] + paths)
    return paths
