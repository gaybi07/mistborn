"""Riggea con Rigify un personaje que vino sin rig y lo deja con huesos de Mixamo (como los de Meshy), para que use la
biblioteca de clips de Vin (Art.MESHY_CLIPS) y los de ActionForge. Reemplaza a rig_like_mistborn.py para la gente
(18/11: los pesos copiados del Mistborn deformaban mal).

Uso (desde la carpeta del proyecto):
  blender -b -P tools/blender/rigify_character.py -- <salida.glb> <entrada.glb> [foto.png]

La entrada es un personaje en pose T, mirando a -Y, con el piso en z = 0: sirve uno de assets/skaa (pasado por
rig_like_mistborn), del que se toman las articulaciones ya ajustadas; se tira su esqueleto y sus pesos.

1. Las articulaciones salen del esqueleto de entrada, centradas en el corte real de la malla (cadera, rodilla,
   tobillo, hombro, codo, muñeca, columna y cuello).
2. Se arma el metarig humano de Rigify con esas medidas (sin cara, sin pecho ni pelvis aparte; brazos y piernas de
   un solo tramo), se genera el rig y la malla se pega con pesos automáticos (calor) a los huesos DEF-.
3. Se exporta un esqueleto limpio con nombres de Mixamo (Hips, Spine, LeftArm...), a la posición de los DEF-, con
   los grupos de vértices renombrados. Los DEF- que Mixamo no tiene (el segundo tramo del cuello) suman a su vecino.
"""
import math
import os
import sys

import addon_utils
import bpy
from mathutils import Vector

out_path, in_path = sys.argv[sys.argv.index("--") + 1:][:2]
photo = sys.argv[sys.argv.index("--") + 1:][2] if len(sys.argv[sys.argv.index("--") + 1:]) > 2 else ""
TEXTURE_SIZE = 1024
VOXEL = 0.03  # m: la copia cerrada para los pesos. A 1,2 cm la malla de Meshy quedaba en 358 pedazos y el calor fallaba

addon_utils.enable("rigify", default_set=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable("rigify", default_set=True)
bpy.ops.import_scene.gltf(filepath=in_path, bone_heuristic="TEMPERANCE")
src = next(o for o in bpy.data.objects if o.type == "ARMATURE")
body = next(o for o in bpy.data.objects if o.type == "MESH")
for pb in src.pose.bones:
    pb.matrix_basis.identity()
if src.animation_data:
    src.animation_data.action = None
bpy.context.view_layer.update()
J = {b.name: (src.matrix_world @ b.head_local, src.matrix_world @ b.tail_local) for b in src.data.bones}

# La malla, suelta y en reposo (sin el modificador ni los pesos del Mistborn).
for m in list(body.modifiers):
    body.modifiers.remove(m)
mw = body.matrix_world.copy()
body.parent = None
body.matrix_world = mw
bpy.context.view_layer.objects.active = body
body.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
body.vertex_groups.clear()
verts = [v.co.copy() for v in body.data.vertices]
top = max(v.z for v in verts)


def centered(p, axis, side=0.0, reach=0.3):
    """El punto p llevado al centro del corte de la malla: corte horizontal (axis "z") o vertical a lo largo de x
    (axis "x", los brazos). side: solo los vértices de ese lado (+1 izquierda, -1 derecha), para las piernas."""
    if axis == "z":
        near = [v for v in verts if abs(v.z - p.z) < 0.02 and abs(v.x - p.x) < reach and (side == 0.0 or v.x * side > 0.0)]
        if len(near) < 8:
            return p
        return Vector((sum(v.x for v in near) / len(near), sum(v.y for v in near) / len(near), p.z))
    near = [v for v in verts if abs(v.x - p.x) < 0.02 and abs(v.z - p.z) < 0.15 and abs(v.y - p.y) < 0.15]
    if len(near) < 8:
        return p
    return Vector((p.x, sum(v.y for v in near) / len(near), sum(v.z for v in near) / len(near)))


def head(name):
    return J[name][0].copy()


# ---------------------------------------------------------------- 1. Articulaciones
P = {}
hips = centered(head("pelvis"), "z", reach=0.2)
P["spine"] = (hips, None)
spine_z = [hips.z, head("spine_01").z + 0.02, head("spine_02").z, head("spine_03").z, head("neck_01").z, (head("neck_01").z + head("Head").z) / 2.0, head("Head").z, top]
spine_pts = [centered(Vector((hips.x, hips.y, z)), "z", reach=0.2) for z in spine_z[:-1]] + [Vector((hips.x, J["Head"][0].y, top))]
for side, s in (("L", "l"), ("R", "r")):
    sign = 1.0 if side == "L" else -1.0
    hip = centered(head("thigh_" + s), "z", sign, 0.25)
    knee = centered(head("calf_" + s), "z", sign, 0.25)
    ankle = centered(head("foot_" + s), "z", sign, 0.25)
    P["thigh." + side] = (hip, knee)
    P["shin." + side] = (knee, ankle)
    P["foot." + side] = (ankle, head("ball_" + s))
    P["toe." + side] = (head("ball_" + s), J["ball_leaf_" + s][1])
    P["heel.02." + side] = (Vector((ankle.x - 0.04 * sign, ankle.y + 0.06, 0.0)), Vector((ankle.x + 0.04 * sign, ankle.y + 0.06, 0.0)))
    shoulder = centered(head("upperarm_" + s), "x")
    elbow = centered(head("lowerarm_" + s), "x")
    wrist = centered(head("hand_" + s), "x")
    P["shoulder." + side] = (Vector((head("clavicle_" + s).x, shoulder.y, shoulder.z + 0.02)), shoulder)
    P["upper_arm." + side] = (shoulder, elbow)
    P["forearm." + side] = (elbow, wrist)
    P["hand." + side] = (wrist, head("middle_01_" + s))
    for finger, rig_name in (("index", "f_index"), ("middle", "f_middle"), ("ring", "f_ring"), ("pinky", "f_pinky"), ("thumb", "thumb")):
        for k in (1, 2, 3):
            a = J["%s_0%d_%s" % (finger, k, s)]
            P["%s.0%d.%s" % (rig_name, k, side)] = (a[0].copy(), a[1].copy())
        if finger != "thumb":
            palm = {"index": "01", "middle": "02", "ring": "03", "pinky": "04"}[finger]
            P["palm.%s.%s" % (palm, side)] = (wrist.lerp(head("%s_01_%s" % (finger, s)), 0.15), head("%s_01_%s" % (finger, s)))

# ---------------------------------------------------------------- 2. Rigify
bpy.ops.object.select_all(action="DESELECT")
bpy.ops.object.armature_human_metarig_add()
meta = bpy.context.active_object
bpy.ops.object.mode_set(mode="EDIT")
eb = meta.data.edit_bones
drop = set()
for b in eb:
    root = b
    while root.parent:
        root = root.parent
        if root.name in ("face",):
            break
    if b.name in ("face", "breast.L", "breast.R", "pelvis.L", "pelvis.R") or root.name == "face":
        drop.add(b.name)
for name in drop:
    if name in eb:
        eb.remove(eb[name])
spine_names = ["spine", "spine.001", "spine.002", "spine.003", "spine.004", "spine.005", "spine.006"]
for i, name in enumerate(spine_names):
    eb[name].head = spine_pts[i]
    eb[name].tail = spine_pts[i + 1]
for name, (h, t) in P.items():
    if name == "spine" or name not in eb:
        continue
    eb[name].head = h
    if t is not None:
        eb[name].tail = t
# Los dedos y la palma enrollados como en el metarig: que se doblen hacia la palma (Rigify recalcula el resto).
for b in eb:
    b.use_connect = b.use_connect and b.parent is not None and (b.head - b.parent.tail).length < 1e-4
bpy.ops.object.mode_set(mode="POSE")
for name in ("upper_arm.L", "upper_arm.R", "thigh.L", "thigh.R"):
    params = meta.pose.bones[name].rigify_parameters
    if hasattr(params, "segments"):
        params.segments = 1
bpy.ops.object.mode_set(mode="OBJECT")
bpy.ops.pose.rigify_generate()
rig = bpy.data.objects.get("rig") or next(o for o in bpy.data.objects if o.type == "ARMATURE" and o not in (src, meta))
deform = [b.name for b in rig.data.bones if b.use_deform]
print("RIGIFY generado:", rig.name, len(rig.data.bones), "huesos,", len(deform), "deforman")

# Pesos automáticos a los DEF-. Las mallas de Meshy vienen en pedazos sueltos y abiertos, y el cálculo por calor de
# Blender falla ("failed to find solution"): se calcula sobre una copia rehecha en vóxeles (cerrada, de una pieza)
# y se pasa a la malla original por cercanía.
proxy = body.copy()
proxy.data = body.data.copy()
bpy.context.scene.collection.objects.link(proxy)
bpy.ops.object.select_all(action="DESELECT")
bpy.context.view_layer.objects.active = proxy
proxy.select_set(True)
remesh = proxy.modifiers.new("vox", "REMESH")
remesh.mode = "VOXEL"
remesh.voxel_size = VOXEL
bpy.ops.object.modifier_apply(modifier=remesh.name)
# Fuera los pedacitos sueltos que quedan (botones, flecos): el calor quiere una sola pieza.
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="DESELECT")
bpy.ops.object.mode_set(mode="OBJECT")
import bmesh
bm = bmesh.new()
bm.from_mesh(proxy.data)
seen = set()
islands = []
for v in bm.verts:
    if v.index in seen:
        continue
    stack, isl = [v], []
    while stack:
        x = stack.pop()
        if x.index in seen:
            continue
        seen.add(x.index)
        isl.append(x.index)
        stack.extend(e.other_vert(x) for e in x.link_edges)
    islands.append(isl)
keep = set(i for isl in islands if len(isl) > len(bm.verts) * 0.02 for i in isl)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.index not in keep], context="VERTS")
bm.to_mesh(proxy.data)
bm.free()
print("COPIA %d pedazos, quedan %d vértices" % (len(islands), len(keep)))
tris = sum(len(p.vertices) - 2 for p in proxy.data.polygons)
if tris > 60000:
    dec = proxy.modifiers.new("menos", "DECIMATE")
    dec.ratio = 60000 / tris
    bpy.ops.object.modifier_apply(modifier=dec.name)
for name in ("DEF-spine.003", "DEF-upper_arm.L", "DEF-thigh.L", "DEF-hand.L"):
    b = rig.data.bones.get(name)
    if b:
        print("HUESO", name, [round(x, 3) for x in rig.matrix_world @ b.head_local])
if os.environ.get("RIGIFY_DEBUG"):
    bpy.ops.wm.save_as_mainfile(filepath=os.environ["RIGIFY_DEBUG"])
# Rigify esconde los DEF- en una colección oculta, y los pesos automáticos solo miran los huesos visibles.
for coll in rig.data.collections_all:
    coll.is_visible = True
for b in rig.data.bones:
    b.hide = False
# El calor falla con modelos de tamaño real (~1,7 m): se calcula a 10 veces y se vuelve.
for o in (proxy, rig):
    o.scale = o.scale * 10.0
    o.location = o.location * 10.0
bpy.context.view_layer.update()
for o in (proxy, rig):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
bpy.ops.object.select_all(action="DESELECT")
proxy.select_set(True)
rig.select_set(True)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type="ARMATURE_AUTO")
proxy.parent = None
for m in list(proxy.modifiers):
    proxy.modifiers.remove(m)
for o in (proxy, rig):
    o.scale = o.scale * 0.1
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
proxy_unweighted = sum(1 for v in proxy.data.vertices if not any(g.weight > 0.0 for g in v.groups))
print("PESOS copia en vóxeles: %d vértices, %d sin peso" % (len(proxy.data.vertices), proxy_unweighted))
for g in proxy.vertex_groups:
    body.vertex_groups.new(name=g.name)
dt = body.modifiers.new("pesos", "DATA_TRANSFER")
dt.object = proxy
dt.use_vert_data = True
dt.data_types_verts = {"VGROUP_WEIGHTS"}
dt.vert_mapping = "POLYINTERP_NEAREST"
dt.layers_vgroup_select_src = "ALL"
dt.layers_vgroup_select_dst = "NAME"
bpy.context.view_layer.objects.active = body
bpy.ops.object.modifier_apply(modifier=dt.name)
bpy.data.objects.remove(proxy)
body.parent = rig
unweighted = sum(1 for v in body.data.vertices if not any(g.weight > 0.0 for g in v.groups))
print("PESOS grupos", len(body.vertex_groups), "vértices sin peso", unweighted, "de", len(body.data.vertices))

# ---------------------------------------------------------------- 3. Esqueleto de Mixamo
MIXAMO = {  # DEF- de Rigify -> [hueso de Mixamo, padre]
    "DEF-spine": ["Hips", None], "DEF-spine.001": ["Spine", "Hips"], "DEF-spine.002": ["Spine1", "Spine"],
    "DEF-spine.003": ["Spine2", "Spine1"], "DEF-spine.004": ["Neck", "Spine2"], "DEF-spine.006": ["Head", "Neck"],
}
MERGE = {"DEF-spine.005": "DEF-spine.004"}
for side, mx in (("L", "Left"), ("R", "Right")):
    MIXAMO.update({
        "DEF-shoulder." + side: [mx + "Shoulder", "Spine2"], "DEF-upper_arm." + side: [mx + "Arm", mx + "Shoulder"],
        "DEF-forearm." + side: [mx + "ForeArm", mx + "Arm"], "DEF-hand." + side: [mx + "Hand", mx + "ForeArm"],
        "DEF-thigh." + side: [mx + "UpLeg", "Hips"], "DEF-shin." + side: [mx + "Leg", mx + "UpLeg"],
        "DEF-foot." + side: [mx + "Foot", mx + "Leg"], "DEF-toe." + side: [mx + "ToeBase", mx + "Foot"],
    })
    for finger, mf in (("f_index", "Index"), ("f_middle", "Middle"), ("f_ring", "Ring"), ("f_pinky", "Pinky"), ("thumb", "Thumb")):
        for k in (1, 2, 3):
            parent = mx + "Hand" if k == 1 else "%sHand%s%d" % (mx, mf, k - 1)
            MIXAMO["DEF-%s.0%d.%s" % (finger, k, side)] = ["%sHand%s%d" % (mx, mf, k), parent]
        if finger != "thumb":
            palm = {"f_index": "01", "f_middle": "02", "f_ring": "03", "f_pinky": "04"}[finger]
            MERGE["DEF-palm.%s.%s" % (palm, side)] = "DEF-hand." + side
    # Los segundos tramos, si Rigify los dejó igual.
    for part in ("upper_arm", "forearm", "thigh", "shin"):
        MERGE["DEF-%s.%s.001" % (part, side)] = "DEF-%s.%s" % (part, side)

# Sumar los grupos que Mixamo no tiene a su vecino.
groups = {g.name: g for g in body.vertex_groups}
for v in body.data.vertices:
    extra = {}
    for g in v.groups:
        name = body.vertex_groups[g.group].name
        if name in MERGE:
            extra[MERGE[name]] = extra.get(MERGE[name], 0.0) + g.weight
    for target, w in extra.items():
        if target in groups:
            groups[target].add([v.index], w, "ADD")
for name in MERGE:
    if name in groups:
        body.vertex_groups.remove(groups[name])
missing = [b for b in deform if b not in MIXAMO and b not in MERGE]
print("DEF sin lugar en Mixamo:", missing)

rest = {b.name: (rig.matrix_world @ b.head_local, rig.matrix_world @ b.tail_local, b.matrix_local.to_3x3()) for b in rig.data.bones}
arm_data = bpy.data.armatures.new("Armature")
mix = bpy.data.objects.new("Armature", arm_data)
bpy.context.scene.collection.objects.link(mix)
bpy.ops.object.select_all(action="DESELECT")
bpy.context.view_layer.objects.active = mix
bpy.ops.object.mode_set(mode="EDIT")
made = {}
for def_name, (mx_name, parent) in MIXAMO.items():
    if def_name not in rest:
        continue
    h, t, rot = rest[def_name]
    b = arm_data.edit_bones.new(mx_name)
    b.head, b.tail = h, t
    b.align_roll(rot @ Vector((0, 0, 1)))
    made[mx_name] = b
for def_name, (mx_name, parent) in MIXAMO.items():
    if mx_name in made and parent in made:
        made[mx_name].parent = made[parent]
bpy.ops.object.mode_set(mode="OBJECT")
for g in body.vertex_groups:
    if g.name in MIXAMO:
        g.name = MIXAMO[g.name][0]
body.parent = None
for m in list(body.modifiers):
    body.modifiers.remove(m)
mod = body.modifiers.new("Armature", "ARMATURE")
mod.object = mix
body.parent = mix
for o in list(bpy.data.objects):
    if o not in (body, mix):
        bpy.data.objects.remove(o)
for img in bpy.data.images:
    if img.size[0] > TEXTURE_SIZE:
        img.scale(TEXTURE_SIZE, TEXTURE_SIZE)
bpy.ops.export_scene.gltf(filepath=out_path, export_format="GLB", export_animations=False,
                          export_image_format="JPEG", export_image_quality=88)
print("EXPORTADO", out_path, len(arm_data.bones), "huesos de Mixamo")
