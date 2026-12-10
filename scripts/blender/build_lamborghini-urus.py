"""Build the Lamborghini Urus GLB from the Sketchfab download.

Source: "Urus Absolut™️" by SDC PERFORMANCE™️, CC-BY-NC-4.0
        https://sketchfab.com/3d-models/urus-absoluttm-914bbca2f7f54783a00062a695bae0ea
        (download the glTF, unzip to public/models/local/lamborghini-urus/source/ - git-ignored)

Usage (Blender 4.2+, also runs on 5.x; headless):

    blender -b --factory-startup -P scripts/blender/build_lamborghini-urus.py -- \
        --src public/models/local/lamborghini-urus/source/scene.gltf --out /tmp/urus-source.glb

normally via scripts/build-lamborghini-urus.sh (see docs/MODEL.md).

What it does
------------
Copied from build_bmw-m3-gtr-e46.py (classify connected islands by position and
material). This download is organised by *object and material*: Sketchfab split
every Blender object into one node per material, so the node name says which
object a piece came from ("yellow" = the painted shell, "gloss_black_004" = the
side skirts, "<Wheel.001" = the front axle's wheels and brakes) and the material
says what the piece is. The paint material ("Material") is also used by the tyres'
neighbours and some trim, so the *node* decides, not the material. Most panels
(front bumper, fenders, four doors, tailgate) are already separate islands of
the painted shell. So this script:

  1. imports the glTF, bakes every mesh into world space (flattening the
     Sketchfab wrapper nodes), and drops the studio prop (a transparent ground
     plane with the uploader's logo),
  2. classifies every connected island into a part by its node, material and
     where it sits (`classify`), splitting left/right and front/rear,
  3. gives every piece a *role* material (`paint`, `carbon`, `glass`, `rim`, ...)
     that the app shades itself. The badges, plates, the tailgate lettering and the
     amber indicators keep their original materials (`keep_*`),
  4. joins pieces into one node per part + material, named `<part>__<material>`
     (the naming convention the app binds by, so no part map is needed).

Every source material is double-sided, so the binding sets `doubleSided` instead
of this script adding back faces.

Coordinates below are the model's own units after import (Blender, Z up), about
metres at 0.97 scale: the nose points to -Y, the car's right-hand side is -X.
Front axle at y = -1.565, rear axle at y = +1.36, wheel centres at z = -0.37,
the ground at z = -0.74.
"""

import sys
from collections import defaultdict

import bmesh
import bpy

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


SRC = arg("--src")
OUT = arg("--out", "urus-source.glb")
if not SRC:
    raise SystemExit("usage: blender -b -P build_lamborghini-urus.py -- --src scene.gltf --out out.glb")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

# ------------------------------------------------------------------- materials

# Every source material is known; an unknown one (a different revision of the
# upload) is reported instead of passing silently.
KNOWN = {
    "Material", "material", "Black_metal", "BlackPaint", "BreakDiscs", "BreakDiscs_1", "BreaksRedPaint",
    "CRBN_JANTE.005", "CRBN_JANTE.009", "Default_Material", "Fond", "glass", "GreyElements", "Light",
    "Light_RED", "Material.001", "Material.003", "Material.004", "Material.005", "Material.006",
    "Material.007", "Material.008", "Material.045", "Material.053", "Material.054", "Material.071",
    "Material.072", "Material.081", "Material.082", "material_13", "material_31", "plaquette_de_frein.015",
    "SDC.002", "SDC.003", "visse.015", "Vitres",
}  # fmt: skip
unknown = [m.name for m in bpy.data.materials if m.name not in KNOWN]
if unknown:
    print("UNKNOWN MATERIALS:", ", ".join(unknown))

SOURCE_NAME = {}
for _m in list(bpy.data.materials):
    SOURCE_NAME[_m] = _m.name
    # rename the source materials out of the way: role materials must own their names exactly
    _m.name = f"src_{_m.name}"

_roles = {}


def role_material(role):
    if role not in _roles:
        m = bpy.data.materials.new(role)
        _roles[role] = m
    return _roles[role]


# ------------------------------------------------------------------ geometry

FRONT_AXLE, REAR_AXLE = -1.565, 1.36
TAIL_SPLIT_X = 0.65  # inboard of this, the taillights are on the tailgate


def side(x):
    """The car's own left/right: its right-hand side is -X."""
    return "r" if x < 0 else "l"


def tail(x):
    return "decklid" if abs(x) < TAIL_SPLIT_X else f"taillight_{side(x)}"


def classify(node, mat, c, mn, mx, nfaces):
    """(part, role) for one island. node = the source node name, mat = its source
    material, c = bbox centre, mn/mx = bbox corners. A role of None keeps the
    source material; a part of None drops the island."""
    x, y, z = c
    ax, s = abs(x), side(x)
    wide = mn[0] < 0 < mx[0] and mx[0] - mn[0] > 0.5  # spans the centreline
    carbon = mat == "material"  # the carbon-weave texture ("CRB" in node names)

    # ---- wheels and brakes: one node per axle and material, both sides in it ------
    if node.startswith(("<Wheel.001", "<Wheel.002")):
        corner = ("f" if node.startswith("<Wheel.001") else "r") + s
        if mat in ("Material.072", "Material.071"):
            return f"wheel_{corner}", "tire"  # tread, sidewall (generic printed sidewall texture)
        if mat in ("plaquette_de_frein.015", "visse.015"):
            return f"brake_{corner}", "disc"  # the disc (two faces) and its bell and bolts
        if mat in ("CRBN_JANTE.009", "Material.081", "Material.082"):
            return f"brake_{corner}", "caliper"
        if mat == "Material" and ax < 0.93:
            return f"brake_{corner}", "caliper"  # the caliper body, inboard of the spokes
        return f"wheel_{corner}", "rim"  # spokes, barrel, centre cap, the uploader's logo

    if node.startswith("<Wheel.006"):
        return None, None  # transparent ground plane with the uploader's logo (studio prop)
    if node.startswith("<Wheel.003"):
        return "bumper_front", None  # the uploader's logo where the Lamborghini shield sits
    if node.startswith(("<Wheel.004", "<Wheel.005")):
        return "body", None  # the uploader's logo on the C-pillars

    # ---- plates, lettering --------------------------------------------------------
    if node.startswith("Cube.004"):
        return "decklid", None  # rear plate ("SDC PERFORMANCE DUBAI")
    if node.startswith("Cube.005"):
        return "bumper_front", None  # front plate
    if node.startswith("wheels3.002"):
        return "decklid", None  # "Lamborghini" lettering across the tailgate

    # ---- painted shell -------------------------------------------------------------
    if node.startswith("yellow_Material"):
        if mx[1] > 2.0 and mn[1] < -1.0:
            return "body", "paint"  # body side: pillars, roof rail, rear quarter
        if y < -1.8:
            return "bumper_front", "paint"
        if ax > 0.7 and mn[1] > -2.15 and mx[1] < -0.9:
            return f"fender_f{s}", "paint"
        if ax > 0.75 and mn[1] > -1.06 and mx[1] < 0.15:
            return f"door_f{s}", "paint"
        if ax > 0.75 and mn[1] > 0.0 and mx[1] < 1.25:
            return f"door_r{s}", "paint"
        if y > 1.3 and ax < 0.7:
            return "decklid", "paint"  # tailgate panels and its roof spoiler
        return "body", "paint"
    if node.startswith("yellow_CRB"):
        if ax > 0.85 and mx[1] - mn[1] < 0.3 and 0.05 < z < 0.3:
            return (f"door_f{s}" if y < 0.4 else f"door_r{s}"), "carbon"  # door handles
        if y > 1.3:
            return "decklid", "carbon"  # roof spoiler, tailgate lip
        if y < -1.8:
            return "bumper_front", "carbon"  # lip and splitter
        return "body", "carbon"
    if node.startswith("yellow.001"):
        return "bumper_front", "carbon"
    if node.startswith("yellow.002"):  # roof rails, one object in three materials
        return "roof", {"material": "carbon", "Black_metal": "trim"}.get(mat, "paint")
    if node.startswith("yellow.003"):
        return "hood", "carbon"
    if node.startswith("yellow.004"):
        return "roof", "carbon"
    if node.startswith("yellow.005"):
        return "bumper_rear", "paint"

    # ---- carbon kit and black trim --------------------------------------------------
    if node.startswith("gloss_black_001"):
        return "decklid", "carbon"  # the band between the taillights
    if node.startswith("gloss_black_002"):  # wheel-arch flares
        return (f"fender_f{s}" if y < 0 else "body"), "carbon"
    if node.startswith("gloss_black_003"):  # vent behind the front wheel
        return f"fender_f{s}", ("carbon" if carbon else "trim")
    if node.startswith(("gloss_black_004", "silver_002")):
        return f"skirt_{s}", "carbon"
    if node.startswith("gloss_black_005"):
        return "diffuser", "carbon"
    if node.startswith("gloss_black_007"):
        return "body", "carbon"  # B-pillar
    if node.startswith("gloss_black_008"):  # mirrors and the window-line trim
        if carbon:
            return f"mirror_{s}", "carbon"
        if mat == "Material.005":
            return f"mirror_{s}", "chrome"  # mirror glass
        if ax > 0.75 and mn[1] > -0.95 and mx[1] < -0.55 and mn[2] > 0.3:
            return f"mirror_{s}", "trim"
        if mx[1] - mn[1] < 1.2 and mx[2] < 0.45:  # belt-line strips, one per door
            return (f"door_f{s}" if y < 0.12 else f"door_r{s}"), "trim"
        return "body", "trim"  # window surround (spans both doors)
    if node.startswith("gloss_black_Black"):
        if wide:
            return "grille", "trim"  # grille surround
        return "bumper_front", "trim"  # intake surrounds
    if node.startswith("Circle"):
        return "grille", "trim"  # honeycomb mesh across the grille and both intakes
    if node.startswith("Cube.001"):
        return "wing", "carbon"
    if node.startswith("Cube.002"):
        return "body", "carbon"
    if node.startswith(("Cube.003", "Cube_")):
        return "bumper_front", ("carbon" if carbon else "trim")  # intake blades, canards
    if node.startswith("matt_black_001"):
        return "bumper_rear", "trim"  # mesh in the rear bumper
    if node.startswith("matt_black_CRB"):
        return "bumper_rear", "carbon"  # rear bumper side vents
    if node.startswith("matt_black_Fond"):
        return "body", "interior"  # blackout behind the glass, underbody, arch liners
    if node.startswith(("silver_CRB", "silver_Material")):
        return "diffuser", "carbon"  # diffuser and its fins
    if node.startswith("silver_Black"):
        if 0.18 < ax < 0.33:
            return "exhaust", "chrome"
        return "bumper_rear", "trim"
    if node.startswith("silver_003"):
        return "bumper_rear", "light_housing"  # rear reflectors
    if node.startswith("glass_005"):
        return "bumper_rear", "light_glass"
    if node.startswith("Sous.001"):
        return "exhaust", "chrome"  # the four tailpipes

    # ---- glass ------------------------------------------------------------------------
    if node.startswith("glass_003"):
        if wide:
            return ("glass_windshield" if y < 0 else "glass_rear"), "glass"
        if y < 0.12:
            return f"door_f{s}", "glass"
        if mn[1] < 0.5:
            return f"door_r{s}", "glass"
        return "body", "glass"  # fixed quarter glass
    if node.startswith("glass_002") or node.startswith("lights_Hub"):
        return f"mirror_{s}", (None if mat == "material_13" else "light_glass")  # indicator in the mirror
    if node.startswith("glass.001"):  # lamp lenses
        return (f"headlight_{s}" if y < 0 else tail(x)), "light_glass"

    # ---- lamps ---------------------------------------------------------------------------
    if node.startswith("lights"):
        part = f"headlight_{s}" if y < 0 else tail(x)
        role = {
            "Light": "light_emissive_front",
            "Default_Material": "light_emissive_front",
            "Light_RED": "light_emissive_rear",
            "Material.004": "light_housing",
            "BlackPaint": "light_housing",
            "BreakDiscs_1": "light_housing",
            "Material.006": "light_reflector",
            "BreakDiscs": "light_emissive_front" if y < 0 else "light_reflector",
            "material_13": None,  # amber indicators keep their colour
        }.get(mat, "light_housing")
        return part, role

    return "UNCLASSIFIED", "trim"


# ------------------------------------------------------------------ processing

EPS = 0.0005


def islands_of(mesh):
    """Label every polygon with an island id. Edges are matched by position, so
    vertices duplicated along UV/normal seams still connect - without welding."""
    key = [(round(v.co.x / EPS), round(v.co.y / EPS), round(v.co.z / EPS)) for v in mesh.vertices]
    parent = list(range(len(mesh.polygons)))

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a

    owner = {}
    for poly in mesh.polygons:
        vs = poly.vertices
        n = len(vs)
        for i in range(n):
            a, b = key[vs[i]], key[vs[(i + 1) % n]]
            e = (a, b) if a <= b else (b, a)
            other = owner.setdefault(e, poly.index)
            if other != poly.index:
                ra, rb = find(poly.index), find(other)
                if ra != rb:
                    parent[ra] = rb
    return [find(i) for i in range(len(mesh.polygons))]


# kinds of kept artwork, by source material: the exported material name
KEEP = {
    "Material.045": "keep_badge",  # the uploader's logo
    "material_31": "keep_plate",
    "Material": "keep_lettering",  # the tailgate's "Lamborghini" script (untextured)
    "material_13": "keep_light",  # amber indicators
}

pieces = defaultdict(list)  # node name -> [objects]
report = defaultdict(int)
dropped = 0
unclassified = []

sources = [o for o in bpy.data.objects if o.type == "MESH"]
for src in sources:
    material = src.material_slots[0].material
    mat = SOURCE_NAME[material]

    mesh = src.data.copy()
    mesh.transform(src.matrix_world)
    if src.matrix_world.determinant() < 0:
        mesh.flip_normals()

    label = islands_of(mesh)
    groups = defaultdict(list)
    for i, root in enumerate(label):
        groups[root].append(i)

    face_key = [None] * len(mesh.polygons)
    for faces in groups.values():
        xs, ys, zs = [], [], []
        for f in faces:
            for vi in mesh.polygons[f].vertices:
                co = mesh.vertices[vi].co
                xs.append(co.x)
                ys.append(co.y)
                zs.append(co.z)
        mn = (min(xs), min(ys), min(zs))
        mx = (max(xs), max(ys), max(zs))
        c = tuple((a + b) / 2 for a, b in zip(mn, mx))
        part, role = classify(src.name, mat, c, mn, mx, len(faces))
        if part == "UNCLASSIFIED":
            unclassified.append(f"{src.name} faces={len(faces)} c=({c[0]:.2f},{c[1]:.2f},{c[2]:.2f})")
            part = "body"
        for f in faces:
            face_key[f] = (part, role)

    for part, role in sorted(set(face_key), key=str):
        n_faces = sum(1 for k in face_key if k == (part, role))
        if part is None:
            dropped += n_faces
            continue
        matname = role if role else KEEP.get(mat, f"keep_{mat}")
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bm.faces.ensure_lookup_table()
        drop = [f for f in bm.faces if face_key[f.index] != (part, role)]
        bmesh.ops.delete(bm, geom=drop, context="FACES")
        piece = bpy.data.meshes.new(f"{part}__{matname}")
        bm.to_mesh(piece)
        bm.free()
        piece.materials.clear()
        if role:
            piece.materials.append(role_material(role))
            # role materials are untextured: drop UVs and colours to save space
            while piece.uv_layers:
                piece.uv_layers.remove(piece.uv_layers[0])
            while piece.color_attributes:
                piece.color_attributes.remove(piece.color_attributes[0])
        else:
            piece.materials.append(material)
        obj = bpy.data.objects.new(piece.name, piece)
        bpy.context.scene.collection.objects.link(obj)
        pieces[f"{part}__{matname}"].append(obj)
        report[f"{part}__{matname}"] += sum(len(p.vertices) - 2 for p in piece.polygons)

# ------------------------------------------------------------------ materials out

for m in list(bpy.data.materials):
    if m.name.startswith("src_"):
        src_name = m.name[4:]
        m.name = f"{KEEP.get(src_name, f'keep_{src_name}')}"

# ---------------------------------------------------------------------- export

keep_objs = {o for objs in pieces.values() for o in objs}
for o in list(bpy.data.objects):
    if o not in keep_objs:
        bpy.data.objects.remove(o, do_unlink=True)

root = bpy.data.objects.new("car", None)
bpy.context.scene.collection.objects.link(root)

# Decimated here rather than in optimize-model.mjs: the wheels are 1.15M triangles
# made of thousands of small open islands (each tread block, each rim spoke, each
# grille cell is its own mesh), and the optimiser locks island borders, so it
# cannot get below ~25k triangles a rim. Blender's collapse decimation can. Custom
# normals are dropped on these pieces and rebuilt from a sharp-edge angle.
DECIMATE = [
    ("wheel_*__rim", 0.1),
    ("wheel_*__tire", 0.08),
    ("brake_*__disc", 0.25),
    ("brake_*__caliper", 0.35),
]


def decimate_ratio(name):
    import fnmatch

    return next((r for pat, r in DECIMATE if fnmatch.fnmatch(name, pat)), None)


def decimate(obj, ratio):
    mod = obj.modifiers.new("decimate", "DECIMATE")
    mod.ratio = ratio
    mod.use_collapse_triangulate = True
    depsgraph = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph))
    obj.modifiers.remove(mod)
    old = obj.data
    obj.data = mesh
    bpy.data.meshes.remove(old)
    with bpy.context.temp_override(object=obj, active_object=obj, selected_editable_objects=[obj]):
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    mesh.set_sharp_from_angle(angle=0.61)  # 35 degrees
    return sum(len(p.vertices) - 2 for p in mesh.polygons)


for name in sorted(pieces):
    objs = pieces[name]
    if len(objs) > 1:
        with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs):
            bpy.ops.object.join()
    obj = objs[0]
    ratio = decimate_ratio(name)
    if ratio:
        before = report[name]
        report[name] = decimate(obj, ratio)
        print(f"DECIMATED {name} {before} -> {report[name]}")
    obj.name = name
    obj.data.name = name
    obj.parent = root
    print(f"PART {name:40s} tris={report[name]:7d}")
for u in unclassified:
    print("UNCLASSIFIED", u)
print(f"TOTAL tris={sum(report.values())} nodes={len(pieces)} dropped={dropped}")

bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format="GLB",
    use_selection=True,
    export_apply=False,
    export_yup=True,
    export_texcoords=True,
    export_normals=True,
    export_tangents=False,
    export_materials="EXPORT",
    export_image_format="AUTO",
    export_cameras=False,
    export_lights=False,
    export_animations=False,
    export_skins=False,
    export_morph=False,
    export_extras=False,
)
print("WROTE", OUT)
