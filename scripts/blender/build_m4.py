"""Build the M4 GLB from the Sketchfab download.

Source: "BMW M4 Modified Widebody" by VTX, CC-BY-NC-SA-4.0
        https://sketchfab.com/3d-models/bmw-m4-modified-widebody-61b1259b14ae4840ba1b0e9d819e60c1
        (credits "BMW M4 Modified Widebody @knitro_builds", CC-BY-4.0:
        https://sketchfab.com/3d-models/bmw-m4-modified-widebody-knitro-builds-6e325ec23a0f41c08366472b34b8f8c8)
        (download the glTF, unzip to public/models/local/bmw-m4-modified-widebody/ - git-ignored)

The built GLB is an adaptation, so it is CC-BY-NC-SA-4.0 too (ShareAlike).

Usage (Blender 4.2+ LTS, headless):

    blender -b --factory-startup -P scripts/blender/build_m4.py -- \
        --src public/models/local/bmw-m4-modified-widebody/scene.gltf --out /tmp/m4-source.glb

then `pnpm model:optimize` (see docs/MODEL.md).

What it does
------------
The download is organised by *material* (one mesh for all paint, one for all
glass, one for all four rims ...), wrapped in several Sketchfab root nodes. The
app needs it organised by *part*. So this script:

  1. imports the glTF and bakes every mesh into world space (which flattens
     the Sketchfab_model / root / GLTF_SceneRootNode wrappers),
  2. finds the connected islands of every mesh (positions welded virtually, so
     the mesh itself - and its custom normals - is untouched),
  3. classifies each island into a manifest part by where it is and what it is
     made of (see `classify`), splitting left/right and front/rear,
  4. gives every piece a *role* material (`paint`, `glass`, `tire`, ...). The
     app shades roles itself, which is what repaints the car black metallic -
     including the cyan stripes and wheel nuts, which are just more `paint` /
     `rim`. Badges, plates, lamp internals and the engine keep their original
     textured materials (`keep_*`),
  5. joins pieces into one node per part + material, named `<part>__<material>`
     - the naming convention the app binds by, so no part map is needed.

Coordinates below are in *normalised* units (Blender, Z up): the download is
the same mesh as the model this script was first written for, at 1.61x its
scale, so every mesh is scaled about the origin until the car is LENGTH units
long and the thresholds below still apply. The nose points to -Y, the car's
right-hand side is -X, and the car is 14.7 units long nose to wing
(1 unit ~ 0.33 m). The app rescales to the manifest's length anyway.
"""

import sys
from collections import defaultdict

import bmesh
import bpy
from mathutils import Matrix

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


SRC = arg("--src")
OUT = arg("--out", "m4-source.glb")
if not SRC:
    raise SystemExit("usage: blender -b -P build_m4.py -- --src scene.gltf --out out.glb")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

# --------------------------------------------------------------- normalise scale

LENGTH = 14.70  # splitter tip to wing, in the units the thresholds below are written in


def _world_y_range():
    from mathutils import Vector

    ys = [
        (o.matrix_world @ Vector(c)).y for o in bpy.data.objects if o.type == "MESH" for c in o.bound_box
    ]
    return min(ys), max(ys)


_lo, _hi = _world_y_range()
SCALE = LENGTH / (_hi - _lo)
print(f"SCALE {SCALE:.4f} (source length {_hi - _lo:.2f})")

# ------------------------------------------------------------------- materials

# source material -> short key (substring match, first hit wins)
KINDS = [
    ("PaintTNR", "paint"),
    ("Coloured", "coloured"),
    ("Carbon1", "carbon"),
    ("BadgeA", "badge"),
    ("ManufacturerPlate", "plate"),
    ("EngineA", "engine"),
    ("InteriorA", "interior"),
    ("phong2", "interior"),
    ("LightA", "light"),
    ("GrilleNoAlpha", "mesh"),
    ("Base_Material1", "base"),
    ("glasswindshiled", "glass"),
    ("red_glass", "redglass"),
    ("wmit_red", "redemit"),
    ("emit", "emit"),
    ("glass", "coverglass"),
    ("disk", "disc"),
    ("sidetyre", "tyre"),
    ("metalblack", "hub"),
    ("Material.001", "nut"),
    ("Material.002", "caliper"),
    ("Material.003", "frontplate"),
    ("Material.004", "tailpipe"),
    ("main", "rim"),
    ("dark", "dark"),
]

# exact-name matches, checked before KINDS
EXACT_KINDS = {"Material": "frontplate"}  # the front plate in this upload

# materials that keep their original (textured) look instead of a role
KEEP = {"badge": "keep_badge", "plate": "keep_plate", "frontplate": "keep_plate_front", "light": "keep_light", "engine": "keep_engine"}

# Source materials are renamed out of the way first: one of them is itself called
# "glass", and a role material must own its role name exactly (Blender would
# otherwise call ours "glass.001" and the app would not recognise it).
SOURCE_KIND = {}
for _m in list(bpy.data.materials):
    SOURCE_KIND[_m] = EXACT_KINDS.get(_m.name) or next((key for needle, key in KINDS if needle in _m.name), "base")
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


FRONT_SEAM_Y = -5.62  # bumper | fender, just ahead of the front wheel arch


def classify(kind, c, mn, mx, faces):
    """(part, role) for one island. `c` = bbox centre, mn/mx = bbox corners.
    A role of None keeps the source material. Returning part "SPLIT:<how>"
    asks for a face-by-face split of that island (see `split_faces`)."""
    wide = mx.x - mn.x > 3.0  # spans the centreline
    s = side(c.x)

    # ---- wheels and brakes: one mesh holds all four corners --------------------
    if kind == "rim":
        return f"wheel_{corner(c)}", "rim"
    if kind in ("nut", "hub"):
        return f"wheel_{corner(c)}", "rim"
    if kind == "tyre":
        return f"wheel_{corner(c)}", "tire"
    if kind == "disc":
        return f"brake_{corner(c)}", "disc"
    if kind == "caliper":
        return f"brake_{corner(c)}", "caliper"

    # ---- lamps -----------------------------------------------------------------
    if kind == "light":
        if c.y > 5 and mx.z < 1.3:
            return "exhaust", "chrome"  # the tailpipes use the lamp material in this upload
        # the same material also lights the cabin (ambient strips): only the ends of the car are lamps
        if c.y < -5:
            return f"headlight_{s}", None
        if c.y > 5:
            return f"taillight_{s}", "light_emissive_rear"  # light guides: the red graphic behind the smoked lens
        return "body", None
    if kind == "emit":
        return f"headlight_{s}", "light_emissive_front"
    if kind == "redglass":
        return f"taillight_{s}", "light_glass"  # the big outer lens: smoked, so it doesn't glow as one slab
    if kind in ("redemit", "coverglass"):  # the centre rain light in the diffuser
        return "diffuser", "light_emissive_rear" if kind == "redemit" else "light_glass"

    # ---- glass -----------------------------------------------------------------
    if kind == "glass":
        if mn.z > 3.6 and wide:
            return "roof", "carbon"  # the roof panel is authored as dark glass; on the M4 it is carbon
        if c.y < -5:
            return f"headlight_{s}", "light_glass"
        if c.y > 5:
            return f"taillight_{s}", "light_glass"
        if abs(c.x) > 2.55:
            return f"mirror_{s}", "chrome"
        if wide:
            return ("glass_windshield" if c.y < 0.5 else "glass_rear"), "glass"
        return f"glass_side_{s}", "glass"

    # ---- painted body ----------------------------------------------------------
    if kind == "paint":
        if wide:
            if mx.y < -2.0 and mn.z < 1.0:
                return "SPLIT:frontclip", "paint"
            if mx.y < -2.3 and mn.z > 1.9:
                return "hood", "paint"
            if mn.y > 4.4 and mn.z < 0.9:
                return "bumper_rear", "paint"
            if mn.y > 5.2 and mn.z > 1.7:
                return "decklid", "paint"
            return "body", "paint"
        if mn.y > -2.75 and mx.y < 1.7 and min(abs(mn.x), abs(mx.x)) > 2.15 and mx.z < 2.95:
            return f"door_{s}", "paint"  # door skin, handle
        if mx.y < -5.1 and abs(c.x) > 2.2:
            return "bumper_front", "paint"  # the corners around the headlights
        if inside(c, x=(2.1, 2.5), y=(-6.1, -2.4), z=(2.1, 2.9)) and mx.y - mn.y > 2:
            return f"fender_f{s}", "paint"  # top edge of the front fender
        return "body", "paint"

    if kind == "coloured":
        if mx.y < -3.0 and mn.z > 1.9:
            return "hood", "paint"
        if mn.y > 6.3 and mn.z > 2.85 and mx.z < 3.15:
            return "decklid", "carbon"  # lip spoiler: gloss black on the Competition
        if not wide and mx.x - mn.x > 1.2 and mx.y - mn.y > 5:
            return "SPLIT:side", "trim"  # door frame + mirror, one piece per side
        if wide and inside(c, y=(5.3, 6.3), z=(2.2, 2.8)) and abs(mn.x) < 1.7:
            return "decklid", "interior"  # inside of the trunk lid
        if not wide and mn.y > -2.75 and mx.y < 1.7 and min(abs(mn.x), abs(mx.x)) > 2.05 and mx.z < 2.9:
            return f"door_{s}", "interior"  # door card
        return "body", "interior"

    if kind == "carbon":
        return "body", "carbon"  # seats, engine cover, cabin trim
    if kind == "mesh" and c.y < -5 and abs(c.x) > 2.2:
        return "bumper_front", "trim"  # mesh in the bumper's outer intakes (its own material in this upload)
    if kind in ("interior", "mesh"):
        return "body", "interior"
    if kind == "engine":
        return "body", None

    # ---- badges and plates keep their artwork ----------------------------------
    if kind == "badge":
        if c.y < -6:
            return ("hood" if c.z > 2.0 else "bumper_front"), None
        if c.y > 6:
            return "decklid", None
        if inside(c, x=(2.5, 3.0), y=(-4.4, -2.7)):
            return f"gill_{s}", None
        return "body", None
    if kind == "plate":
        return "decklid", None
    if kind == "frontplate":
        return "bumper_front", None

    if kind == "tailpipe":
        return "exhaust", "chrome"

    # ---- black plastic: intakes, splitter, skirts, diffuser, wing ----------------
    if kind in ("base", "dark"):
        if c.y < -5.3:
            if kind == "dark" and not wide and c.z > 1.5:
                return f"headlight_{s}", "light_housing"
            if mx.z < 0.98 and mn.z < 0.5:
                return "bumper_front", "trim"  # splitter
            if wide:
                # two low-poly boxes behind the kidneys that close off the engine bay (they stand in
                # for the radiators): they back the bumper's opening, so they explode with the bumper
                return "bumper_front", "trim"
            if abs(c.x) < 1.2:
                return "grille", "trim"  # the kidneys: surrounds and double slats
            return "bumper_front", "trim"  # the outer intakes: surrounds and fins
        if c.y > 4.9:
            if mn.z > 2.8:
                return "decklid", "carbon"  # rear wing
            if mx.z < 1.5:
                return "diffuser", "trim"
            return "bumper_rear", "trim"
        if inside(c, x=(2.5, 3.1), y=(-4.5, -2.6), z=(0.8, 2.5)):
            return f"gill_{s}", "trim"
        return "body", "trim"

    return "body", "trim"


def split_faces(how, c, verts):
    """Face-by-face refinement for islands that hold more than one part.
    `c` is the face centre, `verts` its corner positions."""
    s = side(c.x)
    if how == "frontclip":
        # one island = front bumper + both front fenders
        if c.y < FRONT_SEAM_Y:
            return "bumper_front"
        return f"fender_f{s}" if abs(c.x) > 1.3 else "body"
    if how == "side":
        # one island per side = door frame + mirror housing
        # every corner must qualify, so long frame triangles don't leave jagged slivers on the mirror
        if all(abs(v.x) > 2.8 or (abs(v.x) > 2.55 and v.z > 2.88 and -2.4 < v.y < -0.9) for v in verts):
            return f"mirror_{s}"
        return "body"
    return "body"


# ------------------------------------------------------------------ processing

EPS = 0.0015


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
    kind = SOURCE_KIND[material]

    mesh = src.data.copy()
    mesh.transform(Matrix.Scale(SCALE, 4) @ src.matrix_world)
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
        part, role = classify(kind, (mn + mx) / 2, mn, mx, len(faces))
        for f in faces:
            poly = mesh.polygons[f]
            face_part[f] = (
                split_faces(part[6:], poly.center, [mesh.vertices[v].co for v in poly.vertices]) if part.startswith("SPLIT:") else part
            )
            face_role[f] = role
        if part.startswith("SPLIT:"):
            # mirrors are painted (gloss black on the Competition), the frame they hang on is trim
            for f in faces:
                if face_part[f].startswith("mirror_"):
                    face_role[f] = "carbon"
                elif part == "SPLIT:frontclip":
                    face_role[f] = "paint"

    names = sorted({(face_part[i], face_role[i]) for i in range(len(face_part))}, key=str)
    for part, role in names:
        matname = role if role else KEEP[kind]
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

# ------------------------------------------------------------- pick surfaces


def pick_cap(name, objs):
    """A flat, never-drawn face across each kidney's opening, just behind its slats, so
    pointing into the grille's gaps picks the grille rather than whatever is behind it.
    One convex face per side of the centreline, in the plane facing forward (x, z)."""
    from mathutils.geometry import convex_hull_2d

    verts = [o.matrix_world @ v.co for o in objs for v in o.data.vertices]
    back = max(v.y for v in verts)  # the rear face of the surrounds
    piece = bpy.data.meshes.new(name)
    coords, faces = [], []
    for half in ([v for v in verts if v.x < 0], [v for v in verts if v.x > 0]):
        if len(half) < 3:
            continue
        hull = convex_hull_2d([(v.x, v.z) for v in half])
        faces.append([len(coords) + i for i in range(len(hull))])
        coords += [(half[i].x, back, half[i].z) for i in hull]
    piece.from_pydata(coords, [], faces)
    piece.materials.append(role_material("pick"))  # the app draws nothing for this material
    obj = bpy.data.objects.new(name, piece)
    bpy.context.scene.collection.objects.link(obj)
    pieces[name].append(obj)
    report[name] = sum(len(p.vertices) - 2 for p in piece.polygons)


pick_cap("grille__pick", pieces["grille__trim"])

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
