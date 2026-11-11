"""Posing helper: world-space friendly setters for the rig controls, plus keying."""
import math

import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

AXES = {"X": Vector((1, 0, 0)), "Y": Vector((0, 1, 0)), "Z": Vector((0, 0, 1))}


class Poser:
    def __init__(self, rig):
        self.rig = rig
        self.pb = rig.pose.bones
        self.touched = {}          # bone name -> set of channels
        self.last_q = {}

    # -- internals -----------------------------------------------------------
    def rest(self, name):
        return self.rig.data.bones[name].matrix_local

    def _touch(self, name, channel):
        self.touched.setdefault(name, set()).add(channel)

    # -- setters ---------------------------------------------------------------
    def reset(self, names=None):
        for b in self.pb:
            if names and b.name not in names:
                continue
            b.location = (0, 0, 0)
            b.rotation_quaternion = (1, 0, 0, 0)
            b.rotation_euler = (0, 0, 0)
            b.scale = (1, 1, 1)

    def move(self, name, delta):
        """Translate a control by a world-space delta from its rest position."""
        r = self.rest(name).to_3x3()
        self.pb[name].location = r.inverted() @ Vector(delta)
        self._touch(name, "location")

    def at(self, name, pos):
        """Put the head of a root-space control at a world position."""
        self.move(name, Vector(pos) - self.rest(name).translation)

    def rot(self, name, *steps):
        """Rotate by world-axis steps [(axis, degrees), ...] applied in order."""
        R = Matrix.Identity(3)
        for axis, deg in steps:
            ax = AXES[axis] if isinstance(axis, str) else Vector(axis).normalized()
            R = Matrix.Rotation(math.radians(deg), 3, ax) @ R
        r = self.rest(name).to_3x3()
        self._set_q(name, (r.inverted() @ R @ r).to_quaternion())

    def orient(self, name, y_dir, z_dir):
        """Aim the bone: its length along y_dir, its Z axis as close as possible to z_dir."""
        y = Vector(y_dir).normalized()
        z = Vector(z_dir) - y * Vector(z_dir).dot(y)
        z.normalize()
        x = y.cross(z)
        target = Matrix((x, y, z)).transposed()
        r = self.rest(name).to_3x3()
        self._set_q(name, (r.inverted() @ target).to_quaternion())

    def _set_q(self, name, q):
        b = self.pb[name]
        if b.rotation_mode == "QUATERNION":
            prev = self.last_q.get(name)
            if prev is not None and prev.dot(q) < 0:
                q = -q
            self.last_q[name] = q.copy()
            b.rotation_quaternion = q
            self._touch(name, "rotation_quaternion")
        else:
            b.rotation_euler = q.to_euler(b.rotation_mode)
            self._touch(name, "rotation_euler")

    def euler(self, name, x=0.0, y=0.0, z=0.0):
        self.pb[name].rotation_euler = (math.radians(x), math.radians(y), math.radians(z))
        self._touch(name, "rotation_euler")

    def scale(self, name, s):
        self.pb[name].scale = s if isinstance(s, (tuple, list)) else (s, s, s)
        self._touch(name, "scale")

    def basis(self, name, matrix):
        """Set the local (basis) transform of a control from a 4x4 matrix."""
        self.pb[name].location = matrix.translation
        self._touch(name, "location")
        self._set_q(name, matrix.to_quaternion())

    def prop(self, name, key, value):
        self.pb[name][key] = value
        self._touch(name, f'["{key}"]')

    # -- keys ----------------------------------------------------------------------
    def key(self, frame, names=None):
        for name, channels in self.touched.items():
            if names and name not in names:
                continue
            for ch in channels:
                self.pb[name].keyframe_insert(ch, frame=frame)

    def update(self):
        bpy.context.view_layer.update()
