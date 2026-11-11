"""Builds the whole Campanaro file from scratch.

blender -b -P build.py -- [--stage model|materials|rig|anim|all] [--out file.blend]
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import bpy  # noqa: E402

import body  # noqa: E402
import clothes  # noqa: E402
import face  # noqa: E402
import kit  # noqa: E402
import parts  # noqa: E402
import props  # noqa: E402

STAGES = ["model", "materials", "rig", "anim", "all"]


def args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    out = {"stage": "all", "out": os.path.join(HERE, "..", "campanaro.blend")}
    i = 0
    while i < len(argv):
        if argv[i] in ("--stage", "--out"):
            out[argv[i][2:]] = argv[i + 1]
            i += 2
        else:
            out[argv[i].lstrip("-")] = True
            i += 1
    return out


def build_model():
    kit.reset_scene()
    col = kit.collection("Character")
    hidden = kit.collection("Helpers")
    obs = {}
    obs["Body"] = body.build(col)
    obs.update(parts.build_all(col))
    obs.update(clothes.build_all(col, obs["Body"]))
    obs.update(face.build_all(col))
    obs.update(props.build_all(col, hidden))
    n_uv = sum(1 for ob in obs.values() if kit.unwrap(ob))
    print("UV maps:", n_uv, "of", len(obs), "objects (the bell gets its UVs when the Screw is applied on export)")
    return obs


def main():
    a = args()
    stage = STAGES.index(a["stage"])
    obs = build_model()
    if stage >= 1:
        import materials
        materials.apply(obs)
        import scene_setup
        scene_setup.build(obs)
    if stage >= 2:
        import rig
        rig.build(obs)
    if stage >= 3:
        import anim
        anim.build(obs, blocking=bool(a.get("blocking")))
    out = os.path.abspath(a["out"])
    bpy.ops.wm.save_as_mainfile(filepath=out, compress=True)
    print("SAVED", out, "objects:", len(obs))


if __name__ == "__main__":
    main()
