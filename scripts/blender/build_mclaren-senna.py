"""Build the McLaren Senna GLB from the Sketchfab download.

Source: "McLaren Senna Free" by Black Snow, CC-BY-4.0
        https://sketchfab.com/3d-models/mclaren-senna-free-ea3e43a6eb004853a87fe9c58422eb96
        (download the glTF, unzip to public/models/local/mclaren-senna/src/ - git-ignored)

Usage (built with Blender 5.3; headless):

    blender -b --factory-startup -P scripts/blender/build_mclaren-senna.py -- \
        --src public/models/local/mclaren-senna/src/scene.gltf --out /tmp/senna-source.glb

then `scripts/optimize-model.mjs` (scripts/build-mclaren-senna.sh does both).

What it does
------------
Copied from build_porsche-911-gt3-rs.py: like that download, this one is
organised by *part*. Every mesh hangs under a group node named after what it is
(`euansenna_hood`, `euansenna_door_L`, `euansenna_flank_R`,
`euansenna_rear_spoiler_GTR`, `amdb11_brakedisc_FR.003`, ...) and carries one
material. So this script mostly *renames*:

  1. imports the glTF and bakes every mesh into world space (which flattens
     the Sketchfab_model / senna.fbx / RootNode wrappers),
  2. drops the duplicate *variant* meshes (a second driver's seat a few cm
     behind the first, `seat_FL_stig`, and eleven gear-indicator quads stacked
     in the same place, `display1..7/D/L/N/P/R`),
  3. maps each mesh to a manifest part from its group name - wheels, tyres and
     brakes by position, since their group names do not say which corner - and
     to a *role* material from its source material. The app shades roles
     itself, which is what gives the car its black finish. The McLaren badge on
     the nose and the McLaren / SENNA lettering on the tail keep their original
     materials (`keep_*`),
  4. splits four group meshes by *connected island*, because one group holds
     more than one part: the rear clamshell (`flank_hardtop`: deck, wing
     pylons, taillight blades, the roof snorkel), the cabin frame
     (`roof_hardtop`: the carbon roof panel vs. pillars and sills) and the rear
     bumper (bumper vs. the double diffuser below it),
  5. joins everything into one node per part + material, named
     `<part>__<material>` - the naming convention the app binds by, so the
     binding needs no part map.

Every source material is double-sided and many panels are single sheets, so
the binding sets `doubleSided` instead of this script adding back faces.

Coordinates below are the model's own after import (Blender, Z up, metres):
the nose points to -Y, the car's LEFT-hand side is +X (the `_L` parts are at
+X), the tyres touch z = 0 and the car is 4.64 m long.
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
OUT = arg("--out", "senna-source.glb")
if not SRC:
    raise SystemExit("usage: blender -b -P build_mclaren-senna.py -- --src scene.gltf --out out.glb")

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
    # Blender 5.x: `Material.use_nodes` is deprecated (new materials no longer need it
    # switched off), so a plain new material is used; the exporter writes it untextured.
    if role not in _roles:
        _roles[role] = bpy.data.materials.new(role)
    return _roles[role]


# ----------------------------------------------------------------------- helpers


def group_of(obj):
    """The part group a mesh hangs under, without the author prefix."""
    p = obj.parent
    name = p.name if p else obj.name
    return re.sub(r"^euansenna_", "", name)


def side(x):
    """The car's own left/right: its left-hand side is +X."""
    return "l" if x > 0 else "r"


def corner(c):
    return ("f" if c.y < 0 else "r") + side(c.x)


# Variant meshes: the source holds two versions of these in the same place. Keep one.
DROP_GROUPS = [
    r"^seat_FL_stig$",  # == seat_FL, 4 cm further back
    r"^display(\d|[DLNPR])$",  # eleven gear-indicator quads stacked on the same spot
]

INTERIOR_GROUPS = re.compile(r"^(dash|seat_F[LR]|steer|decals_gauges)$")
# The driveshaft and transfer case run forward to a front differential: left over from the
# mod's all-wheel-drive base car (the Senna is rear-wheel drive), so they stay hidden in body.
CHASSIS = re.compile(
    r"^(battery|central_shield|coilover_[FR]|coolantlines_brackets|diff_F|driveshaft|front_shield_[LR]|front_subframe_\w+|frunk|"
    r"fuel_pipe|fuel_tank_[LR]|halfshaft_\w+|hub_\w+|lowerarm_\w+|radhose_\w+|radiator_[LR]|rear_chassis|"
    r"rear_subframe_[AB]|rear_wheelhouse_stock_[LR]|skidplate|steeringrack\w*|swaybar_\w+|tierod_\w+|transfercase|upperarm_\w+|wipers)$"
)
ENGINE = re.compile(
    r"^(engine_v8|turbo|header_turbo|downpipe_turbo|exhaust_turbo|intake_pipe_turbo|chargepipe_[LR]|intercooler_[LR]|"
    r"transaxle|rear_heat_shield)$"
)
INTERIOR_MATS = re.compile(
    r"^(alcantara|blacksenna|cinture|cuciture|dashplastic|dot\d|intbadges|mainint|material|material_31|plasticsteering|"
    r"steeringbadge|stitching|a_carpetnew|a_intscreen2|signal_L|euansenna_display|senna_glass\.001)$"
)

# Islands that need splitting (see split_island): group -> how
SPLIT_GROUPS = {"flank_hardtop": "rear_clamshell", "roof_hardtop": "cabin_frame", "bumper_R": "rear_bumper"}


def paint_or(mat, other):
    return "paint" if mat.startswith("sennapaint") else other


def classify(group, mat, c, mn, mx):
    """(part, role) for one source mesh. role None keeps the source material.
    part "SPLIT:<how>" asks for an island-by-island split (see split_island).
    part None drops the mesh."""
    s = side(c.x)

    # ---- wheels, tyres, brakes (group names do not say which corner) -------------
    if group.startswith("Object_4"):
        return f"wheel_{corner(c)}", "tire"
    if group.startswith("wheel1paint"):
        if mat == "intbadges":
            return f"wheel_{corner(c)}", None  # the McLaren mark on the centre-lock nut
        return f"wheel_{corner(c)}", "rim"  # forged rim, centre-lock nut and its painted ring
    if group.startswith("amdb11_brakedisc"):
        if "caliper" in mat:
            return f"brake_{corner(c)}", "caliper"
        return f"brake_{corner(c)}", "disc"  # disc, bell and hub carrier

    # ---- cabin, chassis, engine -----------------------------------------------------
    if INTERIOR_GROUPS.match(group):
        return "body", "interior"
    if CHASSIS.match(group):
        return "body", "trim"
    if ENGINE.match(group):
        if group == "engine_v8" and mat == "a_carbon":
            return "engine", "carbon"  # the carbon intake plenum on top of the V8
        return "engine", "trim"
    if group == "exhaust_tip_a":
        return "exhaust", "chrome" if mat == "senna_chrome" else "trim"

    # ---- front ------------------------------------------------------------------------
    if group == "hood":
        if mat == "intbadges":
            return "hood", None  # the McLaren badge on the nose
        if mat == "a_carbon":
            return "hood", "carbon"
        return "hood", paint_or(mat, "trim")
    if group == "bumper_F":
        if mat == "a_carbon":
            return "bumper_front", "carbon"  # splitter, aero blades
        if mat == "senna_glass":
            return "bumper_front", "light_glass"
        if mat == "euansenna_headlight":
            return "bumper_front", "light_emissive_front"  # the daytime-running-light strips
        return "bumper_front", paint_or(mat, "trim")
    m = re.match(r"^headlight(glass)?_([LR])$", group)
    if m:
        part = f"headlight_{m.group(2).lower()}"
        if m.group(1) or mat == "senna_glass":
            return part, "light_glass"
        if mat == "euansenna_headlight":
            return part, "light_emissive_front"
        if mat == "senna_chrome":
            return part, "light_reflector"
        return part, "light_housing"
    m = re.match(r"^fender_([LR])$", group)
    if m:
        part = f"fender_f{m.group(1).lower()}"
        if mat == "senna_glass":
            return part, "light_glass"
        if mat == "euansenna_headlight":
            return part, "light_emissive_front"  # side indicator
        if mat == "a_carbon":
            return part, "carbon"
        return part, paint_or(mat, "trim")

    # ---- sides -------------------------------------------------------------------------
    m = re.match(r"^(door|doorpanel|doorglass)_([LR])$", group)
    if m:
        part = f"door_{m.group(2).lower()}"
        if mat == "senna_glass":
            return part, "glass"  # the dihedral door carries its own glass
        if mat == "a_carbon":
            return part, "carbon"
        if mat == "senna_chrome":
            return part, "chrome"
        if mat in ("mainint", "a_grille"):
            return part, "interior"
        return part, paint_or(mat, "trim")
    m = re.match(r"^mirror_([LR])$", group)
    if m:
        part = f"mirror_{m.group(1).lower()}"
        return part, ("carbon" if mat == "a_carbon" else "chrome")  # chrome = mirror glass
    m = re.match(r"^flank_([LR])$", group)
    if m:
        # the rear fender: one carbon panel with the big side intake (upper, radiator) and
        # the lower brake-duct intake
        part = f"fender_r{m.group(1).lower()}"
        return part, paint_or(mat, "trim")
    m = re.match(r"^sideskirt_([LR])(_GTR)?$", group)
    if m:
        part = f"skirt_{m.group(1).lower()}"
        if mat == "a_carbon":
            return part, "carbon"
        return part, paint_or(mat, "trim")

    # ---- top ---------------------------------------------------------------------------
    if group == "windshield":
        return "glass_windshield", "glass"
    if group in ("trunklid_glass", "trunklid_stock"):
        # the clear engine cover over the plenum, behind the cabin, and its frame
        return "glass_rear", ("glass" if mat == "senna_glass" else "trim")

    # ---- rear --------------------------------------------------------------------------
    if group == "rear_spoiler_GTR":
        return "wing", ("carbon" if mat == "a_carbon" else "trim")

    # ---- the cabin tub ---------------------------------------------------------------
    if group == "body":
        if mat == "a_carbon":
            return "body", "carbon"
        if mat == "senna_chrome":
            return "body", "chrome"
        if mat == "senna_glass":
            return "body", "glass"
        if mat in ("senna_raceparts", "scintilla_main"):
            return "body", "trim"
        return "body", "interior"

    if group in SPLIT_GROUPS:
        return f"SPLIT:{SPLIT_GROUPS[group]}", None

    print(f"UNCLASSIFIED {group} {mat}")
    return "body", "trim"


def split_island(how, mat, c, mn, mx):
    """(part, role) for one connected island of a group that holds several parts.
    role None keeps the source material."""
    ax = abs(c.x)
    if how == "rear_clamshell":
        # the roof-mounted snorkel intake, behind the cabin and above the roof line
        if ax < 0.2 and mx.y < 0.75 and mn.z > 0.95:
            return "roof", ("carbon" if mat == "a_carbon" else "trim")
        # the wing's swan-neck pylons and their bolts
        if 0.37 < ax < 0.48 and mn.y > 1.1 and mx.z > 0.95:
            return "wing", ("carbon" if mat == "a_carbon" else "trim")
        # the two taillight blades along the trailing edge of the deck
        if 0.28 < ax and mx.x - mn.x < 0.6 and mn.y > 1.7 and mx.z < 0.66 and mat != "sennapaintmain":
            part = f"taillight_{side(c.x)}"
            if mat == "euansenna_headlight":
                return part, "light_emissive_rear"
            if mat == "senna_glass":
                return part, "light_glass"
            return part, "light_housing"
        if mat == "senna_chrome":
            return "decklid", None  # McLaren lettering on the tail
        if mat == "euansenna_headlight":
            return "decklid", "light_emissive_rear"  # the high-level brake light
        if mat == "a_carbon":
            return "decklid", "carbon"
        if mat == "blacksenna":
            return "decklid", "trim"
        return "decklid", paint_or(mat, "trim")
    if how == "cabin_frame":
        # the roof panel itself (and its centre ridge); pillars, sills and the cowl stay in body
        if mat == "a_carbon" and mn.z > 1.0:
            return "roof", "carbon"
        if mat == "a_carbon":
            return "body", "carbon"
        if mat == "senna_raceparts":
            return "body", "trim"
        return "body", "interior"  # headliner, roof switch panel
    if how == "rear_bumper":
        # the one-piece double diffuser and its strakes: everything low and inboard
        low = mx.z < 0.42 and not (ax > 0.55 and mn.z > 0.3)
        if mat == "senna_chrome":
            return "bumper_rear", None  # SENNA lettering
        if mat == "a_red":
            return "bumper_rear", "light_emissive_rear"  # rear fog / reflectors
        if mat == "senna_glass":
            return ("diffuser" if low and ax < 0.1 else "bumper_rear"), "light_glass"
        part = "diffuser" if low else "bumper_rear"
        return part, ("carbon" if mat == "a_carbon" else "trim")
    return "body", "trim"


EPS = 0.0015


def islands(mesh):
    """Connected islands (face index lists). Edges are matched by position, so vertices
    duplicated along UV/normal seams still connect (as inspect_source.py does)."""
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
        for i in range(len(vs)):
            a, b = key[vs[i]], key[vs[(i + 1) % len(vs)]]
            edge = (a, b) if a <= b else (b, a)
            other = owner.setdefault(edge, poly.index)
            if other != poly.index:
                ra, rb = find(poly.index), find(other)
                if ra != rb:
                    parent[ra] = rb
    groups = defaultdict(list)
    for i in range(len(mesh.polygons)):
        groups[find(i)].append(i)
    return list(groups.values())


KEEP_NAME = {"intbadges": "keep_badge", "senna_chrome": "keep_lettering"}

# ------------------------------------------------------------------ processing

pieces = defaultdict(list)  # node name -> [objects]
report = defaultdict(int)
dropped = 0

sources = [o for o in bpy.data.objects if o.type == "MESH"]
for src in sources:
    group = group_of(src)
    material = src.material_slots[0].material if src.material_slots else None
    mat = SOURCE_NAME.get(material, "")
    if any(re.search(p, group) for p in DROP_GROUPS):
        dropped += sum(len(p.vertices) - 2 for p in src.data.polygons)
        continue

    mesh = src.data.copy()
    mesh.transform(src.matrix_world)
    if src.matrix_world.determinant() < 0:
        mesh.flip_normals()
    if not mesh.polygons:
        continue

    V = type(mesh.vertices[0].co)

    def bounds(vert_ids):
        cos = [mesh.vertices[i].co for i in vert_ids]
        mn = V((min(c.x for c in cos), min(c.y for c in cos), min(c.z for c in cos)))
        mx = V((max(c.x for c in cos), max(c.y for c in cos), max(c.z for c in cos)))
        return mn, mx

    mn, mx = bounds(range(len(mesh.vertices)))
    part, role = classify(group, mat, (mn + mx) / 2, mn, mx)

    # per face: (part, role)
    if part.startswith("SPLIT:"):
        face_pr = [None] * len(mesh.polygons)
        for faces in islands(mesh):
            imn, imx = bounds({v for f in faces for v in mesh.polygons[f].vertices})
            pr = split_island(part[6:], mat, (imn + imx) / 2, imn, imx)
            for f in faces:
                face_pr[f] = pr
    else:
        face_pr = [(part, role)] * len(mesh.polygons)

    for p, r in sorted({fp for fp in face_pr if fp}, key=lambda t: (t[0], t[1] or "")):
        matname = r or KEEP_NAME[mat]
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bm.faces.ensure_lookup_table()
        drop = [f for f in bm.faces if face_pr[f.index] != (p, r)]
        bmesh.ops.delete(bm, geom=drop, context="FACES")
        piece = bpy.data.meshes.new(f"{p}__{matname}")
        bm.to_mesh(piece)
        bm.free()
        piece.materials.clear()
        if r:
            piece.materials.append(role_material(r))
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
