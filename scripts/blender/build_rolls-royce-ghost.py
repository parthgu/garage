"""Build the Rolls-Royce Ghost GLB from the Sketchfab download.

Source: "Rolls-Royce Ghost" by Black Snow, CC-BY-4.0
        https://sketchfab.com/3d-models/rolls-royce-ghost-4a590f4afa094fa8b407a14db77a63a8
        (download the glTF, unzip to public/models/local/rolls-royce-ghost/source/ - git-ignored)

Usage (Blender 4.2+; built with 5.3.1, headless):

    blender -b --factory-startup -P scripts/blender/build_rolls-royce-ghost.py -- \
        --src public/models/local/rolls-royce-ghost/source/scene.gltf --out /tmp/ghost-source.glb

then `scripts/optimize-model.mjs` (scripts/build-rolls-royce-ghost.sh does both).

What it does
------------
Copied from build_porsche-911-gt3-rs.py: like that download (same uploader), this one
is organised by *part*. Every mesh hangs under a group node named after what it is
(`rrghost_door_FL`, `rrghost_hood`, `rrghost_taillightglass_R`, `amdb11_brakedisc_FR.003`,
...) and carries one material. So the script mostly renames. It

  1. imports the glTF and bakes every mesh into world space (which flattens the
     Sketchfab_model / rolls-royce ghost.fbx / RootNode wrappers),
  2. drops the duplicate *variant* tailpipes, the fully transparent logo decals and the
     one-triangle-pair warning-lamp decals on the dash,
  3. maps each mesh to a manifest part from its group name (wheels, tyres and brakes by
     position, since their group names do not say which corner), and to a *role*
     material from its source material. The app shades roles itself, which is what
     gives the car its black finish (the download is two-tone, grey with a black bonnet
     and grille shell). The Rolls-Royce badges (the "RR" on the grille, on the boot lid
     and on the two front-wing indicator repeaters, and the RR on the engine cover) keep
     their original materials (`keep_*`),
  4. splits three meshes face by face: the roof panel out of the body shell (a straight
     cut around the roof, see ROOF_*), the headlining with it, and the strip of daytime
     running lights behind the bumper into the left and right headlights,
  5. joins everything into one node per part + material, named `<part>__<material>` -
     the naming convention the app binds by, so the binding needs no part map.

The source carries no textures at all (only flat material colours), so nothing is
textured in the output.

Coordinates below are the model's own after import (Blender, Z up, metres): the nose
points to -Y, the car's LEFT-hand side is +X (the `_L` / `_FL` parts are at +X), the
tyres touch z = -0.04 and the car is 5.33 m long. The steering wheel is at -X: the
model is right-hand drive.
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
OUT = arg("--out", "ghost-source.glb")
if not SRC:
    raise SystemExit("usage: blender -b -P build_rolls-royce-ghost.py -- --src scene.gltf --out out.glb")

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
        # Blender 5.x: Material.use_nodes is deprecated (materials always have nodes);
        # the role material is only a name for the binding, so its nodes do not matter.
        if bpy.app.version < (5, 0, 0):
            m.use_nodes = False
        _roles[role] = m
    return _roles[role]


# ----------------------------------------------------------------------- helpers


def group_of(obj):
    """The part group a mesh hangs under, without the `rrghost_` prefix."""
    p = obj.parent
    name = p.name if p else obj.name
    return re.sub(r"^rrghost_", "", name)


def side(x):
    """The car's own left/right: its left-hand side is +X."""
    return "l" if x > 0 else "r"


def corner(c):
    return ("f" if c.y < 0 else "r") + side(c.x)


# Variant meshes: the source holds two versions of these in the same place. Keep one.
DROP_GROUPS = [
    r"^exhausttip_[LR]$",  # == exhausttip_[LR]_b (same tip; the _b one has the polished ring)
    r"^decals_gauges$",  # warning-lamp decals: one quad each, untextured in this download
]
DROP_MATERIALS = [
    r"^rrghost_rrlogo_alpha$",  # RR logos on the headrests: fully transparent (alpha 0)
    r"^amdb11_badging",  # a two-triangle decal on each caliper
]

# The cabin is scenery (visible through the glass): one role.
INTERIOR = re.compile(
    r"leather|stitching|carpet|perforated|wood|screen|speaker|interior|belt|alcantara|goodwood|detail|rrgreen|"
    r"rrlogo|material_54|badges|^rrghost_glass\.001|^mirror\.001"
)

CHASSIS = re.compile(
    r"^(bumperbar_F|diff|engbaycrap|exhaust_[LR]|fueltank|halfshaft_[FR]|heatshield|hub_[FR]|intercooler|"
    r"lowerarm_\w+|radiator|radsupport|ransmission|shock_R|spring_R|steeringbox|strut_F|strutbrace_F|subframe_[FR]|"
    r"swaybar_[FR]|tierod_[FR]|transfercase|tubs|upperarm_R|wipers)$"
)
CABIN = re.compile(r"^(dash|needle_\w+|seat_F[LR]|seats_R|steer)$")

# The roof panel is not a separate piece of the shell (on the real car it is welded
# in, with no shut line), so it is cut out: the body paint is first sliced along three
# planes (z = ROOF_Z along the cant rails, y = ROOF_Y[0] just behind the top of the
# windscreen, y = ROOF_Y[1] ahead of the rear window and the aerial), so the cut edges
# are straight lines rather than the staircase of whole triangles; then every face
# above ROOF_Z between the two y planes goes to `roof`.
ROOF_Z = 1.365
ROOF_Y = (0.02, 1.55)
CUT_PLANES = {"roof": [((0, 0, ROOF_Z), (0, 0, 1)), ((0, ROOF_Y[0], 0), (0, 1, 0)), ((0, ROOF_Y[1], 0), (0, 1, 0))]}


def classify(group, mat, c, mn, mx):
    """(part, role) for one source mesh. role None keeps the source material.
    part "SPLIT:<how>" asks for a face-by-face split (see split_faces).
    part None drops the mesh."""

    # ---- wheels, tyres, brakes (group names do not say which corner) -------------
    if group.startswith("Object_4"):
        return f"wheel_{corner(c)}", "tire"
    if group.startswith("wheel_c"):
        if mx.z < 1.0 and mn.z > 0.8:
            return "body", "interior"  # wheel_c.004: the hub of the steering wheel
        return f"wheel_{corner(c)}", "rim"  # spokes, polished faces and the RR centre
    if group.startswith("amdb11_brakedisc"):
        if "caliper" in mat:
            return f"brake_{corner(c)}", "caliper"
        return f"brake_{corner(c)}", "disc"  # disc, bell and hub

    # ---- engine, cabin, chassis ---------------------------------------------------------
    if group == "engine":
        if mat.startswith("rrghost_rrlogo"):
            return "engine", None  # the RR on the engine cover
        return "engine", "trim"
    if CABIN.match(group):
        return "body", "interior"  # dashboard (instrument glass included), seats, steering wheel
    if group == "body":
        if mat == "rrghost_paint.001":
            return "SPLIT:roof", "paint"
        if mat == "rrghost_paint_b.001":
            return "body", "paint"  # the coachline and the black upper sill
        if mat == "rrghost_taillight_b":
            return "body", "light_emissive_rear"  # the third brake light on the parcel shelf
        if mat == "rrghost_perforated.001" or (INTERIOR.search(mat) and mn.z > 1.25):
            return "roof", "interior"  # headlining and roof console: they leave with the roof
        if INTERIOR.search(mat):
            return "body", "interior"
        return "body", "trim"  # window surrounds, seals, underbody
    if CHASSIS.match(group):
        return "body", "trim"

    # ---- front ------------------------------------------------------------------------
    if group == "hood":
        if mat.startswith("rrghost_paint"):
            return "hood", "paint"
        return "hood", "trim"  # underside, insulation, the mascot's well
    if group == "grille_b":
        if mat.startswith("rrghost_rolls_royce_logo"):
            return "grille", None  # the RR badge
        if mat.startswith("rrghost_paint"):
            return "grille", "paint"  # the grille shell
        if mat == "rrghost_main_c":
            return "grille", "chrome"  # surround, vanes and the Spirit of Ecstasy
        return "grille", "trim"  # backing and radiator screen
    if group == "bumper_F":
        if mat == "rrghost_runninglight_b":
            return "SPLIT:lr_headlight", "light_emissive_front"
        if mat.startswith("rrghost_paint"):
            return "bumper_front", "paint"
        if mat == "rrghost_glass":
            return "bumper_front", "light_glass"
        if mat.startswith("rrghost_signal"):
            return "bumper_front", "light_emissive_front"  # indicators in the bumper
        return "bumper_front", "trim"  # lower grilles and mesh
    m = re.match(r"^headlight(glass)?_([LR])$", group)
    if m:
        part = f"headlight_{m.group(2).lower()}"
        if mat == "rrghost_glass":
            return part, "light_glass"
        if mat in ("rrghost_headlight", "rrghost_runninglight"):
            return part, "light_emissive_front"
        if mat in ("rrghost_lights", "rrghost_off"):
            return part, "light_reflector"
        return part, "light_housing"
    m = re.match(r"^fender_([LR])(_b)?$", group)
    if m:
        part = f"fender_f{m.group(1).lower()}"
        if mat.startswith("rrghost_paint"):
            return part, "paint"
        if mat.startswith("rrghost_rolls_royce_logo"):
            return part, None  # the RR on the indicator repeater
        if mat == "rrghost_glass":
            return part, "light_glass"
        if mat.startswith("rrghost_signal"):
            return part, "light_emissive_front"
        if mat == "rrghost_off":
            return part, "light_reflector"
        return part, "chrome"  # the repeater's surround

    # ---- sides -------------------------------------------------------------------------
    m = re.match(r"^door_([FR])([LR])$", group)
    if m:
        part = f"door_{m.group(1).lower()}{m.group(2).lower()}"
        if mat.startswith("rrghost_paint"):
            return part, "paint"  # paint_b is the coachline
        if INTERIOR.search(mat):
            return part, "interior"  # the door card moves with the door
        return part, "trim"  # window frame, handle, seals
    m = re.match(r"^doorglass_([FR])([LR])$", group)
    if m:
        return f"door_{m.group(1).lower()}{m.group(2).lower()}", "glass"
    m = re.match(r"^sideglass_([LR])$", group)
    if m:
        return f"glass_side_{m.group(1).lower()}", "glass"  # fixed quarter light behind the rear door
    m = re.match(r"^mirror_([LR])$", group)
    if m:
        part = f"mirror_{m.group(1).lower()}"
        if mat.startswith("rrghost_paint"):
            return part, "paint"
        if mat == "mirror":
            return part, "chrome"  # mirror glass
        return part, "trim"

    # ---- top ---------------------------------------------------------------------------
    if group == "windshield":
        return "glass_windshield", "glass"
    if group == "backlight":
        return "glass_rear", "glass"
    if group == "sunroof":
        return "roof", ("glass" if "glass" in mat else "trim")

    # ---- rear --------------------------------------------------------------------------
    if group == "trunk_b":
        if mat.startswith("rrghost_rolls_royce_logo"):
            return "decklid", None  # the RR badge
        if mat.startswith("rrghost_paint"):
            return "decklid", "paint"
        if mat == "rrghost_main_c":
            return "decklid", "chrome"  # the strip above the plate
        if mat == "rrghost_off":
            return "decklid", "light_glass"  # number-plate lamps
        if mat == "rrghost_alcantara":
            return "decklid", "interior"  # the lid's lining
        return "decklid", "trim"  # plate recess
    m = re.match(r"^taillight(glass)?_([LR])$", group)
    if m:
        part = f"taillight_{m.group(2).lower()}"
        if mat == "rrghost_taillight":
            return part, "light_emissive_rear"
        if mat in ("rrghost_glass_b", "rrghost_glass"):
            return part, "light_glass"  # red outer lens, clear reversing-lamp lens
        if mat == "rrghost_lights":
            return part, "light_reflector"
        if mat in ("rrghost_reverselight", "rrghost_signal_L"):
            return part, "light_reflector"  # unlit reversing lamp and indicator
        return part, "light_housing"
    if group == "bumper_R":
        return "bumper_rear", "paint"
    m = re.match(r"^exhausttip_([LR])_b$", group)
    if m:
        return "exhaust", ("chrome" if mat == "rrghost_main_c" else "trim")

    print(f"UNCLASSIFIED {group} {mat}")
    return "body", "trim"


def split_faces(how, c):
    if how == "roof":
        return "roof" if c.z > ROOF_Z and ROOF_Y[0] < c.y < ROOF_Y[1] else "body"
    if how == "lr_headlight":
        return f"headlight_{side(c.x)}"
    return "body"


KEEP_NAME = {
    "rrghost_rolls_royce_logo": "keep_badge",
    "rrghost_rrlogo.001": "keep_badge_engine",
}

# Meshes made of many small open pieces, which the optimiser cannot simplify (it locks
# open borders so that panel edges stay put): the cabin (207k triangles, 89k of them in
# the dashboard) and the mesh in the lower front grilles (28k). Blender's collapse
# decimation does not lock borders, so these are thinned here first. Neither is a
# painted surface, and the cabin is scenery only.
DECIMATE = [
    (re.compile(r"^(dash|seat_F[LR]|seats_R|steer)$"), None, 0.3),
    (re.compile(r"^body$"), INTERIOR, 0.4),
    (re.compile(r"^bumper_F$"), re.compile(r"^rrghost_main_b"), 0.3),
]


def decimate(mesh, ratio):
    obj = bpy.data.objects.new("_decimate", mesh)
    bpy.context.scene.collection.objects.link(obj)
    mod = obj.modifiers.new("decimate", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = ratio
    out = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(obj, do_unlink=True)
    return out


# ------------------------------------------------------------------ processing

pieces = defaultdict(list)  # node name -> [objects]
report = defaultdict(int)
dropped = 0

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
    for groups, mats, ratio in DECIMATE:
        if groups.search(group) and (mats is None or mats.search(mat)) and len(mesh.polygons) > 200:
            mesh = decimate(mesh, ratio)
            break

    xs =[v.co.x for v in mesh.vertices]
    ys = [v.co.y for v in mesh.vertices]
    zs = [v.co.z for v in mesh.vertices]
    V = type(mesh.vertices[0].co)
    mn, mx = V((min(xs), min(ys), min(zs))), V((max(xs), max(ys), max(zs)))
    part, role = classify(group, mat, (mn + mx) / 2, mn, mx)
    if part is None:
        dropped += sum(len(p.vertices) - 2 for p in mesh.polygons)
        continue

    if part.startswith("SPLIT:"):
        if part[6:] in CUT_PLANES:
            bm = bmesh.new()
            bm.from_mesh(mesh)
            for co, no in CUT_PLANES[part[6:]]:
                geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
                bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no)
            bm.to_mesh(mesh)
            bm.free()
        face_part = [split_faces(part[6:], p.center) for p in mesh.polygons]
    else:
        face_part = [part] * len(mesh.polygons)

    for p in sorted({fp for fp in face_part if fp}):
        matname = role or KEEP_NAME.get(mat, "keep_badge")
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
