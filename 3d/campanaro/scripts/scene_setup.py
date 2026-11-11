"""Studio: light grey backdrop, soft three-point lighting, 50 mm camera, 1080x1920."""
import math

import bpy
from mathutils import Vector

import kit
import materials

CAM_TARGET = Vector((-0.15, 0.10, 1.22))
CAM_AZIMUTH = 8.0      # degrees towards the character's left (viewer's right)
CAM_ELEVATION = 7.0
CAM_DISTANCE = 7.95
BG = materials.PALETTE["bg"]
WORLD_LIGHT = 0.42


def look_at(ob, target):
    d = Vector(target) - ob.location
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def area(name, col, loc, target, power, size, color=(1, 1, 1)):
    data = bpy.data.lights.new(name, "AREA")
    data.shape = "DISK"
    data.size = size
    data.energy = power
    data.color = color
    ob = bpy.data.objects.new(name, data)
    col.objects.link(ob)
    ob.location = loc
    look_at(ob, target)
    return ob


def build(obs=None):
    scene = bpy.context.scene
    col = kit.collection("Studio")
    bg = materials.srgb(BG)

    # world: the uniform light grey of the reference
    world = bpy.data.worlds.new("StudioWorld")
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    cam_bg = nt.nodes.new("ShaderNodeBackground")       # what the camera sees
    cam_bg.inputs["Color"].default_value = bg
    cam_bg.inputs["Strength"].default_value = 1.0
    amb = nt.nodes.new("ShaderNodeBackground")          # what lights the scene
    amb.inputs["Color"].default_value = (0.80, 0.84, 0.92, 1.0)
    amb.inputs["Strength"].default_value = WORLD_LIGHT
    lp = nt.nodes.new("ShaderNodeLightPath")
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(lp.outputs["Is Camera Ray"], mix.inputs[0])
    nt.links.new(amb.outputs[0], mix.inputs[1])
    nt.links.new(cam_bg.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    scene.world = world

    # floor: catches a gentle shadow (shadow catcher in Cycles, faded disc in Eevee)
    mesh = bpy.data.meshes.new("Floor")
    bm = kit.new_bm()
    import bmesh
    bmesh.ops.create_circle(bm, cap_ends=True, cap_tris=False, segments=96, radius=30.0)
    bm.to_mesh(mesh)
    bm.free()
    floor = bpy.data.objects.new("Floor", mesh)
    col.objects.link(floor)
    mat = bpy.data.materials.new("FloorGrey")
    mat.use_nodes = True
    mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = bg
    mat.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.9
    mat.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.0
    # Eevee has no shadow catcher: there the floor is the flat background grey with a soft
    # blob under the character (second material output, used by Eevee only)
    fnt = mat.node_tree
    for n in fnt.nodes:
        if n.type == "OUTPUT_MATERIAL":
            n.target = "CYCLES"
    eo = fnt.nodes.new("ShaderNodeOutputMaterial")
    eo.target = "EEVEE"
    geo = fnt.nodes.new("ShaderNodeNewGeometry")
    mp = fnt.nodes.new("ShaderNodeMapping")
    mp.inputs["Location"].default_value = (0.10, -0.10, 0.0)
    mp.inputs["Scale"].default_value = (1 / 1.55, 1 / 1.15, 1.0)
    ln = fnt.nodes.new("ShaderNodeVectorMath")
    ln.operation = "LENGTH"
    ramp = fnt.nodes.new("ShaderNodeMapRange")
    ramp.interpolation_type = "SMOOTHERSTEP"
    ramp.inputs["From Min"].default_value = 0.15
    ramp.inputs["From Max"].default_value = 1.0
    ramp.inputs["To Min"].default_value = 0.80
    ramp.inputs["To Max"].default_value = 1.0
    mul = fnt.nodes.new("ShaderNodeMixRGB")
    mul.blend_type = "MULTIPLY"
    mul.inputs["Fac"].default_value = 1.0
    mul.inputs["Color1"].default_value = bg
    em = fnt.nodes.new("ShaderNodeEmission")
    fnt.links.new(geo.outputs["Position"], mp.inputs["Vector"])
    fnt.links.new(mp.outputs["Vector"], ln.inputs[0])
    fnt.links.new(ln.outputs["Value"], ramp.inputs["Value"])
    fnt.links.new(ramp.outputs["Result"], mul.inputs["Color2"])
    fnt.links.new(mul.outputs["Color"], em.inputs["Color"])
    fnt.links.new(em.outputs["Emission"], eo.inputs["Surface"])
    mesh.materials.append(mat)
    floor.is_shadow_catcher = True
    floor.visible_glossy = False

    # three-point lighting, all large and soft
    tgt = Vector((0.0, 0.1, 1.1))
    key = area("Key", col, (-2.6, -3.6, 6.2), tgt, 730, 6.0, (1.0, 0.97, 0.93))
    key.light_linking.receiver_collection = bpy.data.collections.get("Character")
    area("Fill", col, (4.4, -3.6, 2.6), tgt, 150, 6.0, (0.93, 0.96, 1.0))
    # soft overhead light: it alone lights the floor, so the shadow stays small and gentle
    area("Top", col, (0.3, -0.6, 7.5), Vector((0, 0, 0)), 380, 9.0)
    rim = area("Rim", col, (2.2, 4.6, 4.4), tgt + Vector((0, 0.4, 0.4)), 700, 3.0, (1.0, 0.98, 0.95))
    # the rim only lights the character, so it throws no long shadow on the floor (Cycles)
    rim.light_linking.receiver_collection = bpy.data.collections.get("Character")

    # camera
    cam_data = bpy.data.cameras.new("Camera")
    cam_data.lens = 50
    cam_data.sensor_width = 36
    cam_data.clip_end = 100
    cam_data.dof.use_dof = True            # focus on the character, the whole figure stays sharp
    cam_data.dof.focus_distance = CAM_DISTANCE
    cam_data.dof.aperture_fstop = 5.6
    cam = bpy.data.objects.new("Camera", cam_data)
    col.objects.link(cam)
    a, e = math.radians(CAM_AZIMUTH), math.radians(CAM_ELEVATION)
    cam.location = CAM_TARGET + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * CAM_DISTANCE
    look_at(cam, CAM_TARGET)
    scene.camera = cam

    # output
    r = scene.render
    r.resolution_x, r.resolution_y = 1080, 1920
    r.resolution_percentage = 100
    r.fps = 30
    scene.frame_start, scene.frame_end = 1, 240
    r.image_settings.file_format = "PNG"
    r.filepath = "//render/final/"
    # The film is transparent and the compositor lays it over the flat backdrop grey. Seen directly, the far
    # edge of the shadow-catcher floor left a faint speckled line at the horizon after denoising; composited
    # this way the backdrop is one exact colour and only the shadow darkens it.
    r.film_transparent = True
    scene.use_nodes = True
    ct = scene.node_tree
    ct.nodes.clear()
    layers = ct.nodes.new("CompositorNodeRLayers")
    over = ct.nodes.new("CompositorNodeAlphaOver")
    over.inputs[1].default_value = bg
    comp = ct.nodes.new("CompositorNodeComposite")
    ct.links.new(layers.outputs["Image"], over.inputs[2])
    ct.links.new(over.outputs["Image"], comp.inputs["Image"])
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    configure_cycles(scene)
    configure_eevee(scene)
    r.engine = "CYCLES"                 # the final is Cycles; previews switch to Eevee from the command line
    return cam


def configure_cycles(scene, samples=16):
    c = scene.cycles
    c.device = "CPU"
    c.samples = samples
    c.use_adaptive_sampling = True
    c.adaptive_threshold = 0.05
    c.use_denoising = True
    c.max_bounces = 6
    c.diffuse_bounces = 3
    c.glossy_bounces = 3
    c.transmission_bounces = 2
    c.caustics_reflective = False
    c.caustics_refractive = False
    c.sample_clamp_indirect = 6.0
    scene.render.use_persistent_data = True


def configure_eevee(scene, samples=24):
    e = scene.eevee
    e.taa_render_samples = samples
    try:
        e.use_shadows = True
        e.use_raytracing = False
        e.use_gtao = True
    except Exception:
        pass
