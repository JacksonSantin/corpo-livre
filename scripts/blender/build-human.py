"""Gera src/assets/human.glb, o corpo dos bonecos. Roda no Blender 5.2, pelo MCP ou sem janela:

  blender -b --python scripts/blender/build-human.py -- <human_base_meshes_bundle.blend> <saida.glb>

Corpo de origem: "Human Base Meshes" 1.4.1, da Blender Foundation (CC0):
https://download.blender.org/demo/asset-bundles/human-base-meshes/

O script aplica a escala do esqueleto de src/lib/body.ts, veste calção e cabelo, cria os ossos
com os nomes usados em src/lib/human-rig.ts e exporta uma malha só, com cor por vértice. Ao lado do
.glb saem human-shade.webp (sombra e fibras) e human-muscles.png (grupo muscular de cada ponto).
Eixos no Blender: -Y = frente, +X = esquerda do personagem, +Z = cima.
"""
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).parent))
import muscles  # noqa: E402

ARGS = globals().get("HUMAN_ARGS") or sys.argv[sys.argv.index("--") + 1:]
SRC, OUT = ARGS[:2]
SCALE = 1.04  # quadril, joelho e cabeça do modelo caem na altura das juntas do app

SKIN = (0.78, 0.78, 0.77)
LIPS = (0.42, 0.40, 0.40)
HAIR = (0.018, 0.018, 0.02)
SHORTS = (0.022, 0.022, 0.026)
SCLERA = (0.8, 0.8, 0.78)
IRIS = (0.06, 0.06, 0.07)
# Alfa da cor do vértice: quanto da textura de músculos o ponto recebe.
FULL, TINT_ONLY, NONE = 1, 0.5, 0
TEXTURE = 1024

HEM_Z, WAIST_Z = 0.72, 1.02

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
B = "GEO-body_male_realistic"
with bpy.data.libraries.load(SRC, link=False) as (_, dst):
    dst.objects = [B, B + ".eye.L", B + ".eye.R"]
body, *eyes = dst.objects
for o in (body, *eyes):
    bpy.context.scene.collection.objects.link(o)


def read(items, prop, width, dtype=float):
    values = np.zeros(len(items) * width, dtype)
    items.foreach_get(prop, values)
    return values.reshape(-1, width)


def save_image(name, values):
    """Grava um canal (0 a 255) como imagem cinza, sem conversão de cor."""
    img = bpy.data.images.new(name, TEXTURE, TEXTURE, alpha=False)
    img.colorspace_settings.name = "Non-Color"
    px = np.ones((TEXTURE, TEXTURE, 4), np.float32)
    px[..., :3] = values[..., None] / 255
    img.pixels.foreach_set(px.ravel())
    img.file_format = "WEBP" if name.endswith("webp") else "PNG"
    img.save(filepath=str(Path(OUT).with_name(name)), quality=82)


# ───────── textura dos músculos ─────────
# No mapa original o lado esquerdo repete o direito, duas unidades acima: juntos, ocupam a mesma área.
uv_layer = body.data.uv_layers[0]
uv = read(uv_layer.data, "uv", 2)
uv[:, 1] %= 2
uv_layer.data.foreach_set("uv", uv.ravel())
bpy.context.view_layer.objects.active = body
bpy.context.scene.tool_settings.use_uv_select_sync = True
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.average_islands_scale()
bpy.ops.uv.pack_islands(merge_overlap=True, margin=0.004, rotate=True)
bpy.ops.object.mode_set(mode="OBJECT")
body.modifiers["Multires"].levels = 2
fine_body = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
fine = fine_body.to_mesh()
fine.calc_loop_triangles()
shade, group = muscles.texture(
    TEXTURE, read(fine.vertices, "co", 3), read(fine.vertices, "normal", 3), read(fine.edges, "vertices", 2, int),
    read(fine.loop_triangles, "vertices", 3, int),
    read(fine.uv_layers[0].data, "uv", 2)[read(fine.loop_triangles, "loops", 3, int)],
)
fine_body.to_mesh_clear()
save_image("human-shade.webp", np.round(shade * 255))
save_image("human-muscles.png", group)

body.modifiers.clear()
body.location = (0, 0, 0)
body.scale = (SCALE,) * 3
bpy.context.view_layer.update()


def bake(o):
    """Aplica a transformação de mundo na malha."""
    m = o.matrix_world.copy()
    o.data = o.data.copy()
    o.data.transform(m)
    return m


for e in eyes:
    bake(e)
bake(body)
for o in (*eyes, body):
    o.parent = None
    o.matrix_world.identity()

me = body.data
co = np.array([v.co[:] for v in me.vertices])
fs = np.zeros(len(me.polygons), int)
me.attributes[".sculpt_face_set"].data.foreach_get("value", fs)


def verts_of(*sets):
    return {i for p in me.polygons if fs[p.index] in sets for i in p.vertices}


def ring(a, b):
    """Centro do anel de vértices entre duas regiões do corpo."""
    pts = co[list(verts_of(*a) & verts_of(*b))]
    return Vector((pts.min(0) + pts.max(0)) / 2)


# ───────── juntas (lado esquerdo, +X) ─────────
elbow, wrist = ring((21,), (12,)), ring((12,), (9,))
knee, ankle = ring((24,), (15,)), ring((15,), (14,))
armhole = ring((1,), (21,))
hand = co[list(verts_of(9))]
tips = co[list(verts_of(71, 75))]
hand_tip = Vector(tips.mean(0))
thumb = Vector(co[list(verts_of(83))].mean(0))
along = (hand_tip - wrist).normalized()
# Normal da palma: perpendicular aos dedos e ao polegar, apontando para o corpo.
index, pinky = Vector(co[list(verts_of(76))].mean(0)), Vector(co[list(verts_of(64))].mean(0))
palm = along.cross(index - pinky).normalized()
if palm.x > 0:
    palm = -palm
knee.y += 0.004
ankle.z = 0.083
toes = co[list(verts_of(14, 25, 46))]
big = Vector(co[list(verts_of(46))].mean(0))
little = Vector(co[list(verts_of(62))].mean(0))
ball = (big + little) / 2
ball = Vector((ball.x, ball.y + 0.035, 0.02))
toe_end = ball + (ball - ankle).cross(Vector((0, 0, 1))).cross(Vector((0, 0, -1))).normalized() * -0.07
if toe_end.y > ball.y:
    toe_end = ball * 2 - toe_end

J = {
    "pelvis": Vector((0, 0.0, 0.93)),
    "chest": Vector((0, 0.0, 1.20)),
    "neck": Vector((0, 0.005, 1.455)),
    "head": Vector((0, -0.03, 1.63)),
    "Shoulder": Vector((armhole.x - 0.005, armhole.y, 1.405)),
    "Elbow": elbow,
    "Hand": wrist,
    "HandTip": hand_tip,
    "Palm": wrist + palm * 0.1,
    "Hip": Vector((0.1, -0.005, 0.93)),
    "Knee": knee,
    "Foot": ankle,
    "Ball": ball,
    "Toe": Vector((toe_end.x, toe_end.y, 0.02)),
}
print({k: [round(c, 3) for c in v] for k, v in J.items()})


# ───────── cor por vértice ─────────
def paint(o, colors, muscle=NONE):
    a = o.data.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
    arr = np.ones((len(o.data.vertices), 4))
    arr[:, :3], arr[:, 3] = colors, muscle
    a.data.foreach_set("color", arr.ravel())
    o.data.color_attributes.render_color_index = 0


def ramp(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def duplicate(o, name):
    d = o.copy()
    d.data = o.data.copy()
    d.name = name
    bpy.context.scene.collection.objects.link(d)
    return d


def cut(bm, point, normal):
    """Corta e joga fora o lado para onde `normal` aponta."""
    bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=point, plane_no=normal, clear_outer=True)


# calção: casca do quadril e das coxas, afastada do corpo e alisada
shorts = duplicate(body, "shorts")
bm = bmesh.new()
bm.from_mesh(shorts.data)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if abs(v.co.x) > 0.24], context="VERTS")
cut(bm, (0, 0, WAIST_Z), (0, 0, 1))
cut(bm, (0, 0, HEM_Z), (0, 0, -1))
inner = [v for v in bm.verts if not v.is_boundary]
for _ in range(12):
    bmesh.ops.smooth_vert(bm, verts=inner, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
bm.normal_update()
for v in bm.verts:
    if v.co.z > WAIST_Z - 0.001:  # cós: afasta só na horizontal, para a borda ficar reta
        v.co += Vector((v.normal.x, v.normal.y, 0)).normalized() * 0.009
        continue
    down = min(1, max(0, (WAIST_Z - v.co.z) / (WAIST_Z - HEM_Z)))
    v.co += v.normal * (0.009 + 0.009 * down)
    v.co.x += 0.004 * down * (1 if v.co.x > 0 else -1)
bm.normal_update()
bm.to_mesh(shorts.data)
bm.free()
sol = shorts.modifiers.new("espessura", "SOLIDIFY")
sol.thickness, sol.offset = 0.005, 1
bpy.context.view_layer.objects.active = shorts
bpy.ops.object.modifier_apply(modifier=sol.name)
z = np.array([v.co.z for v in shorts.data.vertices])
colors = np.tile(SHORTS, (len(z), 1))
colors[z > WAIST_Z - 0.03] = np.array(SHORTS) * 0.45
paint(shorts, colors, TINT_ONLY)

# cabelo curto: casca do couro cabeludo, com a linha da testa, a costeleta e a nuca bem marcadas
FOREHEAD, TEMPLE_Y = 1.647 * SCALE, -0.062 * SCALE
SIDEBURN, EAR_Y, NAPE = 1.562 * SCALE, -0.018 * SCALE, 1.505 * SCALE
hair = duplicate(body, "hair")
bm = bmesh.new()
bm.from_mesh(hair.data)
layer = bm.faces.layers.int.get(".sculpt_face_set")
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[layer] in (4, 5) or f.calc_center_median().z < 1.45 * SCALE], context="FACES")
for point, normal in (((0, 0, FOREHEAD), (0, 0, 1)), ((0, TEMPLE_Y, 0), (0, 1, 0)), ((0, 0, SIDEBURN), (0, 0, 1)),
                      ((0, EAR_Y, 0), (0, 1, 0)), ((0, 0, NAPE), (0, 0, 1))):
    bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=point, plane_no=normal)


def is_hair(c):
    return c.z > FOREHEAD or (c.y > TEMPLE_Y and c.z > SIDEBURN) or (c.y > EAR_Y and c.z > NAPE)


bmesh.ops.delete(bm, geom=[f for f in bm.faces if not is_hair(f.calc_center_median())], context="FACES")
bm.normal_update()
edge = [v.co.copy() for v in bm.verts if v.is_boundary]
for v, d in [(v, min((v.co - e).length for e in edge)) for v in bm.verts]:
    v.co += v.normal * (0.0012 + 0.006 * float(ramp(d, 0, 0.035)))
bm.to_mesh(hair.data)
bm.free()
paint(hair, HAIR)

def select(active, *others):
    bpy.ops.object.select_all(action="DESELECT")
    for o in (active, *others):
        o.select_set(True)
    bpy.context.view_layer.objects.active = active


# cópia intacta: dela saem os pesos dos ossos
donor = duplicate(body, "donor")

# Malha leve para celular: no tamanho em que o boneco aparece, os triângulos a menos não fazem falta.
# Vem antes da pintura, para não borrar os traços do rosto.
for o, ratio in ((body, 0.42), (hair, 0.4), *((e, 0.25) for e in eyes)):
    m = o.modifiers.new("leve", "DECIMATE")
    m.ratio = ratio
    if o is body:  # sobrancelhas, olhos, boca e as bordas sob o calção ficam com a malha inteira
        vg = o.vertex_groups.new(name="leve")
        for v in me.vertices:
            x, y, z = v.co / SCALE
            face = y < -0.075 and abs(x) < 0.066 and (1.48 < z < 1.525 or 1.55 < z < 1.625)
            vg.add([v.index], 0 if face or 0.92 < v.co.z < 1.07 or HEM_Z + 0.05 < v.co.z < HEM_Z + 0.13 else 1, "REPLACE")
        m.vertex_group, m.vertex_group_factor = "leve", 10
    select(o)
    bpy.ops.object.modifier_apply(modifier=m.name)
me = body.data
body.vertex_groups.clear()

# pele, com lábios e sobrancelhas pintados (a malha é refinada ali para o traço sair limpo)
bm = bmesh.new()
bm.from_mesh(me)
for lo, hi, cuts in ((1.586, 1.606, 2), (1.492, 1.518, 1)):
    zone = [f for f in bm.faces if f.calc_center_median().y < -0.085 * SCALE and lo < f.calc_center_median().z / SCALE < hi
            and abs(f.calc_center_median().x) < 0.062]
    bmesh.ops.subdivide_edges(bm, edges=list({e for f in zone for e in f.edges}), cuts=cuts, use_grid_fill=True)
bm.to_mesh(me)
bm.free()
u = np.array([v.co[:] for v in me.vertices]) / SCALE
ax, face = np.abs(u[:, 0]), u[:, 1] < -0.08
colors = np.tile(SKIN, (len(u), 1)).astype(float)


def blend(mask, color):
    colors[:] = colors * (1 - mask[:, None]) + np.array(color) * mask[:, None]


t = np.clip((ax - 0.013) / 0.042, 0, 1)
arch = 1.5925 + 0.006 * np.sin(t * np.pi * 0.75)
thick = 0.0042 * (1 - 0.6 * t)
blend(face * ramp(-np.abs(u[:, 2] - arch), -thick - 0.0015, -thick + 0.0015) * ramp(ax, 0.011, 0.016) * ramp(-ax, -0.056, -0.05) * 0.9, HAIR)
lip = np.sqrt(np.clip(1 - (ax / 0.028) ** 2, 0, 1))
blend((u[:, 1] < -0.1) * ramp(0.0105 * lip - np.abs(u[:, 2] - 1.505), -0.001, 0.002) * 0.7, LIPS)
paint(body, colors, FULL)

# pele coberta pelo calção não aparece e atravessaria o tecido: sai
bm = bmesh.new()
bm.from_mesh(me)
hidden = [v for v in bm.verts if HEM_Z + 0.09 < v.co.z < WAIST_Z - 0.045 and abs(v.co.x) < 0.24]
bmesh.ops.delete(bm, geom=hidden, context="VERTS")
bm.normal_update()
for v in bm.verts:  # a pele que sobra entra um pouco sob o cós, para não furar o tecido ao dobrar o quadril
    if abs(v.co.x) < 0.24 and v.co.z > 0.8:
        v.co -= v.normal * 0.012 * float(1 - ramp(v.co.z, WAIST_Z - 0.01, WAIST_Z + 0.025))
bm.to_mesh(me)
bm.free()

for e in eyes:
    p = np.array([v.co[:] for v in e.data.vertices])
    c = (p.min(0) + p.max(0)) / 2
    d = p - c
    ang = np.degrees(np.arccos(np.clip(-d[:, 1] / np.linalg.norm(d, axis=1), -1, 1)))
    colors = np.tile(SCLERA, (len(p), 1)).astype(float)
    colors[ang < 27] = IRIS
    colors[ang < 12] = (0.004, 0.004, 0.004)
    paint(e, colors)

# ───────── ossos ─────────
arm = bpy.data.objects.new("rig", bpy.data.armatures.new("rig"))
bpy.context.scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="EDIT")
UP = Vector((0, 0, 0.1))


def bone(name, a, b, deform=True):
    eb = arm.data.edit_bones.new(name)
    eb.head, eb.tail, eb.use_deform = a, b, deform


bone("pelvis", J["pelvis"], J["chest"])
bone("chest", J["chest"], J["neck"])
bone("neck", J["neck"], J["head"])
bone("head", J["head"], J["head"] + UP)
for side, sx in (("l", 1), ("r", -1)):
    P = {k: Vector((v.x * sx, v.y, v.z)) for k, v in J.items()}
    collar = Vector((0.03 * sx, P["Shoulder"].y - 0.01, P["Shoulder"].z + 0.01))
    mid = (P["Elbow"] + P["Hand"]) / 2
    bone(side + "Collar", collar, P["Shoulder"])
    bone(side + "Shoulder", P["Shoulder"], P["Elbow"])
    bone(side + "Elbow", P["Elbow"], mid)
    bone(side + "Wrist", mid, P["Hand"])
    bone(side + "Hand", P["Hand"], P["HandTip"])
    bone(side + "Hip", P["Hip"], P["Knee"])
    bone(side + "Knee", P["Knee"], P["Foot"])
    bone(side + "Foot", P["Foot"], P["Ball"])
    bone(side + "Ball", P["Ball"], P["Toe"])
    # Sem peso: só guardam pontos de referência para o renderer.
    bone(side + "HandTip", P["HandTip"], P["HandTip"] + UP, False)
    bone(side + "Palm", P["Palm"], P["Palm"] + UP, False)
    bone(side + "Toe", P["Toe"], P["Toe"] + UP, False)
bpy.ops.object.mode_set(mode="OBJECT")

# ───────── pesos ─────────
# Calculados no corpo inteiro (sem o buraco sob o calção) e copiados para cada peça.
select(arm, donor)
bpy.ops.object.parent_set(type="ARMATURE_AUTO")
assert any(g.group for v in donor.data.vertices for g in v.groups), "pesos automáticos falharam"
# A cintura acompanha o quadril, não as coxas: sem isso o cós abre quando o quadril dobra.
vg = donor.vertex_groups
for v in donor.data.vertices:
    keep = 1 - float(ramp(v.co.z, 0.90, 0.99))
    for g in [(g.group, g.weight) for g in v.groups if vg[g.group].name in ("lHip", "rHip")]:
        if keep < 1:
            vg["pelvis"].add([v.index], g[1] * (1 - keep), "ADD")
            vg[g[0]].add([v.index], g[1] * keep, "REPLACE")
for o in (body, shorts):
    m = o.modifiers.new("pesos", "DATA_TRANSFER")
    m.object, m.use_vert_data, m.data_types_verts = donor, True, {"VGROUP_WEIGHTS"}
    m.vert_mapping = "POLYINTERP_NEAREST"
    select(o)
    bpy.ops.object.datalayout_transfer(modifier=m.name)
    bpy.ops.object.modifier_apply(modifier=m.name)
for o in (hair, *eyes):
    o.vertex_groups.clear()
    o.vertex_groups.new(name="head").add(range(len(o.data.vertices)), 1, "REPLACE")
bpy.data.objects.remove(donor)

for o in (body, shorts, hair, *eyes):
    for a in list(o.data.attributes):
        if a.name.startswith(".sculpt"):
            o.data.attributes.remove(a)
    for name in [u.name for u in o.data.uv_layers][1:]:
        o.data.uv_layers.remove(o.data.uv_layers[name])
    o.data.uv_layers[0].name = "UVMap"
    o.data.materials.clear()
    o.data.shade_smooth()
select(body, shorts, hair, *eyes)
bpy.ops.object.join()
human = body
human.name = human.data.name = "human"
mat = bpy.data.materials.new("human")
mat.use_nodes = True
vc = mat.node_tree.nodes.new("ShaderNodeVertexColor")
vc.layer_name = "Color"
bsdf = mat.node_tree.nodes["Principled BSDF"]
bsdf.inputs["Roughness"].default_value = 0.6
mat.node_tree.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
human.data.materials.append(mat)
select(human)
bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)
human.parent = arm
if not any(m.type == "ARMATURE" for m in human.modifiers):
    human.modifiers.new("rig", "ARMATURE").object = arm

select(human, arm)
bpy.ops.export_scene.gltf(
    filepath=OUT, export_format="GLB", use_selection=True, export_animations=False, export_yup=True,
    export_texcoords=True, export_vertex_color="ACTIVE", export_influence_nb=4,
)
print(len(human.data.vertices), "vértices ->", OUT)
