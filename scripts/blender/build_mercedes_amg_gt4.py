"""Build the Mercedes-AMG GT4 GLB from the Sketchfab download.

Source: "Mercedes AMG GT4 | www.vecarz.com" by vecarz, CC-BY-NC-SA-4.0
        https://sketchfab.com/3d-models/mercedes-amg-gt4-wwwvecarzcom-27ca7f92ae284ec58962e1b5e34deb65
        (download the glTF, unzip to public/models/local/mercedes-amg-gt4/src/ - git-ignored)

The result is a derivative of a NonCommercial-ShareAlike model: it may only be
shared under CC-BY-NC-SA-4.0 too, so it is built into the git-ignored
public/models/local/mercedes-amg-gt4/ and not committed (see docs/MODEL.md).

Usage (Blender 4.2+ LTS, headless):

    blender -b --factory-startup -P scripts/blender/build_mercedes_amg_gt4.py -- \
        --src public/models/local/mercedes-amg-gt4/src/scene.gltf --out /tmp/gt4-source.glb

then scripts/optimize-model.mjs (scripts/build-mercedes-amg-gt4.sh does both).

What it does
------------
Same idea as build_m4.py: the download is organised by *material*, the app needs
it organised by *part*. Differences from the M4:

  * The painted body is ONE connected shell (hood, bumpers, fenders, roof and
    hatch are welded together), so connected islands are not enough. But the
    livery texture is unwrapped panel by panel, so the shell is split along its
    **UV seams** - which follow the real shut lines - and each UV island is
    classified by where it is (`classify_panel`).
  * The livery (sponsor logos, race number, stripes) lives in the paint texture
    and simply becomes black (the app's black metallic) with the `paint` role. Third-party stickers
    that are separate geometry (the yellow window marker, a fuel-filler
    sticker), the race-number light boxes and the second, unbuckled set of
    seat belts are dropped.
  * Manufacturer badges are kept with their original look (`keep_*`): the
    chrome star on the hatch and the chrome AMG letters in the grille, the
    star in the grille and the "Mercedes-Benz" wreath badge on the nose, the AMG
    plates at the rear corners and the AMG sun strip. Where a badge uses a
    shared texture atlas (the 4K livery, the decal sheet) the badge's region is
    **cropped** into its own small texture, so none of the sponsor artwork
    ships in the GLB.

Coordinates below are the model's own units after import (Blender, Z up): the
nose points to -Y, the car's right-hand side is -X, the car is ~4.02 units long
and the wheel centres are at y = -1.17 (front) and y = +1.12 (rear).
"""

import sys
from collections import defaultdict

import bmesh
import bpy
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


SRC = arg("--src")
OUT = arg("--out", "gt4-source.glb")
TMP = arg("--tmp", "/tmp")
if not SRC:
    raise SystemExit("usage: blender -b -P build_mercedes_amg_gt4.py -- --src scene.gltf --out out.glb [--tmp dir]")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

# ------------------------------------------------------------------- materials

# source material -> kind (exact names; anything not listed is interior)
KINDS = {
    "EXT_Carpaint_Inst": "paint",
    "EXT_Mechanics": "mech",
    "CHASSIS_CHROME": "chrome",
    "CHASSIS_TEC": "mech",  # red tow straps
    "RADIADOR": "mech",
    "EXT_Details": "details",
    "EXT_Banner": "banner",
    "EXT_Grid_3": "mesh",
    "EXT_Windows": "glass",
    "EXT_RIM": "rim",
    "MI_Tyre_Flex_Dry_L": "tyre",
    "EXT_Disc": "disc",
    "EXT_ESCAPAMENTO": "exhaust",
    "LIGHTS_CHROME": "reflector",
    "EXT_Glass_Emissive_Front": "lens_front",
    "EXT_Glass_Emissive_Front.001": "lens_front",
    "EXT_Emissive_Light_Front": "emit_front",
    "ST_FRONT": "indicator",
    "EXT_Glass_Emissive_Rear.001": "lens_rear",
    "EXT_Glass_Emissive_Rear": "emit_rear",
    "EXT_Emissive_Light_Rear": "lamp_rear",
    "MIRROR": "mirror",
    # dropped: race-number light boxes, inner copies of the glass, window tint band
    "EXT_NUMBERPLATE": "drop",
    "L_NUMBERPLATE.001": "drop",
    "L_NUMBERPLATE.002": "drop",
    "L_NUMBERPLATE.003": "drop",
    "L_NUMBERPLATE.004": "drop",
    "L_NUMBERPLATE.005": "drop",
    "INT_Windshield": "drop",
    "INT_WINDOWS_BLACK": "drop",
}

# Rename the source materials out of the way so a role material owns its role name
# exactly (otherwise Blender would call ours "glass.001" and the app would not
# recognise it).
SOURCE_KIND = {}
for _m in list(bpy.data.materials):
    SOURCE_KIND[_m] = KINDS.get(_m.name, "interior")
    _m.name = f"src_{_m.name}"

_roles = {}


def role_material(role):
    if role not in _roles:
        m = bpy.data.materials.new(role)
        m.use_nodes = False
        _roles[role] = m
    return _roles[role]


# ------------------------------------------------------------------ classifying

WHEEL_Y = {"f": -1.17, "r": 1.12}


def side(x):
    """The car's own left/right: its right-hand side is -X."""
    return "r" if x < 0 else "l"


def corner(c):
    return ("f" if c.y < 0 else "r") + side(c.x)


def near_wheel(c, mx):
    """Hardware in a wheel well: uprights, hubs, brake ducts."""
    return abs(c.x) > 0.45 and mx.z < 0.52 and min(abs(c.y - y) for y in WHEEL_Y.values()) < 0.3


def part_at(c, mn, mx):
    """Part for a piece of black hardware, by where it is."""
    ax = abs(c.x)
    if near_wheel(c, mx):
        return f"brake_{corner(c)}"
    if c.y < -1.45 and mx.z < 0.16:
        return "splitter"
    if c.y > 1.45 and mx.z < 0.36 and ax < 0.72:
        return "diffuser"
    if mn.y > 1.45 and mn.z > 0.775:
        return "wing"  # wing and its swan-neck mounts
    if 0.45 < ax < 0.78 and -1.78 < c.y < -1.4 and 0.4 < c.z < 0.65:
        return f"headlight_{side(c.x)}"
    if ax < 0.48 and c.y < -1.78 and 0.27 < c.z < 0.55:
        return "grille"
    if c.y < -1.25 and c.z < 0.6:
        return "bumper_front"
    if c.y < -0.3 and ax < 0.5 and mn.z > 0.55:
        return "hood"
    if c.y > 1.45 and mx.z < 0.62:
        return "bumper_rear"
    if c.y > 0.85 and mn.z > 0.6 and ax < 0.55:
        return "decklid"
    if mn.z > 0.98 and ax < 0.5:
        return "roof"
    return "body"


def classify_panel(c, mn, mx):
    """One UV island of the painted shell -> (part, role)."""
    ax = abs(c.x)
    s = side(c.x)
    if ax < 0.1 and c.y < -1.9 and 0.28 < c.z < 0.52:
        return "grille", "keep_badge_grille_star"  # painted geometry; the star itself is drawn in the livery
    if c.y < -1.45 and mx.z < 0.16:
        return "splitter", "trim"
    if c.y > 1.4 and mx.z < 0.36 and ax < 0.72:
        return "diffuser", "trim"
    if c.y > 1.3 and mx.z <= 0.62:
        return "bumper_rear", "paint"
    if c.y > 0.85 and mn.z > 0.6 and ax < 0.55:
        return "decklid", "paint"  # the hatch: surround of the rear glass, ducktail, panel under the wing
    if mn.z > 0.98 and ax < 0.52 and -0.1 < c.y < 0.95:
        return "roof", "paint"
    if c.y < -0.3 and mn.z > 0.55 and ax < 0.5:
        return "hood", "paint"
    if -1.65 < c.y < -0.15 and ax > 0.5 and mn.z > 0.2:
        return f"fender_f{s}", "paint"  # fender incl. the louvred vent behind the wheel
    if c.y < -1.3:
        return "bumper_front", "paint"
    return "body", "paint"


# Regions of the decal sheet (EXT_Details, 1024 px, y down) -> what they are.
DETAIL_REGIONS = [
    ((0, 0, 300, 130), "badge_amg"),  # AMG plates (rear corners)
    ((720, 0, 1024, 130), "badge_amg"),
    ((630, 630, 1024, 1024), "badge_wreath"),  # "Mercedes-Benz" laurel badge (nose)
    ((0, 460, 170, 690), "drop"),  # yellow window marker
    ((20, 800, 320, 900), "drop"),  # fuel-filler sticker (third-party text)
]


def detail_kind(px, py):
    for (x0, y0, x1, y1), what in DETAIL_REGIONS:
        if x0 <= px <= x1 and y0 <= py <= y1:
            return what
    return "trim"


def classify(kind, parents, c, mn, mx, uv_c):
    """(part, role) for one connected island. Role None drops the island;
    a role starting with "keep" keeps a (cropped) copy of the source material."""
    s = side(c.x)
    door = "_DOOR_L" in parents or "_DOOR_R" in parents

    if kind == "drop":
        return None, None
    if kind == "interior":
        if "belt_off" in parents:
            return None, None  # the model carries the belts twice: buckled and unbuckled
        if door:
            return f"door_{s}", "interior"
        return "body", "interior"

    # ---- wheels and brakes -------------------------------------------------------
    if kind == "rim":
        return f"wheel_{corner(c)}", "rim"
    if kind == "tyre":
        return f"wheel_{corner(c)}", "tire"
    if kind == "disc":
        return f"brake_{corner(c)}", "disc"
    if "CALIPER" in parents or "CAL_MARK" in parents:
        return f"brake_{corner(c)}", "caliper"

    # ---- doors and mirrors -------------------------------------------------------
    if kind == "mirror":
        # mirror glass outside; the rear-view mirror in the cabin is interior
        return (f"mirror_{s}", "chrome") if abs(c.x) > 0.7 else ("body", "interior")
    if door:
        if kind == "paint":
            if mx.x - mn.x < 0.25 and mn.z > 0.74 and mx.y < 0.12 and abs(c.x) > 0.75:
                return f"mirror_{s}", "paint"  # mirror housing
            return f"door_{s}", "paint"
        if "MIRROR" in parents:
            return f"mirror_{s}", "trim"
        if kind == "reflector":
            return f"mirror_{s}", "light_reflector"  # indicator in the mirror
        if kind == "lens_front":
            return f"mirror_{s}", "light_glass"
        if kind == "glass":
            return f"door_{s}", "glass"
        if kind == "details":
            return None, None  # yellow marker sticker on the door glass
        return f"door_{s}", "trim"

    # ---- lamps -------------------------------------------------------------------
    if kind in ("lens_front", "emit_front", "indicator", "reflector"):
        role = {
            "lens_front": "light_glass",
            "emit_front": "light_emissive_front",
            "indicator": "light_reflector",
            "reflector": "light_reflector",
        }[kind]
        return f"headlight_{s}", role
    if kind in ("lens_rear", "emit_rear", "lamp_rear"):
        if abs(c.x) < 0.2:
            return "decklid", "light_emissive_rear"  # centre brake light
        if c.z < 0.45:
            return "bumper_rear", "light_emissive_rear"  # reversing / fog lights low in the bumper
        if kind == "lens_rear":
            return f"taillight_{s}", "light_glass"
        if kind == "lamp_rear" and mx.x - mn.x > 0.3 and mx.z - mn.z > 0.06:
            return f"taillight_{s}", "light_reflector"  # lamp body
        return f"taillight_{s}", "light_emissive_rear"
    # ---- glass -------------------------------------------------------------------
    if kind == "glass":
        return ("glass_windshield" if c.y < 0.5 else "glass_rear"), "glass"
    if kind == "banner":
        return "glass_windshield", "keep_banner"  # AMG sun strip

    # ---- badges ------------------------------------------------------------------
    if kind == "chrome":
        if abs(c.x) < 0.05 and c.y > 1.85:
            return "decklid", "keep_badge_star"  # chrome star on the hatch
        if 0.3 < c.x < 0.37 and c.y < -1.85 and 0.36 < c.z < 0.41:
            return "grille", "keep_badge_amg"  # chrome AMG letters in the grille
        return part_at(c, mn, mx), "chrome"
    if kind == "details":
        what = detail_kind(*uv_c)
        if what == "drop":
            return None, None
        if what == "badge_wreath":
            return "bumper_front", "keep_badge_wreath"
        if what == "badge_amg":
            return "bumper_rear", "keep_badge_amg_plate"
        return part_at(c, mn, mx), "trim"  # bolts, hood pins, vent meshes

    if kind == "exhaust":
        return "exhaust", "chrome"
    if kind == "mesh":
        return part_at(c, mn, mx), "trim"

    # ---- painted shell -----------------------------------------------------------
    if kind == "paint":
        if mn.y > 1.45 and mn.z > 0.8:
            return "wing", "carbon"
        return "PANEL", None  # split by UV island, see classify_panel

    # ---- black hardware ----------------------------------------------------------
    if kind == "mech":
        if "WIPER" in parents:
            return "body", "trim"
        part = part_at(c, mn, mx)
        if part == "grille" and abs(c.x) < 0.12 and c.y < -1.88 and mx.z - mn.z > 0.15:
            return "grille", "chrome"  # ring of the grille star
        return part, "trim"

    return "body", "trim"


# ------------------------------------------------------------------ processing

EPS = 0.0015


def union_find(n):
    parent = list(range(n))

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a

    return parent, find


def islands_by_position(mesh):
    """Label every polygon with an island id. Edges are matched by position, so
    vertices duplicated along UV/normal seams still connect - without welding."""
    key = [(round(v.co.x / EPS), round(v.co.y / EPS), round(v.co.z / EPS)) for v in mesh.vertices]
    parent, find = union_find(len(mesh.polygons))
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


def islands_by_uv(mesh, faces):
    """Split a set of polygons along UV seams: polygons connect only through
    shared vertex *indices* (the importer duplicates vertices along UV seams)."""
    parent, find = union_find(len(mesh.vertices))
    for f in faces:
        vs = mesh.polygons[f].vertices
        for v in vs[1:]:
            ra, rb = find(vs[0]), find(v)
            if ra != rb:
                parent[ra] = rb
    groups = defaultdict(list)
    for f in faces:
        groups[find(mesh.polygons[f].vertices[0])].append(f)
    return list(groups.values())


def bounds(mesh, faces):
    xs, ys, zs = [], [], []
    for f in faces:
        for vi in mesh.polygons[f].vertices:
            co = mesh.vertices[vi].co
            xs.append(co.x)
            ys.append(co.y)
            zs.append(co.z)
    mn = Vector((min(xs), min(ys), min(zs)))
    mx = Vector((max(xs), max(ys), max(zs)))
    return (mn + mx) / 2, mn, mx


def uv_centre_px(mesh, faces, size=1024):
    """Centre of the faces' UVs, in pixels of a `size` texture (y down), wrapped into the tile."""
    if not mesh.uv_layers:
        return (0, 0)
    uv = mesh.uv_layers[0].data
    us, vs = [], []
    for f in faces:
        for li in mesh.polygons[f].loop_indices:
            us.append(uv[li].uv.x)
            vs.append(uv[li].uv.y)
    u = (min(us) + max(us)) / 2
    v = (min(vs) + max(vs)) / 2
    return ((u % 1) * size, (1 - (v % 1)) * size)


def parent_names(obj):
    names = []
    o = obj
    while o:
        names.append(o.name)
        o = o.parent
    return "/".join(names)


# ------------------------------------------------------------ texture cropping

_crop_cache = {}


def image_pixels(img):
    if img.name not in _crop_cache:
        arr = np.empty(img.size[0] * img.size[1] * 4, dtype=np.float32)
        img.pixels.foreach_get(arr)
        _crop_cache[img.name] = arr.reshape(img.size[1], img.size[0], 4)
    return _crop_cache[img.name]


def crop_keep_material(piece, source, name):
    """Give `piece` its own copy of `source` whose image textures hold only the
    UV region the piece uses (padded), and remap the piece's UVs into it.
    Textures driven through a mapping node (tiling flake/normal maps) are dropped."""
    uvl = piece.uv_layers[0].data
    us = np.array([d.uv.x for d in uvl])
    vs = np.array([d.uv.y for d in uvl])
    su, sv = np.floor(us.min()), np.floor(vs.min())
    us, vs = us - su, vs - sv
    mat = source.copy()
    mat.name = name
    region = None
    for node in list(mat.node_tree.nodes):
        if node.type != "TEX_IMAGE" or not node.image:
            continue
        if node.inputs["Vector"].is_linked:
            mat.node_tree.nodes.remove(node)  # tiled (texture transform): can't be cropped
            continue
        img = node.image
        w, h = img.size
        pad = max(4, int(0.02 * max(w, h)))
        x0 = max(0, int(us.min() * w) - pad)
        x1 = min(w, int(np.ceil(us.max() * w)) + pad)
        y0 = max(0, int(vs.min() * h) - pad)
        y1 = min(h, int(np.ceil(vs.max() * h)) + pad)
        px = image_pixels(img)[y0:y1, x0:x1].copy()
        out = bpy.data.images.new(f"{name}_{img.name.split('.')[0]}", x1 - x0, y1 - y0, alpha=True)
        out.pixels.foreach_set(px.ravel())
        out.filepath_raw = f"{TMP}/{out.name}.png"
        out.file_format = "PNG"
        out.save()
        node.image = out
        region = region or (x0 / w, x1 / w, y0 / h, y1 / h)
    if region:
        rx0, rx1, ry0, ry1 = region
        for d, u, v in zip(uvl, us, vs):
            d.uv = ((u - rx0) / (rx1 - rx0), (v - ry0) / (ry1 - ry0))
    # drop the normal-map chain if its texture was removed
    for node in list(mat.node_tree.nodes):
        if node.type == "NORMAL_MAP" and not node.inputs["Color"].is_linked:
            mat.node_tree.nodes.remove(node)
    return mat


# --------------------------------------------------------------------- the run

pieces = defaultdict(list)  # node name -> [objects]
report = defaultdict(int)
dropped = 0

sources = [o for o in bpy.data.objects if o.type == "MESH"]
for src in sources:
    material = src.material_slots[0].material
    kind = SOURCE_KIND[material]
    parents = parent_names(src)

    mesh = src.data.copy()
    mesh.transform(src.matrix_world)
    if src.matrix_world.determinant() < 0:
        mesh.flip_normals()

    label = islands_by_position(mesh)
    groups = defaultdict(list)
    for i, root in enumerate(label):
        groups[root].append(i)

    face_part = [None] * len(mesh.polygons)
    face_role = [None] * len(mesh.polygons)
    for faces in groups.values():
        c, mn, mx = bounds(mesh, faces)
        part, role = classify(kind, parents, c, mn, mx, uv_centre_px(mesh, faces))
        if part == "PANEL":
            for sub in islands_by_uv(mesh, faces):
                p, r = classify_panel(*bounds(mesh, sub))
                for f in sub:
                    face_part[f], face_role[f] = p, r
            continue
        for f in faces:
            face_part[f], face_role[f] = part, role

    names = sorted({(face_part[i], face_role[i]) for i in range(len(face_part)) if face_part[i]}, key=str)
    dropped += sum(1 for p in face_part if p is None)
    for part, role in names:
        matname = role
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bm.faces.ensure_lookup_table()
        drop = [f for f in bm.faces if (face_part[f.index], face_role[f.index]) != (part, role)]
        bmesh.ops.delete(bm, geom=drop, context="FACES")
        piece = bpy.data.meshes.new(f"{part}__{matname}")
        bm.to_mesh(piece)
        bm.free()
        piece.materials.clear()
        if role.startswith("keep"):
            textured = any(n.type == "TEX_IMAGE" for n in material.node_tree.nodes) if material.use_nodes else False
            mat = crop_keep_material(piece, material, matname) if textured else material.copy()
            mat.name = matname
            piece.materials.append(mat)
        else:
            piece.materials.append(role_material(role))
            # role materials are untextured: drop UVs and colours to save space
            while piece.uv_layers:
                piece.uv_layers.remove(piece.uv_layers[0])
            while piece.color_attributes:
                piece.color_attributes.remove(piece.color_attributes[0])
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
        # keep_* pieces each carry their own cropped material; joining keeps per-face materials
        with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs):
            bpy.ops.object.join()
    obj = objs[0]
    obj.name = name
    obj.data.name = name
    obj.parent = root
    print(f"PART {name:40s} tris={report[name]:7d} mats={len(obj.data.materials)}")
print(f"TOTAL tris={sum(report.values())} nodes={len(pieces)} dropped_faces={dropped}")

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
