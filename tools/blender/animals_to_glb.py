"""Animales del Farm Animals Pack de Quaternius (CC0, opengameart.org/content/lowpoly-animated-farm-animal-pack) a glb
con todas sus acciones (Idle, Walk, WalkSlow, Run, Jump, Death), al largo real del animal y con el piso en 0.

Uso: blender -b -P tools/blender/animals_to_glb.py -- <carpeta Blends> <carpeta salida>
"""
import os
import sys

import bpy
from mathutils import Vector

# Largo de punta a cola (m): el pack los trae a escalas distintas.
LENGTH = {"Cow": 2.3, "Horse": 2.4, "Pig": 1.3, "Sheep": 1.25, "Pug": 0.6}

src, out = sys.argv[sys.argv.index("--") + 1:]
os.makedirs(out, exist_ok=True)
for name, length in LENGTH.items():
    bpy.ops.wm.open_mainfile(filepath=os.path.join(src, name + ".blend"))
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    body = next(o for o in bpy.data.objects if o.type == "MESH")
    for o in list(bpy.data.objects):
        if o not in (arm, body) and o.type in ("CAMERA", "LIGHT", "EMPTY"):
            bpy.data.objects.remove(o)
    if arm.animation_data:
        arm.animation_data.action = None
    for pb in arm.pose.bones:
        pb.matrix_basis.identity()
    bpy.context.view_layer.update()
    # Medir la malla en reposo (en mundo) para escalar el esqueleto entero.
    pts = [body.matrix_world @ v.co for v in body.data.vertices]
    span = max(max(p.x for p in pts) - min(p.x for p in pts), max(p.y for p in pts) - min(p.y for p in pts))
    s = length / span
    arm.scale = arm.scale * s
    arm.location = arm.location * s
    bpy.context.view_layer.update()
    low = min((body.matrix_world @ v.co).z for v in body.data.vertices)
    arm.location.z -= low
    ad = arm.animation_data or arm.animation_data_create()
    for t in list(ad.nla_tracks):
        ad.nla_tracks.remove(t)
    for action in bpy.data.actions:
        track = ad.nla_tracks.new()
        track.name = action.name
        strip = track.strips.new(action.name, int(action.frame_range[0]), action)
        if hasattr(strip, "action_slot") and strip.action_slot is None and len(action.slots):
            strip.action_slot = action.slots[0]
        track.mute = True
    path = os.path.join(out, "Animal%s.glb" % name)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_animations=True,
                              export_animation_mode="NLA_TRACKS", export_force_sampling=True)
    print("ANIMAL", path, round(s, 4), [a.name for a in bpy.data.actions])
