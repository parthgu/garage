"""Build the Ferrari LaFerrari GLB from the Sketchfab download.

Source: "Ferrari Laferrari | www.vecarz.com" by vecarz, CC-BY-NC-SA-4.0
        https://sketchfab.com/3d-models/ferrari-laferrari-wwwvecarzcom-979f7085012e4d6399f38de3f9c39012
        (download the glTF, unzip to public/models/local/ferrari-laferrari/source/ - git-ignored)

Usage (Blender 4.2+, built with 5.3.1, headless):

    blender -b --factory-startup -P scripts/blender/build_ferrari-laferrari.py -- \
        --src public/models/local/ferrari-laferrari/source/scene.gltf --out /tmp/laferrari-source.glb

then scripts/optimize-model.mjs (scripts/build-ferrari-laferrari.sh does both).

What it does
------------
Copied from build_mercedes_amg_gt3_evo.py (same uploader, same layout): the
download is organised by *material* (one mesh for all the paint, one for all
the carbon, ...), the app needs it organised by *part*.

  * Most painted panels are already separate islands of the `Body` mesh: the
    doors, the mirrors and the central nose panel (`hood`). Two islands hold
    several panels each and are split along their UV seams, which follow the
    shut lines: the front clip (bumper + both front fenders, `classify_front`)
    and the tail (rear bumper + the active spoiler between the lamps,
    `classify_tail`). The rear shell (rear fenders, the deck around the engine
    cover, sills) is one piece with no seam to split on, and stays `body`; the
    `decklid` is the engine-cover glass inside its pinstripe frame.
  * Everything else is placed island by island, by material and position
    (`classify`, `part_at`).
  * Materials become roles (`paint`, `carbon`, `glass`, `rim`, ...), which the
    app shades itself. That is what makes the car black metallic.
  * Kept with their original look (`keep_*`): the badges and lettering (the
    `Logos` and `Rear_logo` atlases: prancing horses, the Scuderia shields, the
    LaFerrari script), the wheel centre caps and the cabin's sticker sheet
    (dashboard and switch icons, the "1/499 LIMITED EDITION" plaque).
  * Dropped: one invisible material (`Seets_logo`, alpha 0).
  * The tyres (45k triangles of moulded tread each, in small open patches the
    optimiser's border-locked simplifier cannot reduce) are decimated here,
    to TYRE_RATIO.

`UNCLASSIFIED` lists coloured or textured pieces left in `body`; add
`--verbose` to print each one's bounds.

Coordinates are the model's own units after import (Blender, Z up), roughly
metres (the model is 4.48 m long; the app rescales it to the real car): the
nose points to -Y, the car's left-hand side is +X (the steering wheel is on
+X: a left-hand-drive car), the wheel centres are at y = -1.22 (front) and
y = +1.30 (rear).
"""

import sys
from collections import defaultdict

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


SRC = arg("--src")
OUT = arg("--out", "laferrari-source.glb")
if not SRC:
    raise SystemExit("usage: blender -b -P build_ferrari-laferrari.py -- --src scene.gltf --out out.glb")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

# ------------------------------------------------------------------- materials

# source material -> kind. Names are as in the download (typos included).
# Anything not listed is "trim": black hardware placed by position.
KINDS = {
    "Body": "paint",
    "Carbon_fiber": "carbon",
    "Glasses": "glass",
    "Engine_glass": "glass",
    "side_mirrors": "mirror_glass",
    "Logos": "badge",
    "Rear_logo": "badge",
    # lamps
    "head_lights_glasses.002": "lens",  # front and rear lamp lenses
    "Front_headlights.001": "lamp_housing",
    "black.005": "lamp_housing",  # left headlight surround
    "wireframe_color_0x1C59B13": "lamp_housing",  # right headlight surround
    "chrome0": "lamp_reflector",
    "Rear_headlights": "lamp_rear",
    "Material.019": "lamp_housing",
    "tail_lights": "lamp_rear",
    "run_lights": "lamp_rear",
    "break_lights.001": "lamp_rear",
    "break_lights_glasses": "lamp_rear",
    "breake_lights_chrom": "lamp_rear",
    "red_light": "lamp_rear",
    "wireframe_color_0xE0C657": "lamp_side",  # side repeaters on the front fenders
    "wireframe_color_0xE05656": "lamp_side",
    "chrome": "chrome",  # headlight reflectors and the tailpipes
    # wheels and brakes ("tire N" groups; the calipers are "BrakeRearLeft.00N" at all four corners)
    "rim.001": "rim",
    "rim.002": "rim",
    "rim.003": "rim",
    "rim.004": "rim",
    "tread.001": "tyre",
    "tread.002": "tyre",
    "tread.003": "tyre",
    "tread.004": "tyre",
    "Material.111": "tyre",
    "Material.114": "tyre",
    "Material.117": "tyre",
    "Material.120": "tyre",
    "Material.112": "rim",
    "Material.115": "rim",
    "Material.118": "rim",
    "Material.121": "rim",
    "Material.113": "cap",  # centre caps: the prancing horse, on the sticker sheet
    "Material.116": "cap",
    "Material.119": "cap",
    "Material.122": "cap",
    "disc.003": "disc",
    "disc.004": "disc",
    "disc.005": "disc",
    "disc.006": "disc",
    "visse.009": "disc",  # disc bells / hub hardware behind the spokes
    "visse.011": "disc",
    "visse.012": "disc",
    "visse.013": "disc",
    "Material.144": "caliper",
    "Material.145": "caliper",
    "Material.146": "caliper",
    "Material.147": "caliper",
    # cabin
    "Material.009": "interior",
    "Interior_2.001": "interior",
    "int_mirror": "interior",
    "seats_nuts": "interior",
    "seat_belt_lock": "interior",
    "wireframe_color_0x8606063": "interior",
    "wireframe_color_0x1C59B14": "interior",
    "wireframe_color_0xE5A6D7": "interior",
    "material": "interior",  # "LaFerrari_Rim": seat frames and the steering-wheel rim
    "sreerean_wheel_buttons": "interior",
    "Inside_stickers": "stickers",
    # dropped
    "Seets_logo": "drop",  # alpha 0: never visible
}

SOURCE_KIND = {}
for _m in list(bpy.data.materials):
    SOURCE_KIND[_m] = KINDS.get(_m.name, "trim")
    _m.name = f"src_{_m.name}"  # role materials must own their names exactly

_roles = {}


def role_material(role):
    if role not in _roles:
        m = bpy.data.materials.new(role)
        m.use_nodes = False  # deprecated in Blender 5 (always True), harmless; the exporter only needs the name
        _roles[role] = m
    return _roles[role]


# ------------------------------------------------------------------ classifying

FRONT_AXLE, REAR_AXLE = -1.22, 1.30


def side(x):
    """The car's own left/right: its left-hand side is +X."""
    return "l" if x > 0 else "r"


def corner(c):
    return ("f" if c.y < 0 else "r") + side(c.x)


def part_at(c, mn, mx):
    """Part for a piece of hardware, trim or artwork, by where it is."""
    ax = abs(c.x)
    s = side(c.x)
    if ax > 0.55 and mx.z < 0.66 and min(abs(c.y - FRONT_AXLE), abs(c.y - REAR_AXLE)) < 0.36 and mx.y - mn.y < 0.6:
        return f"brake_{corner(c)}"  # uprights, hubs
    if c.y < -1.38 and c.y > -1.98 and 0.55 < ax < 0.9 and 0.42 < c.z < 0.7:
        return f"headlight_{s}"
    if c.y < -1.5 and c.z < 0.62:
        return "bumper_front"
    if c.y < -1.15 and ax < 0.5 and c.z > 0.55:
        return "hood"
    if ax > 0.6 and -0.72 < c.y < -0.48 and mn.z > 0.7:
        return f"mirror_{s}"
    if c.y > 1.84 and 0.5 < ax < 0.8 and 0.2 < c.z < 0.38:
        return "exhaust"
    if c.y > 1.78 and 0.58 < ax < 0.84 and 0.55 < c.z < 0.77:
        return f"taillight_{s}"
    if c.y > 1.55 and c.z < 0.42 and ax < 0.82:
        return "diffuser"
    if c.y > 1.7 and ax < 0.66 and mn.z > 0.58:
        return "wing"
    if c.y > 1.5:
        return "bumper_rear"
    if mn.z > 0.95 and -0.8 < c.y < 0.62:
        return "roof"
    if c.y > 0.45 and ax < 0.42 and mn.z > 0.72:
        return "decklid"
    if ax > 0.55 and -1.0 < c.y < 0.28 and c.z > 0.12 and mx.y - mn.y < 1.4:
        return f"door_{s}"
    return "body"


def engine_at(c, mn, mx):
    """The V12 and its intake under the engine-cover glass (trim pieces only)."""
    return 0.35 < c.y < 1.75 and abs(c.x) < 0.45 and mx.z < 0.86 and mn.z > 0.45


def classify_front(c, mn, mx):
    """One UV island of the front clip: the fenders' top and side sheets, or the bumper."""
    ax = abs(c.x)
    if ax > 0.25 and mx.z > 0.6 and mn.y > -2.15 and mx.y > -1.45:
        return f"fender_f{side(c.x)}"
    return "bumper_front"


def classify_tail(c, mn, mx):
    """One UV island of the tail: the active spoiler between the lamps, or the rear bumper."""
    if mn.z > 0.59 and abs(c.x) < 0.15 and mx.x - mn.x > 1.0:
        return "wing"
    return "bumper_rear"


def classify_paint(c, mn, mx, n):
    """(part, role) for one island of the painted Body mesh; FRONT and TAIL are split further."""
    ax = abs(c.x)
    s = side(c.x)
    if mn.y < -2.3 and mx.y > -0.9:
        return "FRONT", "paint"
    if mx.x - mn.x > 1.6 and mn.y < 0.2 and mx.y > 2.0:
        return "SHELL", "paint"  # the rear shell: rear fenders, the deck around the engine cover, sills
    if mn.y > 1.5 and mx.x - mn.x > 1.6 and n > 5000:
        return "TAIL", "paint"
    if ax > 0.6 and -0.72 < c.y < -0.48 and mn.z > 0.7:
        return f"mirror_{s}", "paint"
    if ax > 0.5 and mn.y > -1.05 and mx.y < 0.32 and n > 1000:
        return f"door_{s}", "paint"
    if ax < 0.1 and mn.y > -2.25 and mx.y < -1.05 and mx.x - mn.x < 1.1 and n > 1000:
        return "hood", "paint"
    if ax > 0.85 and -0.8 < c.y < -0.7:
        return f"fender_f{s}", "paint"  # the side-repeater housings
    return part_at(c, mn, mx), "paint"


def classify(kind, c, mn, mx, n):
    """(part, role) for one connected island. Role None drops it;
    roles starting with "keep" keep (a copy of) the source material."""
    if kind == "drop":
        return None, None
    if kind == "interior":
        return "body", "interior"
    if kind == "stickers":
        return "body", "keep_interior"
    if kind == "rim":
        return f"wheel_{corner(c)}", "rim"
    if kind == "tyre":
        return f"wheel_{corner(c)}", "tire"
    if kind == "cap":
        return f"wheel_{corner(c)}", "keep_cap"
    if kind == "disc":
        return f"brake_{corner(c)}", "disc"
    if kind == "caliper":
        return f"brake_{corner(c)}", "caliper"
    if kind == "paint":
        return classify_paint(c, mn, mx, n)

    if kind == "glass":
        if c.y > 0.4:
            return "decklid", "glass"  # the engine-cover glass and its side panes
        if c.y < -0.4 and abs(c.x) < 0.7 and mx.x - mn.x > 0.8:
            return "glass_windshield", "glass"
        if abs(c.x) > 0.4:
            return f"door_{side(c.x)}", "glass"
        return "body", "glass"
    if kind == "mirror_glass":
        return f"mirror_{side(c.x)}", "chrome"

    if kind in ("lens", "lamp_housing", "lamp_reflector", "lamp_rear", "lamp_side", "chrome"):
        rear = c.y > 0
        role = {
            "lens": "light_glass",
            "lamp_housing": "light_housing",
            "lamp_reflector": "light_reflector",
            "lamp_rear": "light_emissive_rear",
            "lamp_side": "light_emissive_front",
            "chrome": "light_reflector",
        }[kind]
        part = part_at(c, mn, mx)
        if part.startswith("brake"):
            part = f"headlight_{side(c.x)}" if not rear else "bumper_rear"  # the LED strips run back along the fenders
        if kind == "chrome" and part == "exhaust":
            return "exhaust", "chrome"
        if kind == "lamp_side":
            return f"fender_f{side(c.x)}", role
        if not rear and part in ("bumper_front", "body", "hood"):
            part = f"headlight_{side(c.x)}" if abs(c.x) > 0.5 else part
        if kind == "lamp_housing" and rear and not part.startswith("taillight") and abs(c.x) < 0.55:
            role = "trim"  # the light bar's centre runs under the spoiler: plain trim
        return part, role

    if kind == "badge":
        return ("engine" if engine_at(c, mn, mx) else part_at(c, mn, mx)), "keep_badge"

    if kind == "carbon":
        part = part_at(c, mn, mx)
        if mn.z > 0.95 or (mx.z > 1.0 and mx.y - mn.y > 1.0):
            part = "roof"
        if part.startswith("brake") or part.startswith("door"):
            part = "body"  # the carbon sills run past the wheels
        return part, "carbon"

    # trim: black hardware, seals, wipers, underbody
    if mx.y - mn.y > 2.5:
        return "body", "trim"  # the full-length underbody tray
    if engine_at(c, mn, mx):
        return "engine", "trim"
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


# --------------------------------------------------------------------- the run

TYRE_RATIO = 0.25

pieces = defaultdict(list)  # node name -> [objects]
report = defaultdict(int)
unclassified = defaultdict(int)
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
        part, role = classify(kind, c, mn, mx, len(faces))
        if part in ("FRONT", "TAIL"):
            # split along UV seams, which follow the shut lines
            for sub in islands_by_uv(mesh, faces):
                p = (classify_front if part == "FRONT" else classify_tail)(*bounds(mesh, sub))
                for f in sub:
                    face_part[f], face_role[f] = p, role
            continue
        if part == "SHELL":
            part = "body"  # by decision, not unplaced: no seam to split it on
        elif part == "body" and role not in ("interior", "keep_interior", "trim", "glass", "carbon"):
            unclassified[f"{material.name.removeprefix('src_')}:{role}"] += len(faces)
            if "--verbose" in argv:
                print(f"  in body: {material.name} {len(faces)} c={c[:]} mn={mn[:]} mx={mx[:]}")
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
        piece = bpy.data.meshes.new(f"{part}__{role}")
        bm.to_mesh(piece)
        bm.free()
        piece.materials.clear()
        if role.startswith("keep"):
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
    if name.endswith("__tire"):
        # 45k triangles of moulded tread per tyre, in many small open patches that the
        # optimiser's border-locked simplifier cannot reduce: collapse them here instead
        mod = obj.modifiers.new("decimate", "DECIMATE")
        mod.ratio = TYRE_RATIO
        with bpy.context.temp_override(object=obj, active_object=obj):
            bpy.ops.object.modifier_apply(modifier=mod.name)
        report[name] = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    print(f"PART {name:40s} tris={report[name]:7d}")
for key, n in sorted(unclassified.items()):
    print(f"UNCLASSIFIED {key:40s} faces={n} (left in body)")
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
