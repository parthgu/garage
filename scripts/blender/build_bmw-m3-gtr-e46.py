"""Build the BMW M3 GTR (E46) GLB from the Sketchfab download.

Source: "BMW M3 GTR E46 Street ACschnitzer BlackEdition" by Alex.Ka., CC-BY-NC-4.0
        https://sketchfab.com/3d-models/bmw-m3-gtr-e46-street-acschnitzer-blackedition-7f060f9d44b74c34a5184399a6cfc6d7
        (download the glTF, unzip to public/models/local/bmw-m3-gtr-e46/source/ - git-ignored)

Usage (Blender 4.2+ LTS, headless):

    blender -b --factory-startup -P scripts/blender/build_bmw-m3-gtr-e46.py -- \
        --src public/models/local/bmw-m3-gtr-e46/source/scene.gltf --out /tmp/m3-source.glb

normally via scripts/build-bmw-m3-gtr-e46.sh (see docs/MODEL.md).

What it does
------------
Like the M4's download, this one is organised by *material* (one mesh per
material, 56 of them), not by part. Unlike the M4, the painted shell is a
single connected mesh - hood, doors, fenders, bumpers and decklid are not
separate islands. But the model draws its shut lines with thin alpha-textured
strips (material "stitch"), so the real seam positions are known, and the
shell already has edges along them. So this script:

  1. imports the glTF and bakes every mesh into world space (flattening the
     Sketchfab wrapper nodes), and drops the studio props (floor, backdrop,
     shadow plane) and one dashboard decal,
  2. classifies every face of the shell (and of the seam strips) into a part by
     where it is relative to those seams (`shell_part`),
  3. classifies everything else by connected island - where it is and what it
     is made of (`classify`), splitting left/right and front/rear,
  4. gives every piece a *role* material (`paint`, `glass`, `rim`, ...), which
     the app shades itself - that is what keeps the car satin black. Badges,
     plates, lamp internals and the grille meshes keep their original
     textured materials (`keep_*`),
  5. joins pieces into one node per part + material, named `<part>__<material>`
     (the naming convention the app binds by, so no part map is needed).

Coordinates below are the model's own units after import (Blender, Z up):
metres, the nose points to -Y, the car's right-hand side is -X (the steering
wheel is on +X, the car's left: a left-hand-drive car). Front axle at
y = -1.49, rear axle at y = +1.31, wheel centres at z = 0.32.
"""

import sys
from collections import defaultdict

import bmesh
import bpy
import numpy as np

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


SRC = arg("--src")
OUT = arg("--out", "m3-gtr-source.glb")
if not SRC:
    raise SystemExit("usage: blender -b -P build_bmw-m3-gtr-e46.py -- --src scene.gltf --out out.glb")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

# ------------------------------------------------------------------- materials

# Every source material by name -> what it is. Unknown names fall back to "trim"
# (and are reported, so a different download shows up instead of passing silently).
KIND = {
    "BMW_M3_GTR_E46_Street_ACschnitzer_BlackEdition_by_Alex_Ka": "shell",
    "stitch": "seam",  # alpha strips that draw the shut lines
    "bodyblack": "bodyblack",  # roof insert + rear wing
    "blackplastic": "plastic",
    "blackmatte": "matte",
    "blackchrome": "blackchrome",
    "blackaluminium": "suspension",
    "detailsplastic": "suspension",
    "detailsmatte": "under",
    "bottom": "under",
    "chrome": "chrome",
    "detailschrome": "detailchrome",
    "mirror": "mirrorglass",
    "handle": "handle",
    # wheels and brakes
    "tireprotector": "tire",
    "tireside": "tire",
    "rim2": "rim",
    "material": "rim",  # rim face, carbon-look texture
    "rimbolts": "rim",
    "rimlogo": "rimlogo",
    "brakedisc": "disc",
    "suport": "caliper",
    # glass
    "windoF": "glass",
    "windoR": "glass",
    "headlightglass": "lampglass",
    # lamps (keep their artwork)
    "headP": "headlamp",
    "headlight": "headlamp",
    "sideturn1": "headlamp",
    "sideturn2": "repeater",
    "taillight": "taillamp",
    "midbrakelight": "cabinlamp",
    "platelamps": "platelamp",
    "plateredlamp": "platelamp",
    # badges, plates, decals (keep their artwork)
    "emblem": "badge",
    "ACschnitzer": "badge",
    "nurburgring": "badge",
    "plateF": "plate",
    "plateR": "plate",
    "platelogo": "plate",
    # mesh grilles (textured, keep)
    "grill1": "mesh_front",
    "grill2": "mesh_rear",
    "grill3": "mesh_gill",
    "grill4": "mesh_hood",
    "radiator": "kidney",
    "radiatorgrillblack": "kidney",
    # exhaust
    "exaustbronze": "tip",
    "exaustchrome": "tip",
    "exaustcarbon": "tipcarbon",
    "exhausthole": "tiphole",
    "logoakrapovic": "badge",
    # cabin
    "interior": "interior",
    "mats": "interior",
    # not part of the car
    "floor": "DROP",
    "back": "DROP",
    "carshadow": "DROP",
    "playboy": "DROP",  # a magazine-cover decal on the dashboard
}

# kinds that keep their original (textured) material, and the name it is exported under
KEEP = {
    "headlamp": "keep_light",
    "repeater": "keep_light",
    "taillamp": "keep_light",
    "cabinlamp": "keep_light",
    "platelamp": "keep_light",
    "badge": "keep_badge",
    "rimlogo": "keep_badge",
    "plate": "keep_plate",
    "mesh_front": "keep_mesh",
    "mesh_rear": "keep_mesh",
    "mesh_gill": "keep_mesh",
    "mesh_hood": "keep_mesh",
    "handle": "keep_handle",
}

SOURCE_KIND = {}
unknown = []
for _m in list(bpy.data.materials):
    kind = KIND.get(_m.name)
    if kind is None:
        unknown.append(_m.name)
        kind = "trim"
    SOURCE_KIND[_m] = kind
    # rename the source materials out of the way: role materials must own their names exactly
    _m.name = f"src_{_m.name}"
if unknown:
    print("UNKNOWN MATERIALS (treated as trim):", ", ".join(unknown))

_roles = {}


def role_material(role):
    if role not in _roles:
        m = bpy.data.materials.new(role)
        m.use_nodes = False
        _roles[role] = m
    return _roles[role]


# ------------------------------------------------------------- texture cleanup

# The "ACschnitzer" texture is an atlas: the AC Schnitzer badge lettering, plus a
# magazine-cover decal that only the dropped "playboy" material samples. Keep the
# texels inside the badge's own UV bounds (plus a small margin) and blank the rest
# before the image ships.


def blank_outside_uvs(material_name, margin=0.01):
    users = [o for o in bpy.data.objects if o.type == "MESH" and o.material_slots and o.material_slots[0].material and o.material_slots[0].material.name == material_name]
    us, vs = [], []
    for o in users:
        for loop_uv in o.data.uv_layers.active.data:
            us.append(loop_uv.uv[0])
            vs.append(loop_uv.uv[1])
    if not us:
        return
    u0, u1, v0, v1 = min(us) - margin, max(us) + margin, min(vs) - margin, max(vs) + margin
    for node in bpy.data.materials[material_name].node_tree.nodes:
        if node.type == "TEX_IMAGE" and node.image:
            img = node.image
            w, h = img.size
            px = np.empty(w * h * 4, dtype=np.float32)
            img.pixels.foreach_get(px)
            px = px.reshape(h, w, 4)  # rows run bottom-up, like Blender's v
            keep = np.zeros((h, w), dtype=bool)
            keep[max(0, int(v0 * h)) : min(h, int(np.ceil(v1 * h))), max(0, int(u0 * w)) : min(w, int(np.ceil(u1 * w)))] = True
            px[~keep, :3] = 0.0
            img.pixels.foreach_set(px.ravel())
            img.update()
            print(f"BLANKED {img.name} outside u[{u0:.2f},{u1:.2f}] v[{v0:.2f},{v1:.2f}]")


blank_outside_uvs("src_ACschnitzer")

# ------------------------------------------------------------------ geometry

FRONT_AXLE, REAR_AXLE, AXLE_Z = -1.49, 1.31, 0.32


def side(x):
    """The car's own left/right: its right-hand side is -X."""
    return "r" if x < 0 else "l"


def lerp_table(table, t):
    """Piecewise-linear lookup in [(t, value), ...] sorted by t; clamped at the ends."""
    if t <= table[0][0]:
        return table[0][1]
    for (t0, v0), (t1, v1) in zip(table, table[1:]):
        if t <= t1:
            return v0 + (v1 - v0) * (t - t0) / (t1 - t0)
    return table[-1][1]


# Shut lines, read off the "stitch" seam strips (see docs/MODEL.md).
# Hood side seam: |x| of the hood edge along y.
HOOD_EDGE = [(-1.99, 0.71), (-1.82, 0.73), (-1.72, 0.74), (-1.61, 0.765), (-1.49, 0.775), (-1.31, 0.795), (-1.13, 0.805), (-1.01, 0.815)]
# Hood rear edge (at the cowl): y along |x|.
HOOD_REAR = [(0.0, -1.12), (0.40, -1.12), (0.80, -0.90)]
HOOD_LIP_Z = 0.635  # hood front edge above the headlights
NOSE_X = 0.335  # between the headlights the hood drops down to the bumper
BUMPER_F_Z = 0.475  # front bumper top seam
BUMPER_F_Y = -1.795  # front bumper ends just ahead of the wheel arch
DOOR_FRONT = -0.81
# door rear shut line: y along z (it rounds off towards the sill)
DOOR_REAR = [(0.20, 0.33), (0.25, 0.36), (0.28, 0.40), (0.34, 0.435), (0.45, 0.47), (0.60, 0.515), (1.0, 0.52)]
DOOR_BOTTOM, DOOR_TOP = 0.195, 0.895
BUMPER_R_Z = 0.615  # rear bumper top seam
BUMPER_R_Y = 1.50
# decklid side seam: |x| along y, and its bottom edge between the taillights
DECK_EDGE = [(1.64, 0.69), (1.77, 0.68), (1.98, 0.66), (2.15, 0.64)]
DECK_FRONT_Y = 1.63
DECK_FACE_X = 0.555  # below the top, the lid is the panel between the taillights
DECK_BOTTOM_Z = 0.612  # down to the rear bumper seam


def shell_part(p):
    """Part for one face of the painted shell (or of a seam strip), by face centre."""
    x, y, z = p
    ax, s = abs(x), side(x)
    # ---- front
    if y < -0.80 and z > HOOD_LIP_Z - 0.02 and y < lerp_table(HOOD_REAR, ax) and ax < lerp_table(HOOD_EDGE, y):
        return "hood"
    if y < -1.95 and ax < NOSE_X and z > BUMPER_F_Z:
        return "hood"  # the nose between the headlights carries the kidneys
    if y < BUMPER_F_Y and z < BUMPER_F_Z + 0.005:
        return "bumper_front"
    if y < BUMPER_F_Y - 0.06 and z < 0.52 and ax < 0.86:
        return "bumper_front"  # bumper corner under the headlight
    if y < DOOR_FRONT and z > 0.15:
        if y < -1.85 and z < HOOD_LIP_Z and ax > NOSE_X:
            return f"fender_f{s}"  # around the headlight
        if ax > lerp_table(HOOD_EDGE, y) - 0.01 and (y < -0.86 or z < 0.86):
            return f"fender_f{s}"
    # ---- doors
    if ax > 0.78 and DOOR_BOTTOM < z < DOOR_TOP and DOOR_FRONT < y < lerp_table(DOOR_REAR, z):
        return f"door_{s}"
    # ---- rear
    if y > DECK_FRONT_Y and z > 0.86 and ax < lerp_table(DECK_EDGE, y):
        return "decklid"
    if y > 2.05 and ax < DECK_FACE_X and DECK_BOTTOM_Z < z <= 0.95:
        return "decklid"
    if y > BUMPER_R_Y and z < BUMPER_R_Z:
        return "bumper_rear"
    return "body"


def wheel_zone(c):
    """Front or rear axle whose wheel well this point sits in, else None."""
    for axle, tag in ((FRONT_AXLE, "f"), (REAR_AXLE, "r")):
        if abs(c[0]) > 0.55 and abs(c[1] - axle) < 0.42 and c[2] < 0.72:
            return tag
    return None


def classify(kind, c, mn, mx, nfaces):
    """(part, role) for one island. c = bbox centre, mn/mx = bbox corners.
    A role of None keeps the source material."""
    x, y, z = c
    ax, s = abs(x), side(x)
    wide = mx[0] - mn[0] > 0.5 and mn[0] < 0 < mx[0]  # spans the centreline
    ext_y = mx[1] - mn[1]
    radial = max(ext_y, mx[2] - mn[2])

    # ---- wheels and brakes ------------------------------------------------------
    axle = wheel_zone(c)
    if axle:
        corner = f"{axle}{s}"
        if kind == "tire":
            return f"wheel_{corner}", "tire"
        if kind == "rim":
            return f"wheel_{corner}", "rim"
        if kind == "rimlogo":
            return f"wheel_{corner}", None
        if kind == "disc":
            return f"brake_{corner}", "disc"
        if kind == "caliper":
            return f"brake_{corner}", "caliper"
        if kind in ("chrome", "blackchrome", "detailchrome", "matte", "plastic"):
            if ext_y > 0.68:
                return "body", "trim"  # wheel-arch liner
            hub = FRONT_AXLE if axle == "f" else REAR_AXLE
            if ((y - hub) ** 2 + (z - AXLE_Z) ** 2) ** 0.5 > 0.34:
                # bolts around the wide-body arch flares
                return (f"fender_f{s}" if axle == "f" else "body"), "chrome"
            if ax >= 0.855 or radial > 0.2:
                return f"wheel_{corner}", "rim"  # hub, nuts, valve, rim barrel
            if ax >= 0.72:
                return f"brake_{corner}", "caliper"  # caliper hardware
        if kind == "suspension":
            return "body", "trim"

    # ---- shell bits that are their own islands --------------------------------------
    if kind == "shell":
        if ax > 0.8 and -0.65 < y < -0.44 and 0.86 < z < 1.04:
            return f"mirror_{s}", "paint"
        if wide and y < -2.2 and z < 0.5:
            return "bumper_front", "paint"  # number-plate recess
        return "SHELL", "paint"
    if kind == "seam":
        return "SHELL", None

    # ---- mirrors ----------------------------------------------------------------------
    if ax > 0.78 and -0.66 < y < -0.44 and 0.86 < z < 1.04:
        if kind == "mirrorglass":
            return f"mirror_{s}", "chrome"
        return f"mirror_{s}", "trim"
    if kind == "mirrorglass":
        return "body", "interior"  # rear-view mirror

    # ---- roof and wing ----------------------------------------------------------------
    if kind == "bodyblack":
        if y > 1.85:
            return "wing", "carbon"
        return "roof", "paint"

    # ---- glass --------------------------------------------------------------------------
    if kind == "glass":
        if wide:
            return ("glass_windshield" if y < 0.3 else "glass_rear"), "glass"
        return f"glass_side_{s}", "glass"

    # ---- lamps --------------------------------------------------------------------------
    if kind in ("headlamp", "lampglass"):
        return f"headlight_{s}", ("light_glass" if kind == "lampglass" else None)
    if kind == "taillamp":
        return ("decklid" if ax < DECK_FACE_X else f"taillight_{s}"), None
    if kind == "repeater":
        return f"fender_f{s}", None
    if kind == "cabinlamp":
        return "body", None
    if kind == "platelamp":
        return "decklid", None

    # ---- badges, plates -----------------------------------------------------------------
    if kind in ("badge", "plate"):
        if y < -2.0:
            if z > 0.64:
                return "hood", None  # roundel on the nose
            if kind == "badge" and ax < 0.32 and z > 0.5:
                return "grille", None  # AC Schnitzer badge on the kidney
            return "bumper_front", None
        if y > 2.1:
            if z > 0.4 and ax < 0.62:
                return "decklid", None
            return "exhaust", None  # tailpipe logos
        return "body", None

    # ---- grilles ------------------------------------------------------------------------
    if kind in ("kidney",):
        return "grille", "trim"
    if kind == "mesh_front":
        return "grille", None
    if kind == "mesh_hood":
        return "hood", None
    if kind == "mesh_gill":
        return f"gill_{s}", None
    if kind == "mesh_rear":
        return "bumper_rear", None  # vents in the rear bumper (there is no separate diffuser)

    # ---- exhaust ------------------------------------------------------------------------
    if kind == "tip":
        return "exhaust", "chrome"
    if kind == "tipcarbon":
        return "exhaust", "carbon"
    if kind == "tiphole":
        return "exhaust", "trim"

    if kind == "handle":
        return (f"door_{s}" if ax > 0.85 else "bumper_front"), None

    # ---- black trim, by position --------------------------------------------------------
    if kind in ("plastic", "matte", "blackchrome", "detailchrome", "chrome", "trim"):
        role = "chrome" if kind in ("blackchrome", "detailchrome", "chrome") else "trim"
        if y > 1.8 and z < 0.36 and ax < 0.45:
            return "exhaust", role  # tailpipes and the pipes leading to them
        if y < -2.1 and 0.46 < z < 0.66 and ax < 0.32:
            return "grille", role  # kidney surrounds, badge plinth
        if y < -1.86 and 0.48 < z < 0.66 and 0.33 < ax < 0.86:
            return f"headlight_{s}", "light_housing"
        if y < -2.05 and z < 0.48:
            return "bumper_front", role  # splitter, plate frame and screws
        if y > 1.95 and 0.6 < z < 0.9 and 0.36 < ax < 0.82 and nfaces < 120:
            return "SPLIT:taillens", "light_housing"
        if y > 2.05 and 0.62 < z < 1.0 and ax < 0.62:
            return "decklid", role  # plate frame, plate-lamp housing, badge backing
        if y > 1.9 and z < 0.6:
            return "bumper_rear", role
        # the cabin: dash, console, steering wheel, seats
        if ax < 0.8 and -1.15 < y < 1.85 and 0.2 < z < 1.2 and mx[2] < 1.22:
            return "body", "interior"
        return "body", role

    if kind == "interior":
        return "body", "interior"
    if kind == "under":
        return "body", "trim"
    if kind == "suspension":
        return "body", "trim"
    if kind in ("tire", "rim", "disc", "caliper", "rimlogo"):
        return "body", "trim"  # nothing should land here; reported below
    return "body", "trim"


def split_faces(how, p):
    """Face-by-face refinement for islands that straddle two parts."""
    if how == "taillens":
        # one smoked lens per side, spanning the fixed lamp and the part on the decklid
        return "decklid" if abs(p[0]) < DECK_FACE_X else f"taillight_{side(p[0])}"
    return "body"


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


# roles whose pieces get explicit back faces (see below)
TWO_SIDED = {"paint", "trim", "carbon", "interior"}

pieces = defaultdict(list)  # node name -> [objects]
report = defaultdict(int)
dropped = 0

sources = [o for o in bpy.data.objects if o.type == "MESH"]
for src in sources:
    material = src.material_slots[0].material
    kind = SOURCE_KIND[material]
    if kind == "DROP":
        dropped += sum(len(p.vertices) - 2 for p in src.data.polygons)
        continue

    mesh = src.data.copy()
    mesh.transform(src.matrix_world)
    if src.matrix_world.determinant() < 0:
        mesh.flip_normals()

    label = islands_of(mesh)
    groups = defaultdict(list)
    for i, root in enumerate(label):
        groups[root].append(i)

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
        mn = (min(xs), min(ys), min(zs))
        mx = (max(xs), max(ys), max(zs))
        c = tuple((a + b) / 2 for a, b in zip(mn, mx))
        part, role = classify(kind, c, mn, mx, len(faces))
        for f in faces:
            fc = tuple(mesh.polygons[f].center)
            if part == "SHELL":
                face_part[f] = shell_part(fc)
            elif part.startswith("SPLIT:"):
                face_part[f] = split_faces(part[6:], fc)
            else:
                face_part[f] = part
            face_role[f] = role

    names = sorted({(face_part[i], face_role[i]) for i in range(len(face_part))}, key=str)
    for part, role in names:
        matname = role if role else KEEP.get(kind, f"keep_{kind}")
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
            piece.materials.append(material)
        obj = bpy.data.objects.new(piece.name, piece)
        bpy.context.scene.collection.objects.link(obj)
        pieces[f"{part}__{matname}"].append(obj)
        report[f"{part}__{matname}"] += sum(len(p.vertices) - 2 for p in piece.polygons)
        if role in TWO_SIDED:
            # The source materials are double-sided and the model relies on it: the
            # wheel-arch flares, sills and liners are single sheets seen from both
            # sides. The app's role materials are single-sided, so add the back faces.
            back = piece.copy()
            back.flip_normals()
            bobj = bpy.data.objects.new(piece.name, back)
            bpy.context.scene.collection.objects.link(bobj)
            pieces[f"{part}__{matname}"].append(bobj)
            report[f"{part}__{matname}"] += sum(len(p.vertices) - 2 for p in back.polygons)

# ------------------------------------------------------------------ materials out

# Several source materials can collapse into one keep_* name (all the lamp
# materials are "keep_light", for instance) - they stay separate materials, so
# give each its own exported name: keep_<what>_<source>.
for m in list(bpy.data.materials):
    if m.name.startswith("src_") and m in SOURCE_KIND:
        kind = SOURCE_KIND[m]
        m.name = f"{KEEP.get(kind, f'keep_{kind}')}_{m.name[4:]}"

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
    print(f"PART {name:40s} tris={report[name]:7d}")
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
