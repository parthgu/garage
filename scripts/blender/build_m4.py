"""Build the M4 GLB from the Sketchfab download.

Source: "BMW M4 Widebody Modified" by VTDAT23, CC-BY-4.0
        https://sketchfab.com/3d-models/bmw-m4-widebody-modified-c6870c570283466ba7948bfbb814ba2f
        which is itself based on "BMW M4 Modified Widebody @knitro_builds" by
        keyframesvisual (knitro_builds), CC-BY-4.0
        https://sketchfab.com/3d-models/bmw-m4-modified-widebody-knitro-builds-6e325ec23a0f41c08366472b34b8f8c8
        (download the glTF, unzip to public/models/local/bmw-m4-widebody/ - git-ignored)

Usage (Blender 4.2+ LTS, headless):

    blender -b --factory-startup -P scripts/blender/build_m4.py -- \
        --src public/models/local/bmw-m4-widebody/scene.gltf --out /tmp/m4-source.glb

then the optimiser (scripts/build-m4.sh runs both; see docs/MODEL.md).

What it does
------------
The download is a kit-bash: a G82 body organised by *material* (one mesh for all
paint, one for all glass, one "Carbonblack" mesh for the whole wide-body kit ...),
plus lamps, wheels and brakes that are already one mesh per corner / per lamp
material. The app needs it organised by *part*. So this script:

  1. imports the glTF and bakes every mesh into world space (which flattens
     the Sketchfab_model / root / GLTF_SceneRootNode wrappers),
  2. finds the connected islands of every mesh (positions welded virtually, so
     the mesh itself - and its custom normals - is untouched),
  3. classifies each island into a manifest part by where it is and what it is
     made of (see `classify`), splitting left/right and front/rear,
  4. gives every piece a *role* material (`paint`, `glass`, `tire`, ...). The
     app shades roles itself, which is what repaints the car black metallic -
     the download's white paint, red caliper texture and taillight inserts
     included. Badges (roundels, M / M4 Competition, the "BMW Laser" headlight
     script), the rear plate, the headlight internals and the engine keep their original
     textured materials (`keep_*`),
  5. joins pieces into one node per part + material, named `<part>__<material>`
     - the naming convention the app binds by, so no part map is needed.

Coordinates below are the model's own units after import (Blender, Z up):
metres, ground at z = 0, the nose points to -Y, the car's right-hand side is -X.
The car is 4.87 m long including the wing and 2.04 m wide over the arches.
"""

import sys
from collections import defaultdict

import bmesh
import bpy

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


SRC = arg("--src")
OUT = arg("--out", "m4-source.glb")
if not SRC:
    raise SystemExit("usage: blender -b -P build_m4.py -- --src scene.gltf --out out.glb")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

# ------------------------------------------------------------------- materials

G82 = "bBMW_M4CompetitionG82TNR0_2021"

# source material -> kind. Exact names first, then prefixes (see kind_of).
KINDS = {
    # the base car (same material scheme as the model the site used before)
    f"{G82}PaintTNR_Material_004": "paint",
    f"{G82}Coloured_Material_004": "coloured",  # palette-textured: trim, door frames, cabin
    f"{G82}Carbon1_Material1": "cabincarbon",  # seats, engine cover
    f"{G82}InteriorA_Material1": "interior",
    f"{G82}EngineA_Material1": "engine",
    f"{G82}BadgeA_Material1": "badge",
    f"{G82}Base_Material1": "base",
    "phong2": "interior",
    "glasswindshiled": "glass",
    "dark": "dark",
    # the wide-body kit, wing, roof, mirror caps, kidneys and gills: all one material
    "Carbonblack": "kit",
    "EXT_PLASTIC_GLOSS": "wingstand",
    # grille
    "ext_pl_gloss": "kidneyframe",
    "ext_red": "kidneyslat",
    # badges (logos are kept; see docs/BRIEF.md)
    "RIM_BMW_BADGE_NM": "badge",
    "EXT_BMW_LOGO_NM": "badge",
    "EXT_CHROME_AO": "badge",
    "EXT_GLOSSY_PL_AO": "badgebacking",
    "EXT_PL_AO": "badgebacking",
    "EXT_GLASS_EXTRA": "badgebacking",
    # rear plate ("VTDAT23") and its frame
    "Wheel_Paint_Red_61": "plate",
    "Wheel_Paint_Red_62": "plateframe",
    # centre rain light in the diffuser
    "glass": "rainglass",
    "wmit_red": "rainemit",
    # exhaust
    "EXT_EXHAUST_TITANIUM": "tip",
    "EXT_CARBON": "tipcarbon",
    # wheels and brakes: one mesh per corner already
    "EXT_RIM.001": "rim",
    "apex_rim.001": "capbadge",  # the centre cap is a BMW roundel
    "EXT_tyre.001": "tyre",
    "Brake_Disk.001": "disc",
    "Brake_Disk_rear.001": "disc",
    "brake_calipers.001": "caliper",
    "brake_decals.001": "caliperbadge",  # M logo on the caliper
}
PREFIX_KINDS = [
    (f"{G82}GrilleNoAlpha", "mesh"),
    ("INT_ENGINE_BMW_LOGO_", "badge"),  # the M stripes on the badges
]

# Lamps: every source material maps straight to a role (None = keep as authored).
HEADLIGHT = {
    "Lightfr": "light_housing",
    "Material.004": "light_housing",
    "EXT_HL_DRL_GLASS": "light_glass",
    "EXT_HL_BULB_GLASS": "light_glass",
    "EXT_HL_DRL_GLASS_LESS_TRANSPARENT": "light_emissive_front",  # authored opaque white
    "Material_96": "light_emissive_front",  # authored white
    "EXT_HL_DRL_FRONT_NM": "light_emissive_front",  # authored red
    "EXT_HL_PLASTIC_AO": None,
    "EXT_HL_BLUE_METAL_AO": None,
    "EXT_HL_METAL_AO": None,
    "EXT_HL_DETAIL_2_NM": None,
    "EXT_HL_LOGO_ALPHA": None,  # "BMW Laser" script
}
TAILLIGHT = {
    "EXT_TL_GLASS": "light_glass",
    "EXT_TL_CLEAR_GLASS": "light_glass",
    "EXT_TL_PL_AO": "light_housing",
    "EXT_BLACK": "light_housing",
    "EXT_BLACK_DETAILED_AO": "light_housing",
    "EXT_TL_EMISSIVE_AO": "light_emissive_rear",
    "EXT_tl_emissives2": "light_emissive_rear",
    "red_glass": "light_glass",  # the big outer lens: smoked, so only the light graphic glows
    "Material_72": "light_reflector",  # authored white
    "EXT_tl_refract": "light_reflector",  # authored white
    "Material_75": "light_reflector",
    "EXT_BMW_REAR_NM": None,  # "BMW" lettering inside the lamp
}

# name of the exported material for each kept source material
KEEP_NAMES = {
    f"{G82}BadgeA_Material1": "keep_badge",
    f"{G82}EngineA_Material1": "keep_engine",
    "RIM_BMW_BADGE_NM": "keep_roundel",
    "EXT_BMW_LOGO_NM": "keep_badge_script",
    "EXT_CHROME_AO": "keep_badge_chrome",
    "INT_ENGINE_BMW_LOGO_RED_AO": "keep_badge_red",
    "INT_ENGINE_BMW_LOGO_LIGHTBLUE_AO": "keep_badge_lightblue",
    "INT_ENGINE_BMW_LOGO_DARKBLUE_AO": "keep_badge_darkblue",
    "Wheel_Paint_Red_61": "keep_plate",
    "apex_rim.001": "keep_wheel_badge",
    "brake_decals.001": "keep_caliper_badge",
    "EXT_HL_PLASTIC_AO": "keep_hl_plastic",
    "EXT_HL_BLUE_METAL_AO": "keep_hl_blue_metal",
    "EXT_HL_METAL_AO": "keep_hl_metal",
    "EXT_HL_DETAIL_2_NM": "keep_hl_detail",
    "EXT_HL_LOGO_ALPHA": "keep_hl_logo",
    "EXT_BMW_REAR_NM": "keep_tl_logo",
}


def kind_of(name):
    if name in HEADLIGHT:
        return "headlight"
    if name in TAILLIGHT:
        return "taillight"
    if name in KINDS:
        return KINDS[name]
    for prefix, kind in PREFIX_KINDS:
        if name.startswith(prefix):
            return kind
    print(f"WARNING unknown material {name!r}: treated as trim")
    return "unknown"


# Source materials are renamed out of the way first: one of them is itself called
# "glass", and a role material must own its role name exactly (Blender would
# otherwise call ours "glass.001" and the app would not recognise it).
SOURCE = {}  # material -> (original name, kind)
for _m in list(bpy.data.materials):
    SOURCE[_m] = (_m.name, kind_of(_m.name))
    _m.name = f"src_{_m.name}"

_roles = {}


def role_material(role):
    if role not in _roles:
        m = bpy.data.materials.new(role)
        m.use_nodes = False
        _roles[role] = m
    return _roles[role]


# ------------------------------------------------------------------ classifying


def side(x):
    """The car's own left/right: its right-hand side is -X."""
    return "r" if x < 0 else "l"


def corner(c):
    return ("f" if c.y < 0 else "r") + side(c.x)


def inside(c, x=None, y=None, z=None):
    """Is centre c inside the given |x|, y, z ranges?"""
    return (
        (x is None or x[0] <= abs(c.x) <= x[1]) and (y is None or y[0] <= c.y <= y[1]) and (z is None or z[0] <= c.z <= z[1])
    )


FRONT_SEAM_Y = -1.90  # bumper | fender, just ahead of the front wheel arch
WINDSHIELD_MAX_Y = 0.3  # glass spanning the car ahead of this is the windshield, behind it the rear window


def classify(src, kind, c, mn, mx):
    """(part, role) for one island. `c` = bbox centre, mn/mx = bbox corners.
    A role of None keeps the source material. Returning part "SPLIT:<how>"
    asks for a face-by-face split of that island (see `split_faces`)."""
    spans = mn.x < -0.02 and mx.x > 0.02  # crosses the centreline
    s = side(c.x)

    # ---- wheels and brakes ------------------------------------------------------
    if kind in ("rim", "tyre", "capbadge"):
        return f"wheel_{corner(c)}", {"rim": "rim", "tyre": "tire", "capbadge": None}[kind]
    if kind in ("disc", "caliper", "caliperbadge"):
        return f"brake_{corner(c)}", {"disc": "disc", "caliper": "caliper", "caliperbadge": None}[kind]

    # ---- lamps ------------------------------------------------------------------
    if kind == "headlight":
        return f"headlight_{s}", HEADLIGHT[src]
    if kind == "taillight":
        # includes the inner sections that sit in the decklid
        return f"taillight_{s}", TAILLIGHT[src]
    if kind == "rainglass":
        return "diffuser", "light_glass"
    if kind == "rainemit":
        return "diffuser", "light_emissive_rear"
    if kind == "base":
        return "diffuser", "trim"  # rain light housing

    # ---- glass ------------------------------------------------------------------
    if kind == "glass":
        if c.y < -1.6:
            return f"headlight_{s}", "light_glass"
        if c.y > 2.0:
            return "decklid", "light_glass"  # small lens in the rear panel
        if abs(c.x) > 0.85:
            return f"mirror_{s}", "chrome"
        if spans:
            return ("glass_windshield" if c.y < WINDSHIELD_MAX_Y else "glass_rear"), "glass"
        return f"glass_side_{s}", "glass"
    if kind == "dark":
        # black frit round the windows, taillight backs, underbody
        if mn.z > 0.85 and -1.0 < c.y < 1.9:
            if spans:
                return ("glass_windshield" if c.y < WINDSHIELD_MAX_Y else "glass_rear"), "trim"
            return f"glass_side_{s}", "trim"
        if c.y > 1.7 and mn.z > 0.7:
            return f"taillight_{s}", "light_housing"
        return "body", "trim"

    # ---- painted body -------------------------------------------------------------
    if kind == "paint":
        if spans:
            if mx.y < -0.6 and mn.z < 0.3:
                return "SPLIT:frontclip", "paint"  # front bumper + both wide front fenders
            if mx.y < -0.7 and mn.z > 0.6:
                return "hood", "paint"
            if mn.y > 1.4 and mn.z < 0.3:
                return "bumper_rear", "paint"
            if mn.y > 1.7 and mn.z > 0.55 and mx.z > 0.95:
                return "decklid", "paint"
            return "body", "paint"
        if mn.y > -0.9 and mx.y < 0.55 and min(abs(mn.x), abs(mx.x)) > 0.72 and mx.z < 0.95:
            return f"door_{s}", "paint"  # door skin, handle, hinge covers
        if inside(c, x=(0.68, 0.85), y=(-2.0, -0.8), z=(0.68, 0.95)) and mx.y - mn.y > 0.6:
            return f"fender_f{s}", "paint"  # top edge of the front fender
        return "body", "paint"  # sides + roof rails, rear arches, fuel flap, sills

    if kind == "coloured":
        if mx.y < -1.0 and mn.z > 0.63:
            return "hood", "paint"  # latch hardware under the hood's leading edge
        if not spans and inside(c, x=(0.78, 1.05), y=(-0.65, -0.38), z=(0.88, 1.06)):
            return f"mirror_{s}", "trim"
        if not spans and mx.x - mn.x > 0.3 and mx.y - mn.y > 1.6:
            return "SPLIT:side", "trim"  # door frame + (on one side) the mirror base
        if spans and inside(c, y=(1.79, 2.13), z=(0.74, 0.95)) and abs(mn.x) < 0.57:
            return "decklid", "interior"  # inside of the trunk lid
        if not spans and mn.y > -0.93 and mx.y < 0.575 and min(abs(mn.x), abs(mx.x)) > 0.69 and mx.z < 0.98:
            return f"door_{s}", "interior"  # door card trim
        if mn.z > 0.85 and (spans or mx.y - mn.y > 0.5):
            return "body", "trim"  # window surrounds
        return "body", "interior"

    # ---- the carbon wide-body kit -----------------------------------------------------
    if kind == "kit":
        if mn.z > 1.15 and -0.4 < c.y < 1.2:
            return "roof", "carbon"
        if c.y > 1.8 and mn.z > 0.9:
            return "decklid", "carbon"  # ducktail + rear wing
        if inside(c, x=(0.74, 1.05), y=(-0.65, -0.38), z=(0.88, 1.06)):
            return f"mirror_{s}", "carbon"  # mirror caps
        if inside(c, x=(0.8, 0.95), y=(-1.15, -0.85)) and mx.z < 0.8:
            return f"gill_{s}", "carbon"  # the vent behind the front wheel
        if c.y < -1.8:
            if mx.z < 0.33:
                return "bumper_front", "carbon"  # splitter
            return "grille", "carbon"  # kidneys, intake frames and slats
        if c.y > 1.6:
            if spans and mx.z < 0.5:
                return "diffuser", "carbon"
            return "bumper_rear", "carbon"  # side vents
        return "body", "carbon"  # side skirts
    if kind == "wingstand":
        return "decklid", "carbon"  # swan-neck uprights, end-plate bolts
    if kind == "kidneyframe":
        return "grille", "carbon"
    if kind == "kidneyslat":
        return "grille", "trim"

    # ---- cabin and engine bay (scenery) -------------------------------------------------
    if kind == "cabincarbon":
        return "body", "carbon"
    if kind == "interior":
        return "body", "interior"
    if kind == "mesh":
        if inside(c, x=(0.75, 0.95), y=(-2.1, -1.65)):
            return "body", "trim"  # grille mesh past the headlight's outer corner: not part of the lamp
        return "body", "interior"
    if kind == "engine":
        return "body", None

    # ---- badges and plate keep their artwork -----------------------------------------------
    if kind in ("badge", "badgebacking"):
        role = None if kind == "badge" else "trim"
        if c.y < -2.2:
            return ("hood" if c.z > 0.6 and abs(c.x) < 0.1 else "grille"), role  # roundel | M on the kidney
        if c.y > 2.1:
            return "decklid", role  # roundel, M4 Competition
        if inside(c, x=(0.8, 0.95), y=(-1.15, -0.85)):
            return f"gill_{s}", role
        return "body", role  # steering wheel, seats, sills
    if kind == "plate":
        return "decklid", None
    if kind == "plateframe":
        return "decklid", "trim"

    if kind == "tip":
        return "exhaust", "chrome"
    if kind == "tipcarbon":
        return "exhaust", "carbon"

    return "body", "trim"


def split_faces(how, c, verts):
    """Face-by-face refinement for islands that hold more than one part.
    `c` is the face centre, `verts` its corner positions."""
    s = side(c.x)
    if how == "frontclip":
        if c.y < FRONT_SEAM_Y:
            return "bumper_front"
        return f"fender_f{s}" if abs(c.x) > 0.44 else "body"
    if how == "side":
        # every corner inside the mirror's box, so long frame triangles don't leave slivers
        if all(abs(v.x) > 0.8 and -0.65 < v.y < -0.38 and v.z > 0.88 for v in verts):
            return f"mirror_{s}"
        return "body"
    return "body"


# ------------------------------------------------------------------ processing

EPS = 0.0015  # 1.5 mm, the tolerance the island analysis (inspect_source.py) used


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


pieces = defaultdict(list)  # node name -> [objects]
report = defaultdict(int)

sources = [o for o in bpy.data.objects if o.type == "MESH"]
for src in sources:
    material = src.material_slots[0].material
    src_name, kind = SOURCE[material]

    mesh = src.data.copy()
    mesh.transform(src.matrix_world)
    if src.matrix_world.determinant() < 0:
        mesh.flip_normals()

    label = islands_of(mesh)
    groups = defaultdict(list)
    for i, root in enumerate(label):
        groups[root].append(i)

    # island -> (part, role); then refine face by face where asked
    face_part = [None] * len(mesh.polygons)
    face_role = [None] * len(mesh.polygons)
    for faces in groups.values():
        xs, ys, zs = [], [], []
        for f in faces:
            for vi in mesh.polygons[f].vertices:
                co = mesh.vertices[vi].co
                xs.append(co.x)
                ys.append(co.y)
                zs.append(co.z)
        mn = type(co)((min(xs), min(ys), min(zs)))
        mx = type(co)((max(xs), max(ys), max(zs)))
        part, role = classify(src_name, kind, (mn + mx) / 2, mn, mx)
        for f in faces:
            poly = mesh.polygons[f]
            face_part[f] = (
                split_faces(part[6:], poly.center, [mesh.vertices[v].co for v in poly.vertices]) if part.startswith("SPLIT:") else part
            )
            face_role[f] = role

    names = sorted({(face_part[i], face_role[i]) for i in range(len(face_part))}, key=str)
    for part, role in names:
        matname = role if role else KEEP_NAMES[src_name]
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bm.faces.ensure_lookup_table()
        drop = [f for f in bm.faces if (face_part[f.index], face_role[f.index]) != (part, role)]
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
            material.name = matname
            piece.materials.append(material)
        obj = bpy.data.objects.new(piece.name, piece)
        bpy.context.scene.collection.objects.link(obj)
        pieces[f"{part}__{matname}"].append(obj)
        report[f"{part}__{matname}"] += sum(len(p.vertices) - 2 for p in piece.polygons)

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
print(f"TOTAL tris={sum(report.values())} nodes={len(pieces)}")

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
