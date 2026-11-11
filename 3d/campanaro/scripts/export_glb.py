"""Game export: applies the modifiers at a real-time level, unwraps, flattens the materials and writes a GLB.

blender -b campanaro.blend -P export_glb.py -- out.glb [subdivision level, default 1]

The .blend is not saved: the export works on the scene in memory.
What goes in the GLB: one skinned armature, all meshes, the 240-frame action sampled on the bones
(IK, drivers and the mace switch are baked), one flat PBR material per colour (base colour, metallic,
roughness). The procedural shading (gradients, patina mask) stays in the .blend: for a game it would be
baked to textures on the UV maps made here.
"""
import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1:]
out = os.path.abspath(argv[0])
level = int(argv[1]) if len(argv) > 1 else 1
scene = bpy.context.scene
rig = bpy.data.objects["Rig"]
col = bpy.data.collections["Character"]
meshes = [o for o in col.all_objects if o.type == "MESH" and not o.hide_render]

scene.frame_set(1)
rig.data.pose_position = "REST"
for ob in meshes:
    for m in ob.modifiers:
        if m.type == "SUBSURF":
            m.levels = min(m.levels, level)
        if m.type == "ARMATURE":
            m.show_viewport = False
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
new = {}
for ob in meshes:
    new[ob.name] = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
for ob in meshes:
    ob.data = new[ob.name]
    for m in list(ob.modifiers):
        if m.type == "ARMATURE":
            m.show_viewport = True
        else:
            ob.modifiers.remove(m)
rig.data.pose_position = "POSE"

# UV maps on the final meshes
vl = bpy.context.view_layer
tris = 0
for ob in meshes:
    for o in vl.objects:
        o.select_set(False)
    ob.select_set(True)
    vl.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02)
    bpy.ops.object.mode_set(mode="OBJECT")
    ob.data.calc_loop_triangles()
    tris += len(ob.data.loop_triangles)

# flat PBR materials (base colour, metallic, roughness) that every engine reads
flat = {}
for ob in meshes:
    for slot in ob.material_slots:
        src = slot.material
        if src is None:
            continue
        if src.name not in flat:
            m = bpy.data.materials.new(src.name + "_flat")
            m.use_nodes = True
            b = m.node_tree.nodes["Principled BSDF"]
            b.inputs["Base Color"].default_value = src.diffuse_color
            b.inputs["Metallic"].default_value = src.metallic
            b.inputs["Roughness"].default_value = src.roughness
            flat[src.name] = m
        slot.material = flat[src.name]

for o in vl.objects:
    o.select_set(False)
for ob in meshes + [rig]:
    ob.select_set(True)
vl.objects.active = rig
bpy.ops.export_scene.gltf(
    filepath=out, export_format="GLB", use_selection=True, export_apply=False,
    export_animations=True, export_force_sampling=True, export_frame_range=True,
    export_animation_mode="ACTIVE_ACTIONS", export_skins=True, export_yup=True,
    export_cameras=False, export_lights=False, export_morph=False)
print(f"GLB {out}: {os.path.getsize(out) / 1e6:.2f} MB, {len(meshes)} meshes, {tris} triangles at subdivision {level}, "
      f"{len(rig.data.bones)} bones, {len(flat)} materials, frames {scene.frame_start}-{scene.frame_end}")
