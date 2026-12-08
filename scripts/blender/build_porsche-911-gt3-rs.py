"""Build the Porsche 911 GT3 RS (992) GLB from the Sketchfab download.

Source: "Porsche GT3 RS" by Black Snow, CC-BY-4.0
        https://sketchfab.com/3d-models/porsche-gt3-rs-e738eae819c34d19a31dd066c45e0f3d
        (download the glTF, unzip to public/models/local/porsche-911-gt3-rs/ - git-ignored)

Usage (Blender 4.2+ LTS, headless):

    blender -b --factory-startup -P scripts/blender/build_porsche-911-gt3-rs.py -- \
        --src public/models/local/porsche-911-gt3-rs/scene.gltf --out /tmp/gt3rs-source.glb

then `scripts/optimize-model.mjs` (scripts/build-porsche-911-gt3-rs.sh does both).

What it does
------------
Unlike the M4 download (one mesh per material), this one is already organised
by *part*: every mesh hangs under a group node named after what it is
(`TwiXeR_992_gt3rs_door_L`, `..._gt3rs_carbon_hood`, `..._gt3rs_carbon_Wing`,
`..._headlight_R_led`, `amdb11_brakedisc_FR.003`, ...) and carries a single
material. So this script mostly *renames*:

  1. imports the glTF and bakes every mesh into world space (which flattens
     the Sketchfab_model / GT3 RS.fbx / RootNode wrappers),
  2. drops the duplicate *variant* meshes the source carries for the same
     place (chrome vs. "antichrome" trims and tailpipes, dash with and
     without a clock, two tachometer needles, two sets of half-shafts, two
     copies of the rear PORSCHE lettering, ...) and the inner glass layers,
  3. maps each mesh to a manifest part from its group name (wheels and brakes
     by position, since their group names do not say which corner), and to a
     *role* material from its source material. The app shades roles itself,
     which is what gives the car its black finish. The crest on the front lid and
     the PORSCHE lettering on the tail keep their original materials
     (`keep_*`),
  4. splits two meshes face by face: the rear bumper's black plastic into
     bumper / diffuser, and a lettering duplicate out of a rear-bumper mesh,
  5. joins everything into one node per part + material, named
     `<part>__<material>` - the naming convention the app binds by, so the
     binding needs no part map.

Coordinates below are the model's own after import (Blender, Z up, metres):
the nose points to -Y, the car's LEFT-hand side is +X (the `_L` parts are at
+X), the tyres touch z = -0.08 and the car is 4.57 m long.
"""

import re
import sys
from collections import defaultdict

import bmesh
import bpy

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


SRC = arg("--src")
OUT = arg("--out", "gt3rs-source.glb")
if not SRC:
    raise SystemExit("usage: blender -b -P build_porsche-911-gt3-rs.py -- --src scene.gltf --out out.glb")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

# Source materials are renamed out of the way first, so that a role material can
# own its role name exactly (Blender would otherwise call ours "glass.001").
SOURCE_NAME = {}
for _m in list(bpy.data.materials):
    SOURCE_NAME[_m] = _m.name
    _m.name = f"src_{_m.name}"

_roles = {}


def role_material(role):
    if role not in _roles:
        m = bpy.data.materials.new(role)
        m.use_nodes = False
        _roles[role] = m
    return _roles[role]


# ----------------------------------------------------------------------- helpers


def group_of(obj):
    """The part group a mesh hangs under, without the author prefix."""
    p = obj.parent
    name = p.name if p else obj.name
    return re.sub(r"^TwiXeR_992_", "", name)


def side(x):
    """The car's own left/right: its left-hand side is +X."""
    return "l" if x > 0 else "r"


def corner(c):
    return ("f" if c.y < 0 else "r") + side(c.x)


# Variant meshes: the source holds two versions of these in the same place. Keep one.
DROP_GROUPS = [
    r"^door_[LR]_antichrome_end$",  # == door_*_chrome_end
    r"^exhausttip_3_antichrome$",  # == exhausttip_3_chrome
    r"^dash_clock$",  # dash with the stopwatch; dash_noclock is the same dash without it (16k triangles saved)
    r"^needle_tacho$",  # == needle_tacho_9000
    r"^halfshaft_e_[FR]$",  # == halfshaft_[FR]
    r"^muffler_custom$",  # alternative silencer
    r"^chrome_dash_accessories$",  # == black_dash_accessories
]
DROP_MATERIALS = [
    r"^TwiXeR_992_glass_int",  # inner layer of every window: a second transparent shell
    r"^TwiXeR_992_symbols_1\.003_0$",  # fully transparent decal
]

# Interior materials: the cabin is scenery (visible through the glass), one role.
INTERIOR = re.compile(
    r"leather|stitch|fabric|carpet|plastic_textured|seat|speakers|gauges|gps|dash_clock|Interior|int_chrome|"
    r"rubbertrim|ID0\d|symbols|plastic_lgl|plastic\.004|plastic_1\.|plastic_2\.|plastic\.002|headlight_1\.001_2"
)

ENGINE = {"engine", "exhaust_TT", "exhaust", "heatshield", "intake_TT", "muffler", "transaxle"}
CHASSIS = re.compile(
    r"^(brakelines|bumperbar_[FR]|coilover_\w+|coolantlines|diff_F|driveshaft|fuellines|fueltank|halfshaft_[FR]|hub_[FR]|"
    r"lowerarm_[FR]|pushrod\w*|radiator|radiators_small|steeringbox|subframe_[FR]|swaybar_[FR]|tierod_F|trailingarm_R|"
    r"underbody_gt3rs|upperarm_[FR])$"
)
CABIN = re.compile(
    r"^(black_dash_accessories|brakepedal|clutchpedal|gaspedal|dash_9000|dash_noclock|gauges_screen|needle_tacho_9000|"
    r"seat_F[LR]|seats_R|shifter_\w+|signalstalk|steer_3|doorpanel_[LR]_antichrome)$"
)


def classify(group, mat, c, mn, mx):
    """(part, role) for one source mesh. role None keeps the source material.
    part "SPLIT:<how>" asks for a face-by-face split (see split_faces).
    part None drops the mesh."""
    s = side(c.x)

    # ---- wheels, tyres, brakes (group names do not say which corner) -------------
    if group.startswith("Object_4"):
        return f"wheel_{corner(c)}", "tire"
    if group.startswith("gt3rs_style_1_chrome_wheels"):
        return f"wheel_{corner(c)}", "rim"  # rim + centre-lock nut
    if group.startswith("amdb11_brakedisc"):
        if "caliper" in mat:
            return f"brake_{corner(c)}", "caliper"
        return f"brake_{corner(c)}", "disc"  # disc, bell and hub

    # ---- cabin, chassis, engine -----------------------------------------------------
    if CABIN.match(group):
        if group.startswith("doorpanel_"):
            return f"door_{group[10].lower()}", "interior"  # door card moves with the door
        return "body", "interior"
    if CHASSIS.match(group):
        if group == "radiator":
            return "radiator", "trim"  # the single central radiator, under the front lid
        return "body", "trim"
    if group in ENGINE:
        if group == "muffler":
            return "exhaust", "trim"
        return "engine", "trim"

    # ---- front ------------------------------------------------------------------------
    if group == "gt3rs_carbon_hood":
        if mat.endswith("headlight_1.001_0"):
            return "hood", None  # the Porsche crest
        if "carPaint" in mat:
            return "hood", "paint"
        if "carbon" in mat:
            return "hood", "carbon"
        return "hood", "trim"  # outlet vanes and mesh
    if group == "gt3rs_bumper_F":
        if "carPaint" in mat:
            return "bumper_front", "paint"
        if "glass" in mat:
            return "bumper_front", "light_glass"
        if mat.endswith("headlight_1.001"):
            return "bumper_front", "light_emissive_front"  # indicator strips
        return "bumper_front", "trim"
    m = re.match(r"^headlight(glass)?_([LR])_led$", group)
    if m:
        part = f"headlight_{m.group(2).lower()}"
        if "glass" in mat:
            return part, "light_glass"
        if "headlight_high" in mat or mat.endswith("headlight_1.001"):
            return part, "light_emissive_front"
        if "plastic_smooth" in mat:
            return part, "light_reflector"
        return part, "light_housing"
    m = re.match(r"^gt3rs_fender_([LR])$", group)
    if m:
        part = f"fender_f{m.group(1).lower()}"
        return part, ("paint" if "carPaint" in mat else "trim")  # louvres are trim

    # ---- sides -------------------------------------------------------------------------
    m = re.match(r"^gt3rs_door_([LR])$", group)
    if m:
        part = f"door_{m.group(1).lower()}"
        if "carPaint" in mat:
            return part, "paint"
        if mat.endswith("headlight_1.001_1"):
            return part, "carbon"
        return part, "trim"
    m = re.match(r"^door_([LR])_chrome_end$", group)
    if m:
        return f"door_{m.group(1).lower()}", "chrome"  # window-line trim on the door
    m = re.match(r"^(doorglass|quarterglass)_([LR])(_tint)?$", group)
    if m:
        return f"glass_side_{m.group(2).lower()}", "glass"
    if group == "windshield":
        return "glass_windshield", "glass"
    if group == "backlight_tint":
        return "glass_rear", "glass"
    m = re.match(r"^mirror_([LR])$", group)
    if m:
        part = f"mirror_{m.group(1).lower()}"
        if "carPaint" in mat:
            return part, "paint"
        if mat.endswith("headlight_1.001"):
            return part, "chrome"  # mirror glass
        return part, "trim"
    m = re.match(r"^gt3rs_sideskirts_([LR])$", group)
    if m:
        return f"skirt_{m.group(1).lower()}", "trim"

    # ---- top ---------------------------------------------------------------------------
    if group == "gt3rs_carbon_roof":
        return "roof", ("carbon" if "carbon" in mat else "trim")  # trim = the two roof fins

    # ---- rear --------------------------------------------------------------------------
    if group in ("gt3rs_carbon_Wing", "gt3rs_left_leg", "gt3rs_right_leg"):
        return "wing", ("chrome" if mat.endswith("headlight_1.001") else "carbon")
    if group == "gt3rs_tailgate":
        if "glass" in mat:
            return "decklid", "light_glass"
        if "symbols" in mat:
            # a plaque in the middle of the louvres, mapped onto the dashboard-icon atlas;
            # lit up it reads as a big red block, so it stays dark
            return "decklid", "light_housing"
        return "decklid", "trim"  # louvred engine lid
    if group == "gt3rs_spoiler":
        return "decklid", "paint"  # painted surround of the engine lid
    if group == "body.002":
        return "decklid", "trim"  # mesh under the louvres
    if group in ("fascia_mid", "fascia_glass"):
        if "brakelight" in mat or "taillight_running" in mat:
            return "taillight", "light_emissive_rear"
        if "glass" in mat or "antichrome.002" in mat:
            return "taillight", "light_glass"
        if "chrome" in mat:
            return "taillight", "chrome"
        return "taillight", "light_housing"
    if group == "gt3rs_bumper_R":
        if "carPaint" in mat:
            return "bumper_rear", "paint"
        if mat.endswith("antichrome.001"):
            return "taillight", None  # the PORSCHE lettering on the light strip
        if mat.endswith("headlight_1.001"):
            return "SPLIT:rear_badge", "trim"  # a second copy of the lettering + some trim
        if "plastic_mgl" in mat:
            return "SPLIT:rear_plastic", "trim"
        if "glass" in mat:
            return "bumper_rear", "light_glass"
        if "red" in mat:
            return "bumper_rear", "light_emissive_rear"  # rear fog / reverse lamps
        return "bumper_rear", "trim"
    if group.startswith("exhausttip_3_chrome"):
        return "exhaust", "chrome"

    # ---- the shell -------------------------------------------------------------------
    if group in ("body_gt3rs", "body.005", "body_chrome_end"):
        if "carPaint.003" in mat:
            return "body", "paint"
        if "carPaint.008" in mat:
            return "body", "trim"  # black-painted window surround
        if group == "body_chrome_end":
            return "body", "chrome"
        if mat.endswith("headlight_1.001_1"):
            return "body", "carbon"  # rear-quarter intakes, cowl panels
        if "blackGlass" in mat:
            return "body", "trim"  # cowl
        if mn.z > 0.6 and mx.z > 1.0 and "plastic_mgl" in mat:
            return "body", "trim"
        if INTERIOR.search(mat) or mat.endswith("headlight_1.001") or "carpet" in mat:
            return "body", "interior"
        return "body", "trim"

    print(f"UNCLASSIFIED {group} {mat}")
    return "body", "trim"


def split_faces(how, c):
    if how == "rear_plastic":
        # lower valance with the fins = diffuser; the rest (bumper sides, blades) = bumper
        return "diffuser" if c.z < 0.3 and abs(c.x) < 0.8 else "bumper_rear"
    if how == "rear_badge":
        return None if c.z > 0.68 else "bumper_rear"  # drop the duplicate lettering band
    return "body"


# ------------------------------------------------------------------ processing

pieces = defaultdict(list)  # node name -> [objects]
report = defaultdict(int)
dropped = 0
keep_names = {}

sources = [o for o in bpy.data.objects if o.type == "MESH"]
for src in sources:
    group = group_of(src)
    material = src.material_slots[0].material if src.material_slots else None
    mat = SOURCE_NAME.get(material, "")
    if any(re.search(p, group) for p in DROP_GROUPS) or any(re.search(p, mat) for p in DROP_MATERIALS):
        dropped += sum(len(p.vertices) - 2 for p in src.data.polygons)
        continue

    mesh = src.data.copy()
    mesh.transform(src.matrix_world)
    if src.matrix_world.determinant() < 0:
        mesh.flip_normals()
    if not mesh.polygons:
        continue

    xs = [v.co.x for v in mesh.vertices]
    ys = [v.co.y for v in mesh.vertices]
    zs = [v.co.z for v in mesh.vertices]
    V = type(mesh.vertices[0].co)
    mn, mx = V((min(xs), min(ys), min(zs))), V((max(xs), max(ys), max(zs)))
    part, role = classify(group, mat, (mn + mx) / 2, mn, mx)

    if part.startswith("SPLIT:"):
        face_part = [split_faces(part[6:], p.center) for p in mesh.polygons]
    else:
        face_part = [part] * len(mesh.polygons)

    for p in sorted({fp for fp in face_part if fp}):
        if role:
            matname = role
        else:
            matname = keep_names.setdefault(mat, "keep_badge" if "headlight_1.001_0" in mat else "keep_lettering")
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bm.faces.ensure_lookup_table()
        drop = [f for f in bm.faces if face_part[f.index] != p]
        dropped += sum(len(f.verts) - 2 for f in drop if face_part[f.index] is None)
        bmesh.ops.delete(bm, geom=drop, context="FACES")
        piece = bpy.data.meshes.new(f"{p}__{matname}")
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
            material.name = matname
            piece.materials.append(material)
        obj = bpy.data.objects.new(piece.name, piece)
        bpy.context.scene.collection.objects.link(obj)
        pieces[f"{p}__{matname}"].append(obj)
        report[f"{p}__{matname}"] += sum(len(f.vertices) - 2 for f in piece.polygons)

# ---------------------------------------------------------------------- export

for o in list(bpy.data.objects):
    if not any(o in objs for objs in pieces.values()):
        bpy.data.objects.remove(o, do_unlink=True)

root = bpy.data.objects.new("car", None)
bpy.context.scene.collection.objects.link(root)

for name in sorted(pieces):
    objs = pieces[name]
    if len(objs) > 1:
        with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs):
            bpy.ops.object.join()
    obj = objs[0]
    obj.name = name
    obj.data.name = name
    obj.parent = root
    print(f"PART {name:36s} tris={report[name]:7d}")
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
