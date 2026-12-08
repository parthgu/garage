"""Build the stand-in car GLB from Blender's public "BMW27" benchmark scene.

Usage (Blender 4.2+ LTS, headless):

    blender -b path/to/bmw27_gpu.blend --factory-startup \
        -P scripts/blender/build_standin.py -- --out public/models/standin/source.glb

What it does
------------
The benchmark car is authored for rendering, not for taking apart: the whole
body is one subdivision-surface mesh, wheels are collection instances, and
left/right halves come from Mirror modifiers. This script turns it into the
structure the app needs (see docs/MODEL.md):

  1. applies every modifier and bakes world transforms,
  2. realises the wheel / brake collection instances (and un-steers the fronts),
  3. splits meshes into *logical parts* (hood, doors, roof, wheels, ...) using
     connected islands, left/right position and a few plane cuts,
  4. names every node `<partId>` or `<partId>__<detail>` so the app's binding
     file can map nodes -> manifest parts with simple prefixes,
  5. replaces all materials with untextured *role* materials (`paint`, `glass`,
     `tire`, ...) - the app owns the actual look,
  6. drops badges/roundels, plate artwork, cameras, lights and the studio floor.

The helper functions (`islands`, `split_by`, `cut_planes`) are deliberately
generic: copy this file as the starting point when a different model needs to
be split into parts.
"""

import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

# --------------------------------------------------------------------------- args

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
OUT = argv[argv.index("--out") + 1] if "--out" in argv else "standin.glb"
BODY_LEVELS = int(argv[argv.index("--body-levels") + 1]) if "--body-levels" in argv else 3

# Source scene axes: nose = -X, up = +Z, so the car's left is -Y and right is +Y.
LEFT, RIGHT = "l", "r"


def side_of(y):
    return LEFT if y < 0 else RIGHT


# ---------------------------------------------------------------------- materials

# source material name -> role (role materials are untextured placeholders)
ROLE_OF = {
    "CarShellNew": "paint",
    "MatteBlack": "trim",
    "BlackPlastic": "trim",
    "Chrome": "chrome",
    "ChromeMatte": "rim",
    "Glass": "glass",
    "HeadlightGlass": "light_glass",
    "HeadLightGlass": "light_emissive_front",
    "HeadLightAngelEye": "light_emissive_front",
    "HeadlightChrome": "light_reflector",
    "HeadlightMatte": "light_housing",
    "Tailight": "light_emissive_rear",
    "TireRubber": "tire",
    "Brake": "disc",
    "Material": "caliper",
    "Interior": "interior",
    "Plate": "trim",
}

_role_materials = {}


def role_material(role):
    if role not in _role_materials:
        m = bpy.data.materials.new(role)
        m.use_nodes = False
        _role_materials[role] = m
    return _role_materials[role]


# ------------------------------------------------------------------------ helpers

depsgraph = bpy.context.evaluated_depsgraph_get()


def set_levels(obj, cap, force=False):
    """Use the authored *render* subdivision level, capped (or force `cap`)."""
    for mod in obj.modifiers:
        if mod.type == "SUBSURF":
            mod.levels = cap if force else min(max(mod.levels, mod.render_levels), cap)


def bake(obj, matrix=None):
    """Evaluated (modifiers applied) copy of obj's mesh, in world space."""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(dg), depsgraph=dg)
    m = matrix if matrix is not None else obj.matrix_world
    mesh.transform(m)
    if m.determinant() < 0:
        mesh.flip_normals()
    # role materials
    roles = [ROLE_OF.get(s.material.name, "trim") if s.material else "trim" for s in obj.material_slots]
    mesh.materials.clear()
    for r in roles or ["trim"]:
        mesh.materials.append(role_material(r))
    # drop UVs / colours: the app's role materials are untextured
    while mesh.uv_layers:
        mesh.uv_layers.remove(mesh.uv_layers[0])
    while mesh.color_attributes:
        mesh.color_attributes.remove(mesh.color_attributes[0])
    return mesh


def islands(bm):
    """Connected components of a bmesh, as lists of faces."""
    bm.faces.ensure_lookup_table()
    seen, out = set(), []
    for f in bm.faces:
        if f.index in seen:
            continue
        stack, comp = [f], []
        seen.add(f.index)
        while stack:
            a = stack.pop()
            comp.append(a)
            for v in a.verts:
                for b in v.link_faces:
                    if b.index not in seen:
                        seen.add(b.index)
                        stack.append(b)
        out.append(comp)
    return out


def bbox(faces):
    cs = [v.co for f in faces for v in f.verts]
    mn = Vector((min(c.x for c in cs), min(c.y for c in cs), min(c.z for c in cs)))
    mx = Vector((max(c.x for c in cs), max(c.y for c in cs), max(c.z for c in cs)))
    return mn, mx


def cut_planes(mesh, planes):
    """Insert edge loops along planes [(point, normal), ...] so later face
    classification produces clean, straight shut lines."""
    bm = bmesh.new()
    bm.from_mesh(mesh)
    for co, no in planes:
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=Vector(co), plane_no=Vector(no), dist=1e-5)
    bm.to_mesh(mesh)
    bm.free()


def split_by(mesh, classify, per_island=False):
    """Split a mesh into {name: mesh}. `classify(centroid, faces_or_face, bbox)`
    returns the output name (or None to drop). With per_island=True whole
    connected islands are classified together."""
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.faces.ensure_lookup_table()
    label = {}
    if per_island:
        for comp in islands(bm):
            mn, mx = bbox(comp)
            name = classify((mn + mx) / 2, comp, (mn, mx))
            for f in comp:
                label[f.index] = name
    else:
        for f in bm.faces:
            label[f.index] = classify(f.calc_center_median(), f, None)
    bm.free()

    out = {}
    for name in sorted({n for n in label.values() if n}):
        part = bmesh.new()
        part.from_mesh(mesh)
        part.faces.ensure_lookup_table()
        drop = [f for f in part.faces if label[f.index] != name]
        bmesh.ops.delete(part, geom=drop, context="FACES")
        m = bpy.data.meshes.new(name)
        part.to_mesh(m)
        part.free()
        for mat in mesh.materials:
            m.materials.append(mat)
        out[name] = m
    return out


outputs = {}  # node name -> [meshes]


def emit(name, mesh):
    outputs.setdefault(name, []).append(mesh)


def emit_lr(prefix, suffix, obj_name, cap=3):
    """Mirrored object -> `<prefix>_l<suffix>` / `<prefix>_r<suffix>`."""
    obj = bpy.data.objects[obj_name]
    set_levels(obj, cap)
    mesh = bake(obj)
    for name, m in split_by(mesh, lambda c, f, b: f"{prefix}_{side_of(c.y)}{suffix}", per_island=True).items():
        emit(name, m)


def emit_whole(name, obj_name, cap=3):
    obj = bpy.data.objects[obj_name]
    set_levels(obj, cap)
    emit(name, bake(obj))


# --------------------------------------------------------------------- the body

shell = bpy.data.objects["carShell"]
set_levels(shell, BODY_LEVELS, force=True)
shell_mesh = bake(shell)

# Shut lines for the one-piece body shell (source units, nose = -X).
DOOR_FRONT_X, DOOR_REAR_X = -0.47, 1.20
BELT_Z = 1.275  # bottom of the side glass
SILL_Z = 0.47  # top of the rocker
ROOF_FRONT_X, ROOF_REAR_X, ROOF_HALF_W, ROOF_Z = 0.27, 2.03, 0.80, 1.80
DECK_FRONT_X, DECK_HALF_W, DECK_Z = 2.93, 0.83, 1.22
FENDER_REAR_X = DOOR_FRONT_X

cut_planes(
    shell_mesh,
    [
        ((DOOR_FRONT_X, 0, 0), (1, 0, 0)),
        ((DOOR_REAR_X, 0, 0), (1, 0, 0)),
        ((0, 0, BELT_Z), (0, 0, 1)),
        ((0, 0, SILL_Z), (0, 0, 1)),
        ((ROOF_FRONT_X, 0, 0), (1, 0, 0)),
        ((ROOF_REAR_X, 0, 0), (1, 0, 0)),
        ((0, ROOF_HALF_W, 0), (0, 1, 0)),
        ((0, -ROOF_HALF_W, 0), (0, 1, 0)),
        ((DECK_FRONT_X, 0, 0), (1, 0, 0)),
        ((0, DECK_HALF_W, 0), (0, 1, 0)),
        ((0, -DECK_HALF_W, 0), (0, 1, 0)),
    ],
)


def classify_shell_island(c, faces, bb):
    mn, mx = bb
    size = mx - mn
    if mx.x < -1.5 and size.y > 1.5:
        return "bumper_front"
    if mn.x > 2.4 and size.y > 1.5 and mn.z < 0.5:
        return "bumper_rear"
    if mx.z < 1.4 and mn.z > 0.9 and mx.x < -0.4 and size.y > 1.5:
        return "hood"
    if size.x < 0.5 and 1.0 < c.z < 1.2 and abs(c.y) > 1.0 and 0.6 < c.x < 1.3:
        return f"door_{side_of(c.y)}__handle"
    if size.x < 0.4 and c.z > 1.25 and abs(c.y) > 0.9 and c.x < 0.2:
        return f"mirror_{side_of(c.y)}__housing"
    if mn.x > 3.0 and mx.z < 1.3 and size.y < 1.6 and size.z < 0.5:
        return "decklid__panel"
    if c.z > 1.75 and size.x < 0.4:
        return "body__antenna"
    return "MAIN"


for name, m in split_by(shell_mesh, classify_shell_island, per_island=True).items():
    if name != "MAIN":
        emit(name, m)
        continue

    def classify_main(c, f, _):
        s = side_of(c.y)
        if c.z > ROOF_Z and ROOF_FRONT_X < c.x < ROOF_REAR_X and abs(c.y) < ROOF_HALF_W:
            return "roof"
        if c.x > DECK_FRONT_X and abs(c.y) < DECK_HALF_W and c.z > DECK_Z:
            return "decklid"
        if DOOR_FRONT_X < c.x < DOOR_REAR_X and abs(c.y) > 0.85 and SILL_Z < c.z < BELT_Z:
            return f"door_{s}"
        if c.x < FENDER_REAR_X and c.z < BELT_Z:
            return f"fender_f{s}"
        return "body"

    for n2, m2 in split_by(m, classify_main).items():
        emit(n2, m2)

# ------------------------------------------------------------- everything else

emit_whole("body__interior", "Interior", cap=2)
emit_whole("body__underbody", "Platform", cap=2)
emit_whole("bumper_rear__vents", "carShell.001")
emit_whole("decklid__plate", "plate")
emit_whole("diffuser", "rearDiffuser")
emit_whole("exhaust", "exhaust")
emit_whole("grille__bars", "kidneyBars")
emit_whole("grille__surround", "kidneyChrome")
emit_whole("grille__intake_centre", "LowerIntake")
emit_whole("grille__intake_sides", "lowerIntake")
emit_lr("taillight", "", "taillight")
emit_lr("gill", "", "MStreak")
emit_lr("mirror", "__glass", "SideMirror")
for src, suffix in [
    ("lightsGlass", "__lens"),
    ("lightsAngelEyes", "__drl"),
    ("lightsBulb", "__bulb"),
    ("lightsInterior", "__housing"),
    ("lightsInterior2", "__housing"),
    ("lightsLid", "__housing"),
    ("lightsOutline", "__housing"),
    ("lightsReflector", "__reflector"),
    ("lightsSeparator", "__housing"),
]:
    emit_lr("headlight", suffix, src, cap=2)

# glass: windscreen / rear screen / side windows are islands of one object
win = bpy.data.objects["Window"]
set_levels(win, 3)


def classify_glass(c, faces, bb):
    mn, mx = bb
    if mx.y - mn.y > 1.0:  # spans the centreline
        return "glass_windshield" if c.x < 1.0 else "glass_rear"
    return f"glass_side_{side_of(c.y)}"


for name, m in split_by(bake(win), classify_glass, per_island=True).items():
    emit(name, m)

# black window / pillar trim: the bits around the mirror travel with the mirror
trim = bpy.data.objects["trimming"]
set_levels(trim, 3)


def classify_trim(c, faces, bb):
    mn, mx = bb
    if mx.x < 0.0 and (mx.x - mn.x) < 0.4:
        return f"mirror_{side_of(c.y)}__base"
    return "body__window_trim"


for name, m in split_by(bake(trim), classify_trim, per_island=True).items():
    emit(name, m)

# wheels + brakes are collection instances: realise them
CORNER = {"1": "fr", "2": "fl", "3": "rl", "4": "rr"}
for n, corner in CORNER.items():
    for empty_name, table in (
        (f"Tire{n}", {"TireRubber": ("wheel", "__tire", 0), "TireRim": ("wheel", "__rim", 1), "TireBolts": ("wheel", "__rim", 1)}),
        (f"Brake{n}", {"brakeAssembly": ("brake", "__disc", 2), "Cube": ("brake", "__caliper", 2)}),
    ):
        empty = bpy.data.objects[empty_name]
        coll = empty.instance_collection
        loc, _rot, scale = empty.matrix_world.decompose()
        # The source file steers the front wheels and (a known bug in BMW27_2)
        # mounts the front-right wheel inside out. Rebuild every corner from the
        # collection as authored (outer face towards -Y = the car's left) and
        # mirror it across the car for the right-hand side.
        flip = -1.0 if loc.y > 0 else 1.0
        base = (
            Matrix.Translation(loc)
            @ Matrix.Diagonal((1.0, flip * abs(scale.y), 1.0, 1.0))
            @ Matrix.Translation(-Vector(coll.instance_offset))
        )
        for src, (part, suffix, cap) in table.items():
            obj = bpy.data.objects[src]
            set_levels(obj, cap)
            emit(f"{part}_{corner}{suffix}", bake(obj, base @ obj.matrix_world))

# ------------------------------------------------------------------------- export

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

root = bpy.data.objects.new("car", None)
bpy.context.scene.collection.objects.link(root)

total = 0
for name in sorted(outputs):
    meshes = outputs[name]
    objs = []
    for i, mesh in enumerate(meshes):
        o = bpy.data.objects.new(name if i == 0 else f"{name}.tmp{i}", mesh)
        bpy.context.scene.collection.objects.link(o)
        objs.append(o)
    if len(objs) > 1:
        with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs):
            bpy.ops.object.join()
    obj = objs[0]
    obj.name = name
    obj.data.name = name
    obj.parent = root
    for p in obj.data.polygons:
        p.use_smooth = True
    tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    total += tris
    print(f"PART {name:28s} tris={tris:7d} mats={[m.name for m in obj.data.materials]}")
print(f"TOTAL tris={total}")

bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format="GLB",
    use_selection=True,
    export_apply=False,
    export_yup=True,
    export_texcoords=False,
    export_normals=True,
    export_tangents=False,
    export_materials="EXPORT",
    export_cameras=False,
    export_lights=False,
    export_animations=False,
    export_skins=False,
    export_morph=False,
    export_extras=False,
)
print("WROTE", OUT)
