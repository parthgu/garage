"""Build the Mercedes-AMG GT3 Evo GLB from the Sketchfab download.

Source: "Mercedes AMG GT3 Evo 2020 | www.vecarz.com" by vecarz, CC-BY-4.0
        https://sketchfab.com/3d-models/mercedes-amg-gt3-evo-2020-wwwvecarzcom-39e77243109f4e5cb7134b6f31c8f619
        (download the glTF, unzip to public/models/local/mercedes-amg-gt3-evo/src/ - git-ignored)

Usage (Blender 4.2+ LTS, headless):

    blender -b --factory-startup -P scripts/blender/build_mercedes_amg_gt3_evo.py -- \
        --src public/models/local/mercedes-amg-gt3-evo/src/scene.gltf --out /tmp/gt3-source.glb [--tmp dir]

then scripts/optimize-model.mjs (scripts/build-mercedes-amg-gt3-evo.sh does both).

What it does
------------
Same idea as build_m4.py: the download is organised by *material*, the app needs
it organised by *part*. On this model most body panels are already separate
islands of the livery mesh (hood, front bumper, fenders, doors, mirrors, rear
bumper, decklid, wing); only the central shell (roof, pillars, quarters, sills)
is one piece, and it is split along its **UV seams**, which follow the shut lines.

  * The race livery (team and sponsor logos, number, stripes, the big AMG
    lettering) lives in the paint texture and simply becomes black with the
    `paint` role; the tyre sidewall branding goes with the `tire` role.
  * Dropped: the interior sticker sheet, the windscreen/rear-window sticker
    strips and an engine-default "WorldGridMaterial" helper mesh.
  * Kept with their original look (`keep_*`): the grille badges sheet (the
    "Mercedes-Benz" laurel badge on the nose, the AMG grille badge and the
    grille meshes - the sheet holds nothing else), the lamp internals (their
    texture carries only small AMG marks), and the chrome **stars** front and
    rear, which sit on a shared detail atlas and are **cropped** into their own
    small texture.
  * The interior (cage, seat, dash, wiring) is scenery: one `body__interior` node.

Coordinates are the model's own units after import (Blender, Z up), which are
metres: the nose points to +X, the car's left-hand side is +Y, the wheel centres
are at x = +1.40 (front) and x = -1.23 (rear).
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
OUT = arg("--out", "gt3-source.glb")
TMP = arg("--tmp", "/tmp")
if not SRC:
    raise SystemExit("usage: blender -b -P build_mercedes_amg_gt3_evo.py -- --src scene.gltf --out out.glb [--tmp dir]")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

# ------------------------------------------------------------------- materials

PREFIX = "MI_Mercedes_AMG_GT3_Evo_"

# source material (without PREFIX) -> kind; anything not listed is interior
KINDS = {
    "Livery": "paint",
    "Exterior_Details": "detail",
    "Grille_Logo": "badges",
    "Lights": "lamp",
    "Lights_Glass_Inst": "lens",
    "windows_Glass_Inst": "glass",
    "Rim_Inst": "rim",
    "Tyre_Inst": "tyre",
    "Brake_Disc_Inst": "disc",
    "Caliper_Inst": "caliper",
    "Suspension_Inst": "mech",
    "Engine_Components_Inst": "mech",
    "MI_Carbon_Fiber_Tile_Tow_Normalmap_Exterior_Details": "carbon",
    "MI_Carbon_Fiber_Tile_Tow_Normalmap_Suspension": "mech",
    "MI_Carbon_Fiber_Tile_Tow_Normalmap_Engine_Components": "mech",
    "Screws_Share": "mech",
    # dropped
    "Interior_Stickers": "drop",
    "MI_Vehicle_Windows_Stickers": "drop",
    "WorldGridMaterial": "drop",
}

SOURCE_KIND = {}
for _m in list(bpy.data.materials):
    SOURCE_KIND[_m] = KINDS.get(_m.name.removeprefix(PREFIX), "interior")
    _m.name = f"src_{_m.name}"  # role materials must own their names exactly

_roles = {}


def role_material(role):
    if role not in _roles:
        m = bpy.data.materials.new(role)
        m.use_nodes = False
        _roles[role] = m
    return _roles[role]


# ------------------------------------------------------------------ classifying

FRONT_AXLE, REAR_AXLE = 1.40, -1.23


def side(y):
    """The car's own left/right: its left-hand side is +Y."""
    return "l" if y > 0 else "r"


def corner(c):
    return ("f" if c.x > 0 else "r") + side(c.y)


def part_at(c, mn, mx):
    """Part for a piece of black hardware, by where it is."""
    ay = abs(c.y)
    if c.x > 1.45 and mn.z < 0.12 and c.z < 0.22:
        return "splitter"  # checked first: its outer ends reach back beside the front wheels
    if ay > 0.5 and mx.z < 0.65 and min(abs(c.x - FRONT_AXLE), abs(c.x - REAR_AXLE)) < 0.33:
        return f"brake_{corner(c)}"  # uprights, hubs, brake ducts
    if c.x < -1.45 and mx.z < 0.45 and ay < 0.8:
        return "diffuser"
    if c.x < -1.7 and (mn.z > 0.85 or (0.35 < ay < 0.45 and mx.z > 0.95)):
        return "wing"  # wing, end plates and swan-neck mounts
    if c.x > 1.62 and 0.5 < ay < 0.95 and 0.22 < c.z < 0.72:
        return f"headlight_{side(c.y)}"
    if c.x > 2.05 and ay < 0.7 and 0.14 < c.z < 0.56:
        return "grille"
    if c.x > 1.5 and c.z < 0.7:
        return "bumper_front"
    if c.x > 0.4 and ay < 0.76 and mn.z > 0.55:
        return "hood"
    if c.x < -1.65 and 0.33 < ay < 0.9 and 0.6 < c.z < 0.8:
        return f"taillight_{side(c.y)}"
    if c.x < -1.45 and mx.z < 0.75:
        return "bumper_rear"
    if c.x < -0.9 and ay < 0.56 and mn.z > 0.68:
        return "decklid"
    if mn.z > 1.1 and ay < 0.55:
        return "roof"
    if ay > 0.8 and -0.05 < c.x < 0.25 and c.z > 0.8:
        return f"mirror_{side(c.y)}"
    return "body"


def region_at(p):
    """Face-by-face fallback for UV islands that run the length of the car (underbody tray)."""
    if p.x > 1.55:
        return "splitter" if p.z < 0.2 else "bumper_front"
    if p.x < -1.45:
        return "diffuser" if p.z < 0.45 else "bumper_rear"
    return "body"


def classify_livery(c, mn, mx):
    """One island of the painted livery (most panels are their own island)."""
    ay = abs(c.y)
    s = side(c.y)
    if ay > 0.8 and -0.1 < c.x < 0.3 and mn.z > 0.8:
        return f"mirror_{s}", "paint"
    if c.x < -1.75 and mn.z > 0.98:
        return "wing", "carbon"
    if mn.x > 1.6 or (c.x > 1.75 and mx.z < 0.7):
        return "bumper_front", "paint"
    if c.x > 0.4 and ay < 0.3 and mn.z > 0.55 and mx.y - mn.y > 0.5:
        return "hood", "paint"
    if c.x > 0.2 and ay > 0.5:
        return f"fender_f{s}", "paint"
    if -0.9 < c.x < 0.5 and ay > 0.55:
        return f"door_{s}", "paint"
    if c.x < -1.4 and mx.z < 0.75:
        return "bumper_rear", "paint"
    if c.x < -0.9 and ay < 0.56 and mn.z > 0.66:
        return "decklid", "paint"
    if mn.z > 1.1:
        return "roof", "paint"
    if mx.x - mn.x > 2.5:
        return "SHELL", None  # the central shell: split along UV seams
    return "body", "paint"


def classify_shell_panel(c, mn, mx):
    """One UV island of the central shell."""
    ay = abs(c.y)
    if mn.z > 1.1 and ay < 0.55 and c.x > -1.05:
        return "roof", "paint"  # incl. the escape hatch
    if c.x < -0.9 and ay < 0.56 and mn.z > 0.85:
        return "decklid", "paint"  # frame of the rear window
    if mn.x > -0.85 and mx.x < 0.5 and ay > 0.6 and mn.z < 0.4 and mx.z > 1.0:
        return f"door_{side(c.y)}", "paint"  # door frame
    return "body", "paint"


def classify(kind, c, mn, mx):
    """(part, role) for one connected island. Role None drops it;
    roles starting with "keep" keep (a copy of) the source material."""
    s = side(c.y)
    if kind == "drop":
        return None, None
    if kind == "interior":
        return "body", "interior"
    if kind == "rim":
        return f"wheel_{corner(c)}", "rim"
    if kind == "tyre":
        return f"wheel_{corner(c)}", "tire"
    if kind == "disc":
        return f"brake_{corner(c)}", "disc"
    if kind == "caliper":
        return f"brake_{corner(c)}", "caliper"
    if kind == "paint":
        return classify_livery(c, mn, mx)

    if kind in ("lamp", "lens"):
        role = "keep_light" if kind == "lamp" else "light_glass"
        if c.x > 0:
            return (f"headlight_{s}" if abs(c.y) > 0.45 else "bumper_front"), role
        return ("decklid" if abs(c.y) < 0.2 else f"taillight_{s}"), role

    if kind == "glass":
        if c.x < -0.9:
            return "glass_rear", "glass"
        if c.x > -0.1 and abs(c.y) < 0.4:
            return "glass_windshield", "glass"
        if -0.85 < c.x < 0.2 and abs(c.y) > 0.55:
            return f"door_{s}", "glass"
        return "body", "glass"

    if kind == "badges":
        return part_at(c, mn, mx), "keep_badge"

    if kind == "detail":
        if abs(c.y) < 0.13 and c.x > 2.2 and 0.27 < c.z < 0.53:
            return "grille", "keep_badge_star_front"
        if abs(c.y) < 0.06 and c.x < -2.12 and 0.7 < c.z < 0.79:
            return "decklid", "keep_badge_star_rear"
        if mx.x - mn.x > 1.2:
            return "REGION", "trim"
        return part_at(c, mn, mx), "trim"

    if kind == "carbon":
        if mx.x - mn.x > 1.2 and mx.z < 0.8:
            return "REGION", "carbon"  # splitter + side skirts + diffuser in one piece: split by UV island
        return part_at(c, mn, mx), "carbon"

    # mech: suspension, engine, screws
    if mx.x - mn.x > 1.2:
        return "body", "trim"
    return part_at(c, mn, mx), "trim"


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
    """Split polygons along UV seams: they connect only through shared vertex
    *indices* (the importer duplicates vertices along UV seams)."""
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


# ------------------------------------------------------------ texture cropping

_pixels = {}


def image_pixels(img):
    if img.name not in _pixels:
        arr = np.empty(img.size[0] * img.size[1] * 4, dtype=np.float32)
        img.pixels.foreach_get(arr)
        _pixels[img.name] = arr.reshape(img.size[1], img.size[0], 4)
    return _pixels[img.name]


def crop_keep_material(piece, source, name):
    """Give `piece` its own copy of `source` whose image textures hold only the
    UV region the piece uses (padded), and remap the piece's UVs into it.
    Textures on another UV map or behind a mapping node are dropped."""
    uvl = piece.uv_layers[0].data
    us = np.array([d.uv.x for d in uvl])
    vs = np.array([d.uv.y for d in uvl])
    us, vs = us - np.floor(us.min()), vs - np.floor(vs.min())
    mat = source.copy()
    mat.name = name
    region = None
    for node in list(mat.node_tree.nodes):
        if node.type != "TEX_IMAGE" or not node.image:
            continue
        if node.inputs["Vector"].is_linked:
            mat.node_tree.nodes.remove(node)
            continue
        img = node.image
        w, h = img.size
        pad = max(4, int(0.02 * max(w, h)))
        x0, x1 = max(0, int(us.min() * w) - pad), min(w, int(np.ceil(us.max() * w)) + pad)
        y0, y1 = max(0, int(vs.min() * h) - pad), min(h, int(np.ceil(vs.max() * h)) + pad)
        out = bpy.data.images.new(f"{name}_{img.name.split('.')[0]}", x1 - x0, y1 - y0, alpha=True)
        out.pixels.foreach_set(image_pixels(img)[y0:y1, x0:x1].copy().ravel())
        out.filepath_raw = f"{TMP}/{out.name}.png"
        out.file_format = "PNG"
        out.save()
        node.image = out
        region = region or (x0 / w, x1 / w, y0 / h, y1 / h)
    if region:
        rx0, rx1, ry0, ry1 = region
        for d, u, v in zip(uvl, us, vs):
            d.uv = ((u - rx0) / (rx1 - rx0), (v - ry0) / (ry1 - ry0))
    for node in list(mat.node_tree.nodes):
        if node.type == "NORMAL_MAP" and not node.inputs["Color"].is_linked:
            mat.node_tree.nodes.remove(node)
    return mat


# --------------------------------------------------------------------- the run

SINGLE_SHEET = {"splitter"}

pieces = defaultdict(list)  # node name -> [objects]
report = defaultdict(int)
dropped = 0
kept_shared = {}  # keep_* materials used as-is (one copy per source material)

for src in [o for o in bpy.data.objects if o.type == "MESH"]:
    material = src.material_slots[0].material
    kind = SOURCE_KIND[material]

    mesh = src.data.copy()
    mesh.transform(src.matrix_world)
    if src.matrix_world.determinant() < 0:
        mesh.flip_normals()

    groups = defaultdict(list)
    for i, root in enumerate(islands_by_position(mesh)):
        groups[root].append(i)

    face_part = [None] * len(mesh.polygons)
    face_role = [None] * len(mesh.polygons)
    for faces in groups.values():
        c, mn, mx = bounds(mesh, faces)
        part, role = classify(kind, c, mn, mx)
        if part in ("SHELL", "REGION"):
            # split along UV seams, then place each UV island; what is still too
            # long to place (an island running the length of the car) is cut face by face
            for sub in islands_by_uv(mesh, faces):
                b = bounds(mesh, sub)
                if part == "SHELL":
                    p, r = classify_shell_panel(*b)
                elif b[2].x - b[1].x > 1.2:
                    p, r = "FACES", role
                else:
                    p, r = part_at(*b), role
                for f in sub:
                    face_part[f] = region_at(mesh.polygons[f].center) if p == "FACES" else p
                    face_role[f] = r
            continue
        for f in faces:
            face_part[f], face_role[f] = part, role

    names = sorted({(face_part[i], face_role[i]) for i in range(len(face_part)) if face_part[i]}, key=str)
    dropped += sum(1 for p in face_part if p is None)
    for part, role in names:
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bm.faces.ensure_lookup_table()
        drop = [f for f in bm.faces if (face_part[f.index], face_role[f.index]) != (part, role)]
        bmesh.ops.delete(bm, geom=drop, context="FACES")
        if part in SINGLE_SHEET:
            # a single sheet facing down, drawn double-sided in the source; the app's
            # role materials are single-sided, so give it a flipped copy facing up
            dup = bmesh.ops.duplicate(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces))
            bmesh.ops.reverse_faces(bm, faces=[g for g in dup["geom"] if isinstance(g, bmesh.types.BMFace)])
        piece = bpy.data.meshes.new(f"{part}__{role}")
        bm.to_mesh(piece)
        bm.free()
        if part in SINGLE_SHEET and piece.has_custom_normals:
            piece.normals_split_custom_set([(0, 0, 0)] * len(piece.loops))  # back to automatic normals
        piece.materials.clear()
        if role.startswith("keep_badge_star"):
            piece.materials.append(crop_keep_material(piece, material, role))
        elif role.startswith("keep"):
            if material not in kept_shared:
                kept_shared[material] = material
                material.name = role
            piece.materials.append(kept_shared[material])
        else:
            piece.materials.append(role_material(role))
            while piece.uv_layers:
                piece.uv_layers.remove(piece.uv_layers[0])
            while piece.color_attributes:
                piece.color_attributes.remove(piece.color_attributes[0])
        obj = bpy.data.objects.new(piece.name, piece)
        bpy.context.scene.collection.objects.link(obj)
        pieces[f"{part}__{role}"].append(obj)
        report[f"{part}__{role}"] += sum(len(p.vertices) - 2 for p in piece.polygons)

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
