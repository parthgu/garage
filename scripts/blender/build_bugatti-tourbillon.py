"""Build the Bugatti Tourbillon GLB from the Sketchfab download.

Source: "2026 Bugatti Tourbillon" by Ddiaz Design, CC-BY-NC-SA-4.0
        https://sketchfab.com/3d-models/2026-bugatti-tourbillon-4f63f5a74611477989cefd9861b9784a
        (download the glTF, unzip to public/models/local/bugatti-tourbillon/src/ - git-ignored)

The built GLB is an adaptation, so it is CC-BY-NC-SA-4.0 too (ShareAlike).

Usage (Blender 4.2+; built with 5.3.1, headless):

    blender -b --factory-startup -P scripts/blender/build_bugatti-tourbillon.py -- \
        --src public/models/local/bugatti-tourbillon/src/scene.gltf --out /tmp/source.glb

normally via scripts/build-bugatti-tourbillon.sh (see docs/MODEL.md).

What it does
------------
The download uses the same car-asset scheme as the M4's (one mesh per
material: `Paint`, `Coloured`, `Carbon1`, `Base`, `LightA`, `BadgeA`,
`GrilleNoAlpha*`, `ManufacturerPlate`, ...), so `build_m4.py` is the template.
Two things differ:

  * the wheels and brakes are not one mesh per material but ~1,200 tiny meshes
    (`polySurface*`) under one group per corner (`3DWheel Front L`,
    `CalliperZone Rear R`, `CalliperBadge ...`). They are placed by their group
    and split by radius: tyre vs rim, disc vs caliper (`classify_wheel`);
  * the big meshes are coarser: one island holds the nose and both front
    fenders, another the roof, rear deck and both rear quarters, another the
    whole carbon tub, sills and diffuser. So every position island is first
    split along its UV / normal seams (vertex-index connectivity), and each of
    those sub-islands is classified (`classify`). The nose / front-fender island
    has no seams and is cut face by face (`split_faces`).

Then, as for the M4, every piece gets a role material (`paint`, `glass`,
`rim`, ...), which the app shades itself, and joins one node per part +
material, named `<part>__<material>`. Badges, the rear plate, the headlamp
internals, the caliper badges and the engine keep their textured materials
(`keep_*`). Dropped: a stray icosphere with no material, and the inner layer
of the windscreen and side glass (`WindowInside`).

Coordinates are normalised: every mesh is scaled about the origin until the
car is LENGTH metres long, centred on y = 0 and dropped onto z = 0 (Blender,
Z up). The nose points to -Y, the car's right-hand side is -X. Front axle at
y = -1.29, wheel centres at z = 0.36.
"""

import math
import sys
from collections import defaultdict

import bmesh
import bpy
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


SRC = arg("--src")
OUT = arg("--out", "bugatti-tourbillon-source.glb")
if not SRC:
    raise SystemExit("usage: blender -b -P build_bugatti-tourbillon.py -- --src scene.gltf --out out.glb")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

# ------------------------------------------------------------------ props out

# a unit icosphere with no material sits at the origin, 40x the size of the car
for _o in [o for o in bpy.data.objects if o.type == "MESH" and not o.material_slots]:
    print(f"DROP {_o.name} (no material)")
    bpy.data.objects.remove(_o, do_unlink=True)

# --------------------------------------------------------------- normalise scale

LENGTH = 4.671  # metres, splitter to diffuser (the app rescales to the manifest anyway)


def _world_bounds():
    pts = [o.matrix_world @ Vector(c) for o in bpy.data.objects if o.type == "MESH" for c in o.bound_box]
    return (
        Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))),
        Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts))),
    )


_lo, _hi = _world_bounds()
SCALE = LENGTH / (_hi.y - _lo.y)
NORMALISE = Matrix.Translation((0, -(_lo.y + _hi.y) / 2 * SCALE, -_lo.z * SCALE)) @ Matrix.Scale(SCALE, 4)
print(f"SCALE {SCALE:.4f} (source length {_hi.y - _lo.y:.5f})")

# ------------------------------------------------------------------- materials

# source material -> short key (substring match, first hit wins)
KINDS = [
    ("_Wheel1A_3D", "wheel"),
    ("CalliperBadge", "caliperbadge"),
    ("CalliperA_Zone", "caliperzone"),
    ("Paint_Material1", "paint"),
    ("col_2", "paint2"),  # the dark second paint (roof, rear deck, rear quarters, wing underside)
    ("Coloured", "coloured"),
    ("Carbon1", "carbon"),
    ("BadgeA", "badge"),
    ("ManufacturerPlate", "plate"),
    ("EngineA", "engine"),
    ("Interior", "interior"),
    ("LightA", "light"),
    ("Grille", "mesh"),
    ("TexturedA", "textured"),
    ("Base_Material1", "base"),
    ("red_glass", "redglass"),
    ("Window", "glass"),
]

# materials that keep their original (textured) look instead of a role
KEEP = {
    "badge": "keep_badge",
    "plate": "keep_plate",
    "light": "keep_light",
    "engine": "keep_engine",
    "caliperbadge": "keep_caliper_badge",
    "textured": "keep_textured",
}

# Source materials are renamed out of the way first, so that a role material owns
# its role name exactly (Blender would otherwise call ours "glass.001").
SOURCE_KIND = {}
for _m in list(bpy.data.materials):
    SOURCE_KIND[_m] = next((key for needle, key in KINDS if needle in _m.name), "base")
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


def inside(c, x=None, y=None, z=None):
    """Is centre c inside the given |x|, y, z ranges?"""
    return (
        (x is None or x[0] <= abs(c.x) <= x[1]) and (y is None or y[0] <= c.y <= y[1]) and (z is None or z[0] <= c.z <= z[1])
    )


def in_mirror(c):
    return inside(c, x=(0.88, 1.2), y=(-0.75, -0.45), z=(0.74, 1.0))


def in_exhaust(c):
    return inside(c, x=(0.15, 0.62), y=(2.0, 2.35), z=(0.45, 0.63))


def in_engine(c, mx):
    """the V16 and its intake, seen through the two openings in the rear deck"""
    return inside(c, x=(0, 0.55), y=(0.35, 1.45), z=(0.45, 1.0)) and mx.z < 1.0


def place(c, mn, mx, s, wide):
    """Black hardware (carbon, plastic, trim lines) by where it sits. (part, role-hint)"""
    if in_mirror(c):
        return f"mirror_{s}"
    if in_exhaust(c):
        return "exhaust"
    if in_engine(c, mx):
        return "engine"
    # ---- front: hood, horseshoe grille, headlamp housings, nose
    if inside(c, x=(0, 0.6), y=(-2.05, -0.98), z=(0.6, 0.9)) and mn.z > 0.52 and mx.z < 0.88 and not wide:
        return "hood"
    if c.y < -1.6:
        if abs(c.x) < 0.36 and c.y < -1.95 and c.z > 0.15 and mx.z < 0.75:
            return "grille"  # the horseshoe: surround, mesh and centre bar (the ducts behind stay with the nose)
        if abs(c.x) > 0.45 and c.z > 0.52:
            return f"headlight_{s}"
        return "bumper_front"
    # ---- rear: diffuser below, rear fascia above, the full-width lamp in between
    if c.y > 1.6:
        if c.z < 0.5:
            return "diffuser"
        return "bumper_rear"
    # ---- sills
    if abs(c.x) > 0.66 and c.z < 0.42 and -1.0 < c.y < 1.15 and not wide:
        return f"skirt_{s}"
    return "body"


def classify(kind, c, mn, mx, pc, pmn, pmx, pn):
    """(part, role) for one sub-island. c/mn/mx: its bbox centre and corners;
    pc/pmn/pmx/pn: those of the position island it belongs to, and its face count.
    A role of None keeps the source material. Part "SPLIT:<how>" asks for a
    face-by-face split (see `split_faces`); part None drops the piece."""
    s = side(c.x)
    wide = mx.x - mn.x > 0.9  # spans the centreline
    pwide = pmx.x - pmn.x > 0.9

    # ---- painted body --------------------------------------------------------
    if kind == "paint":
        if pwide and pmx.y < -0.85 and pn > 5000:
            return "SPLIT:frontclip", "paint"  # nose + both front fenders, one seamless island
        if not pwide and pn > 3000:
            # the door island: door skin, the panel behind the window, and the mirror
            return (f"mirror_{s}" if in_mirror(c) else f"door_{s}"), "paint"
        if c.y > 1.75 and c.z > 0.8:
            return "wing", "paint"
        if abs(c.x) < 0.3 and c.y < -1.4:
            return "hood", "paint"  # the raised spine down the middle of the hood
        return "body", "paint"
    if kind == "paint2":
        if inside(c, y=(1.78, 2.4), z=(0.82, 1.0)) and mn.z > 0.82 and abs(c.x) < 0.72:
            return "wing", "paint"
        if pn > 8000:
            # roof, rear deck, rear quarters, A-pillars: one island, split along its seams
            if mn.z > 1.05 and c.y < 0.2 and abs(c.x) < 0.3:
                return "roof", "paint"
            if inside(c, x=(0.2, 0.6), y=(-0.5, 0.1), z=(0.85, 1.1)) and mx.y - mn.y > 1.2:
                return "roof", "paint"  # the A-pillars and roof sides
            if c.y > 0.4 and abs(c.x) < 0.45 and mn.z > 0.85:
                return "decklid", "paint"
            return "body", "paint"
        if abs(c.x) > 0.66 and c.z < 0.5:
            return f"skirt_{s}", "paint"
        return "body", "paint"

    # ---- lamps -----------------------------------------------------------------
    if kind == "light":
        if in_mirror(c):
            return f"mirror_{s}", None  # indicator in the mirror cap
        if c.y < -1.55 and abs(c.x) > 0.45:
            return f"headlight_{s}", None
        if c.y > 1.7 and c.z > 0.7 and (wide or abs(c.x) > 0.5):
            return "taillight", "light_emissive_rear"  # the full-width light bar behind the red lens
        if abs(c.x) < 0.1 and 0.7 < c.y < 2.0 and c.z > 0.85:
            return "decklid", "light_emissive_rear"  # the third brake light along the central spine
        if c.y > 1.7:
            return ("diffuser" if c.z < 0.5 else "bumper_rear"), None
        return "body", None  # cabin lighting
    if kind == "redglass":
        if abs(c.x) < 0.1 and c.y < 2.0:
            return "decklid", "light_glass"
        if c.z < 0.6:
            return "bumper_rear", "light_glass"  # the small lamps either side of the plate
        return "taillight", "light_glass"

    # ---- glass -------------------------------------------------------------------
    if kind == "glass":
        if in_mirror(c):
            return f"mirror_{s}", "chrome"
        if c.y < -1.55:
            return f"headlight_{s}", "light_glass"
        if wide and c.z > 0.8 and c.y < -0.45:
            return "glass_windshield", "glass"
        if inside(c, x=(0.5, 0.8), y=(-0.6, 0.55), z=(0.8, 1.15)) and mx.y - mn.y > 0.8:
            return f"glass_side_{s}", "glass"
        return "body", "glass"  # instrument and screen covers in the cabin

    # ---- the rest by position -------------------------------------------------------
    part = place(c, mn, mx, s, wide)
    if kind == "badge":
        if part == "exhaust":
            return "exhaust", "chrome"
        return part, None
    if kind == "plate":
        return "bumper_rear", None
    if kind == "engine":
        return "engine", None
    if kind == "textured":
        return part, None
    if kind == "interior":
        return ("engine" if part == "engine" else "body"), "interior"
    if kind == "mesh":
        return part, "trim"
    if kind == "coloured":
        if part in ("exhaust",):
            return part, "chrome"
        if part == "engine":
            return part, "trim"
        return part, "chrome"  # the bright trim lines: C-line, window surrounds, lips
    if kind == "carbon":
        if part.startswith("headlight_"):
            return part, "light_housing"
        return part, "carbon"
    # base: black plastic
    if part.startswith("headlight_"):
        return part, "light_housing"
    return part, "trim"


HOOD_FRONT = -1.62  # the hood's leading edge


def hood_edge(y):
    """|x| of the hood's diagonal side edge: (0.44, -1.6) to (0.75, -1.0)."""
    return 0.44 + (y + 1.6) * 0.52


def split_faces(how, c, verts):
    """Face-by-face refinement for islands that hold more than one part."""
    s = side(c.x)
    if how == "frontclip":
        # The nose around the horseshoe, both front fenders (with the headlamp bowls)
        # and the two hood panels either side of the spine. The hood's shut line is
        # a groove modelled into the surface: across the car at y = -1.62, then
        # diagonally out to the base of the A-pillar (HOOD_EDGE).
        if c.y > HOOD_FRONT and abs(c.x) < hood_edge(c.y) and c.z > 0.68:
            return "hood"
        if c.y < -2.0 or (abs(c.x) < 0.5 and c.y < HOOD_FRONT):
            return "bumper_front"
        return f"fender_f{s}"
    return "body"


# ------------------------------------------------------------------ wheels


def wheel_group(o):
    p = o.parent
    while p:
        for prefix in ("3DWheel ", "CalliperZone ", "CalliperBadge "):
            if p.name.startswith(prefix):
                where = p.name[len(prefix) :].split(".")[0].split()  # "Front L"
                return prefix.strip(), ("f" if where[0] == "Front" else "r") + where[1].lower()
        p = p.parent
    return None


HUBS = {}  # corner -> (y, z) of the wheel centre
OUTER_X = {}  # corner -> x of the wheel's outer face
_wheel_pts = defaultdict(list)
for _o in bpy.data.objects:
    if _o.type == "MESH":
        g = wheel_group(_o)
        if g and g[0] == "3DWheel":
            M = NORMALISE @ _o.matrix_world
            _wheel_pts[g[1]] += [M @ Vector(c) for c in _o.bound_box]
for _corner, _pts in _wheel_pts.items():
    HUBS[_corner] = (
        (min(p.y for p in _pts) + max(p.y for p in _pts)) / 2,
        (min(p.z for p in _pts) + max(p.z for p in _pts)) / 2,
    )
    OUTER_X[_corner] = max(p.x for p in _pts) if _corner[1] == "l" else min(p.x for p in _pts)
    print(f"HUB {_corner} y={HUBS[_corner][0]:.3f} z={HUBS[_corner][1]:.3f} outer x={OUTER_X[_corner]:.3f}")

CALIPER_AT = {}  # corner -> angle (degrees, about the hub in the y-z plane) of the caliper badge
for _o in bpy.data.objects:
    if _o.type == "MESH":
        g = wheel_group(_o)
        if g and g[0] == "CalliperBadge":
            M = NORMALISE @ _o.matrix_world
            _p = sum((M @ v.co for v in _o.data.vertices), Vector()) / len(_o.data.vertices)
            CALIPER_AT[g[1]] = math.degrees(math.atan2(_p.z - HUBS[g[1]][1], _p.y - HUBS[g[1]][0]))
            print(f"CALIPER {g[1]} at {CALIPER_AT[g[1]]:.0f} deg")

TYRE_R = 0.255  # everything entirely outside this radius is rubber


def classify_wheel(group, corner, mesh):
    """(part, role) for one wheel/brake mesh, by its radial extent about the hub."""
    hy, hz = HUBS[corner]
    rs = [math.hypot(v.co.y - hy, v.co.z - hz) for v in mesh.vertices]
    if group == "CalliperBadge":
        return f"brake_{corner}", None
    if group == "3DWheel":
        # the disc faces are drawn in the wheel's own atlas, deep behind the spokes
        depth = abs(OUTER_X[corner] - sum(v.co.x for v in mesh.vertices) / len(rs))
        if 0.19 <= max(rs) <= 0.215 and depth > 0.1:
            return f"brake_{corner}", "disc"
        return f"wheel_{corner}", ("tire" if min(rs) >= TYRE_R else "rim")
    # caliper zone: the disc goes all the way round the hub (in segments), the caliper
    # is the hardware in the sector around the caliper's badge
    angles = sorted(math.degrees(math.atan2(v.co.z - hz, v.co.y - hy)) % 360 for v in mesh.vertices)
    gaps = [b - a for a, b in zip(angles, angles[1:])] + [angles[0] + 360 - angles[-1]]
    if 360 - max(gaps) > 200:
        return f"brake_{corner}", "disc"
    mid = math.degrees(math.atan2(sum(v.co.z for v in mesh.vertices) / len(rs) - hz, sum(v.co.y for v in mesh.vertices) / len(rs) - hy))
    near = abs((mid - CALIPER_AT[corner] + 180) % 360 - 180) < 55
    return f"brake_{corner}", ("caliper" if near and max(rs) < 0.25 else "disc")


# ------------------------------------------------------------------ processing

EPS = 0.0005  # metres


def islands(mesh, faces, key):
    """Group `faces` into islands of polygons that share an edge, edges keyed by `key(vertex)`."""
    parent = {f: f for f in faces}

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a

    owner = {}
    for f in faces:
        vs = mesh.polygons[f].vertices
        n = len(vs)
        for i in range(n):
            a, b = key(vs[i]), key(vs[(i + 1) % n])
            e = (a, b) if a <= b else (b, a)
            other = owner.setdefault(e, f)
            if other != f:
                ra, rb = find(f), find(other)
                if ra != rb:
                    parent[ra] = rb
    groups = defaultdict(list)
    for f in faces:
        groups[find(f)].append(f)
    return list(groups.values())


def bounds(mesh, faces):
    cos = [mesh.vertices[v].co for f in faces for v in mesh.polygons[f].vertices]
    mn = Vector((min(v.x for v in cos), min(v.y for v in cos), min(v.z for v in cos)))
    mx = Vector((max(v.x for v in cos), max(v.y for v in cos), max(v.z for v in cos)))
    return (mn + mx) / 2, mn, mx


pieces = defaultdict(list)  # node name -> [objects]
report = defaultdict(int)
dropped = 0


def emit(mesh, material, face_part, face_role, kind):
    for part, role in sorted({(face_part[i], face_role[i]) for i in range(len(face_part)) if face_part[i]}, key=str):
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


unclassified = defaultdict(int)
sources = [o for o in bpy.data.objects if o.type == "MESH"]
for src in sources:
    material = src.material_slots[0].material
    kind = SOURCE_KIND[material]
    tris = sum(len(p.vertices) - 2 for p in src.data.polygons)
    if "WindowInside" in src.name:
        dropped += tris  # the inner layer of the glass: doubles every window
        continue

    mesh = src.data.copy()
    mesh.transform(NORMALISE @ src.matrix_world)
    if src.matrix_world.determinant() < 0:
        mesh.flip_normals()
    n = len(mesh.polygons)
    face_part = [None] * n
    face_role = [None] * n

    g = wheel_group(src)
    if g:
        part, role = classify_wheel(g[0], g[1], mesh)
        face_part = [part] * n
        face_role = [role] * n
        emit(mesh, material, face_part, face_role, kind)
        continue

    pos = [(round(v.co.x / EPS), round(v.co.y / EPS), round(v.co.z / EPS)) for v in mesh.vertices]
    for faces in islands(mesh, range(n), lambda i: pos[i]):
        pc, pmn, pmx = bounds(mesh, faces)
        # split each position island along its UV / normal seams (the importer
        # duplicates vertices there, so they connect only by position)
        for sub in islands(mesh, faces, lambda i: i):
            c, mn, mx = bounds(mesh, sub)
            part, role = classify(kind, c, mn, mx, pc, pmn, pmx, len(faces))
            for f in sub:
                if part and part.startswith("SPLIT:"):
                    poly = mesh.polygons[f]
                    face_part[f] = split_faces(part[6:], poly.center, [mesh.vertices[v].co for v in poly.vertices])
                else:
                    face_part[f] = part
                face_role[f] = role
            if part == "body" and kind in ("paint", "paint2") and len(sub) > 200:
                unclassified[f"{kind} c=({c.x:.2f},{c.y:.2f},{c.z:.2f})"] += len(sub)
    emit(mesh, material, face_part, face_role, kind)

for k, v in sorted(unclassified.items()):
    print(f"UNCLASSIFIED (left in body) {k}: {v} faces")
print(f"DROPPED tris={dropped}")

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
