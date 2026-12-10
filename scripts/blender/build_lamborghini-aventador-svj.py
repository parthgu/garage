"""Build the Lamborghini Aventador SVJ GLB from the Sketchfab download.

Source: "Aventador SVJ Black-Ghost™️" by SDC PERFORMANCE™️, CC-BY-NC-4.0
        https://sketchfab.com/3d-models/aventador-svj-black-ghosttm-412e5ba4c1264a4fab97660ebc0695a4
        (download the glTF, unzip to public/models/local/lamborghini-aventador-svj/src/ - git-ignored)

Usage (Blender 4.2+; built with 5.3.1, headless):

    blender -b --factory-startup -P scripts/blender/build_lamborghini-aventador-svj.py -- \
        --src public/models/local/lamborghini-aventador-svj/src/scene.gltf --out /tmp/svj-source.glb

then `scripts/optimize-model.mjs` (scripts/build-lamborghini-aventador-svj.sh does both).

What it does
------------
Written from build_m4.py. The download is *half* organised by part: some meshes
hang under group nodes that say what they are (`DoorFrLeft_1` - both doors,
despite the name -, `EngineHood_2`, `Headlights_3`, `Trunk_4` - the front lid -,
`Taillights_6`, `Circle_12` - the tailpipes -, `1.005_13` - all four wheels and
brakes -, and the kit pieces `1.001_8` (wheel-arch flares) ... `1.004_11` (side
skirts)). Everything else is one mesh per material under `Body_0`: all the
painted panels in one mesh, the carbon trim in two (80k and 56k triangles). So:

  1. imports the glTF and bakes every mesh into world space (which flattens the
     Sketchfab_model / root / GLTF_SceneRootNode wrappers),
  2. finds the connected islands of every mesh (positions welded virtually, so
     the mesh and its custom normals are untouched),
  3. classifies each island into a manifest part from its group, its material
     and where it is (`classify`), splitting left/right and front/rear. Two
     islands hold more than one part and are divided face by face
     (`split_faces`): the front clip (bumper + both front fenders) and the
     one-piece side skirts,
  4. gives every piece a *role* material. The app shades roles itself, which is
     what makes the car black metallic - including the purple brake calipers and
     sill stripes of this "Black-Ghost" build. The badges (the shield on the nose,
     the rear emblem, the caliper lettering) keep their original materials
     (`keep_*`),
  5. joins pieces into one node per part + material, named `<part>__<material>`
     - the naming convention the app binds by, so no part map is needed.

Every source material is double-sided and many kit pieces are single sheets, so
the binding sets `doubleSided` (as the M4's does) instead of adding back faces.

Coordinates below are the model's own after import (Blender, Z up, metres): the
nose points to -Y, the car's LEFT-hand side is +X, the tyres touch z = 0.06 and
the car is 4.95 m long, splitter to wing. Front axle y = -1.22, rear y = +1.46.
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
OUT = arg("--out", "svj-source.glb")
if not SRC:
    raise SystemExit("usage: blender -b -P build_lamborghini-aventador-svj.py -- --src scene.gltf --out out.glb")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

# ------------------------------------------------------------------- materials

# source material -> kind (exact names; the file has 32 materials, all listed)
KINDS = {
    "CARROSSERIE": "paint",
    "CARBONE": "carbon",
    "MetalDark": "dark",
    "Chrome": "chrome",
    "GLASS": "glass",
    "MetalExhaustTextured": "metal",
    "GlassLights": "lampglass",
    "Undercarriage": "under",
    "intTexButtonsGlossy": "dark",
    "Aluminum": "metal",
    "Material": "badge",  # white, untextured: the shield on the nose, the rear emblem, the caliper lettering
    "Material.044": "dark",
    "Material.045": "stripe",  # purple sill stripes
    "HdLightsLens": "lampglass",
    "LightEmissiveWhite": "emit_front",
    "GLS_MR": "lampglass",
    "GlassRedLights": "emit_rear",
    "GlassOrangeLights": "emit_rear",
    "GlassWhite": "lampglass",
    "Material.038": "tailpipe",
    "Material.039": "dark",
    # the wheel set (French names: carbon rim, brake "pad" = the discs, screws, tyres ...)
    "Default_Material.005": "rim",
    "Material.009": "rim",
    "CRBN_JANTE": "caliper",
    "Bling_Bling_chrom.002": "rivet",
    "plaquette_de_frein.002": "disc",
    "visse.002": "disc",
    "Material.007": "caliper",
    "Material.008": "caliper",
    "Material.012": "caliper",
    "pneu.001": "tyre",
    "PZEO.001": "tyre",  # the P ZERO sidewall lettering texture: goes black with the tyre
}

# kinds that keep their original look instead of a role
KEEP = {"badge": "keep_badge"}

# Source materials are renamed out of the way first, so that a role material can
# own its role name exactly (Blender would otherwise call ours "glass.001").
SOURCE_KIND = {}
unknown = set()
for _m in list(bpy.data.materials):
    if _m.name not in KINDS:
        unknown.add(_m.name)
    SOURCE_KIND[_m] = KINDS.get(_m.name, "dark")
    _m.name = f"src_{_m.name}"
if unknown:
    print("UNKNOWN MATERIALS", sorted(unknown))

_roles = {}


def role_material(role):
    if role not in _roles:
        m = bpy.data.materials.new(role)
        _roles[role] = m
    return _roles[role]


# ------------------------------------------------------------------ classifying


def side(x):
    """The car's own left/right: its left-hand side is +X."""
    return "l" if x > 0 else "r"


def corner(c):
    return ("f" if c.y < 0 else "r") + side(c.x)


def group_of(obj):
    """The group node a mesh hangs under, without the `_<n>` suffix Sketchfab adds."""
    name = obj.parent.name if obj.parent else obj.name
    return re.sub(r"_\d+$", "", name)


# lamp roles by kind (headlights / taillights groups)
HEAD_ROLES = {
    "carbon": "light_housing",
    "chrome": "light_reflector",
    "metal": "light_reflector",
    "lampglass": "light_glass",
    "emit_front": "light_emissive_front",
}
TAIL_ROLES = {
    "carbon": "light_housing",
    "dark": "light_housing",
    "chrome": "light_reflector",
    "metal": "light_reflector",
    "lampglass": "light_glass",
    "emit_rear": "light_emissive_rear",
}
TRIM_ROLE = {"carbon": "carbon", "paint": "paint", "chrome": "chrome", "glass": "glass", "stripe": "trim"}


def trim(kind):
    return TRIM_ROLE.get(kind, "trim")


def classify(group, kind, c, mn, mx, nfaces):
    """(part, role) for one island. `c` = bbox centre, mn/mx = bbox corners.
    A role of None keeps the source material. A part "SPLIT:<how>" asks for a
    face-by-face split of the island (see `split_faces`). None = unclassified."""
    s = side(c.x)
    ax = abs(c.x)
    wide = mx.x > 0.3 and mn.x < -0.3  # spans the centreline

    # ---- the groups that already are a part ---------------------------------
    if group == "1.005":  # all four wheels and brakes
        if kind == "tyre":
            return f"wheel_{corner(c)}", "tire"
        if kind == "rim":
            return f"wheel_{corner(c)}", "rim"
        if kind == "rivet":
            return f"wheel_{corner(c)}", "chrome"  # the bolts round the rim lip
        if kind == "disc":
            return f"brake_{corner(c)}", "disc"
        if kind == "caliper":
            return f"brake_{corner(c)}", "caliper"
        if kind == "badge":
            return f"brake_{corner(c)}", None  # lettering on the calipers
        return None
    if group == "DoorFrLeft":  # both doors, with the mirrors that hang on them
        if kind == "carbon" and mn.y < -0.7 and mx.y < -0.5 and ax > 0.85:
            return f"mirror_{s}", "carbon"
        if kind == "chrome" and mn.y < -0.6 and ax > 0.85:
            return f"mirror_{s}", "chrome"
        if kind == "glass":
            return f"door_{s}", "glass"
        if kind == "chrome":
            return f"door_{s}", "chrome"  # handles
        return f"door_{s}", trim(kind)
    if group == "EngineHood":
        return "decklid", ("carbon" if kind == "carbon" else "glass" if kind == "glass" else "trim")
    if group == "Headlights":
        return f"headlight_{s}", HEAD_ROLES.get(kind, "light_housing")
    if group == "Trunk":
        return "hood", "paint"  # carbon on this build; the front lid is painted on a stock SVJ
    if group == "Undercarriage":
        return "body", "trim"
    if group == "Taillights":
        if ax < 0.3:
            return "bumper_rear", TAIL_ROLES.get(kind, "trim")  # the strip between the lamps
        return f"taillight_{s}", TAIL_ROLES.get(kind, "light_housing")
    if group == "Body.001":
        return "bumper_rear", "carbon"
    if group == "1.001":  # carbon wheel-arch flares
        return (f"fender_f{s}", "carbon") if c.y < 0 else ("body", "carbon")
    if group == "1.002":  # diffuser fins
        return "diffuser", "carbon"
    if group == "1.003":  # front splitter
        return "bumper_front", "carbon"
    if group == "1.004":  # side skirts: one island across the car
        return "SPLIT:skirts", "carbon"
    if group == "Circle":
        return "exhaust", ("chrome" if kind == "tailpipe" else "trim")
    if group == "1.006":
        return "bumper_front", None  # the shield on the nose

    # ---- Body_0: one mesh per material ---------------------------------------
    if kind == "paint":
        if wide and mx.y < -0.6:
            return "SPLIT:frontclip", "paint"
        if wide and mn.y > 1.7 and mx.z < 0.75:
            return "bumper_rear", "paint"
        if ax > 0.85 and mx.z < 0.6 and mx.y - mn.y > 1.5:
            return f"skirt_{s}", "paint"  # the painted sills
        if -1.5 < c.y < -1.1 and c.z > 0.7:
            return f"fender_f{s}", "paint"  # vents on top of the front fenders
        if c.y > 1.9 and mx.z < 0.7:
            return "bumper_rear", "paint"
        return "body", "paint"

    if kind == "badge":
        return "bumper_rear", None  # the emblem in the middle of the tail

    if kind == "glass":
        if wide:
            return "glass_windshield", "glass"
        if c.y > 2:
            return "bumper_rear", "light_glass"
        return f"glass_side_{s}", "glass"  # the fixed quarter windows behind and ahead of the doors
    if kind == "under":
        if wide and c.y < 0 and mn.z > 0.6:
            return "glass_windshield", "interior"  # black backing behind the windshield (no cabin behind it)
        if not wide and mn.z > 0.6 and -1.1 < c.y < -0.6:
            return f"glass_side_{s}", "interior"
        if c.y > 1.8:
            return "diffuser", "trim"
        return "body", "trim"
    if kind == "stripe":
        return f"skirt_{s}", "trim"
    if kind == "lampglass" or (kind == "chrome" and ax > 0.9):
        # side marker lamps at the four corners
        role = "light_glass" if kind == "lampglass" else "light_reflector"
        return ("bumper_front" if c.y < 0 else "bumper_rear"), role

    # carbon, dark, metal, chrome: trim and aero, placed by position
    role = trim(kind)
    if c.y > 1.9 and c.z > 0.95:
        return "wing", "carbon"
    if kind == "dark" and c.y > 1.85 and ax > 0.45 and c.z > 0.8:
        return "wing", "carbon"  # the two uprights
    if c.y < -1.55:
        if 0.45 < ax and c.z > 0.5 and c.y > -2.1:
            return f"headlight_{s}", "light_housing"
        return "bumper_front", role
    if c.y > 1.75 and mx.z < 0.5:
        return "diffuser", role
    if c.y > 1.85:
        return "bumper_rear", role
    if mn.z > 0.7 and -1.25 < c.y < 0.85 and ax < 0.62 and c.z > 0.88:
        return "roof", ("paint" if kind == "carbon" else role)  # roof and A-pillars: carbon on this build, painted on a stock SVJ
    if -1.5 < c.y < -1.1 and c.z > 0.7 and ax > 0.5:
        return f"fender_f{s}", role
    if ax > 0.68 and -0.8 < c.y < -0.5 and c.z > 0.7:
        return f"mirror_{s}", role  # mirror base on the window sill
    if ax > 0.66 and 0.5 < c.y < 1.0 and 0.2 < c.z < 0.75 and nfaces < 4000:
        return f"intake_{s}", role  # the side air intakes ahead of the rear wheels, and their fins
    if 0.55 < ax < 0.95 and -0.9 < c.y < 0.35 and 0.35 < c.z and mx.y - mn.y > 0.5 and mx.z - mn.z > 0.3:
        return f"door_{s}", "interior"  # door cards
    return "body", role


SKIRT_X = 0.75  # the skirts' centre section (under the floor) stays with the body


def split_faces(how, c):
    """Face-by-face refinement for islands holding more than one part. `c` is the face centre."""
    s = side(c.x)
    if how == "frontclip":
        # one island = front bumper + both front fenders, running back along the sills to the doors.
        # The bumper is everything below the headlights' lower edge, plus the nose between them
        # (ahead of the front lid); the fenders run from the headlights back to the doors.
        if c.z < 0.5 or (abs(c.x) < 0.55 and c.y < -2.0):
            return "bumper_front" if c.y < -1.55 else f"skirt_{s}" if c.y > -0.95 else f"fender_f{s}"
        if abs(c.x) < 0.5 and c.y > -1.45:
            return "body"  # the scuttle under the windshield
        return f"fender_f{s}"
    if how == "skirts":
        return f"skirt_{s}" if abs(c.x) > SKIRT_X else "body"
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
unclassified = defaultdict(int)

sources = [o for o in bpy.data.objects if o.type == "MESH"]
for src in sources:
    material = src.material_slots[0].material
    kind = SOURCE_KIND[material]
    group = group_of(src)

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
        mn = type(co)((min(xs), min(ys), min(zs)))
        mx = type(co)((max(xs), max(ys), max(zs)))
        hit = classify(group, kind, (mn + mx) / 2, mn, mx, len(faces))
        if hit is None:
            unclassified[f"{src.name} ({group}, {kind})"] += len(faces)
            hit = ("body", "trim")
        part, role = hit
        for f in faces:
            face_part[f] = split_faces(part[6:], mesh.polygons[f].center) if part.startswith("SPLIT:") else part
            face_role[f] = role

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

for what, n in sorted(unclassified.items()):
    print(f"UNCLASSIFIED {what}: {n} faces (left in body)")

# ---------------------------------------------------------------------- export

for o in list(bpy.data.objects):
    if not any(o in objs for objs in pieces.values()):
        bpy.data.objects.remove(o, do_unlink=True)

root = bpy.data.objects.new("car", None)
bpy.context.scene.collection.objects.link(root)

# Pieces made of hundreds of small closed islands (the tread blocks of the tyres, the ring
# of bolts round each rim's lip) keep almost all their triangles in optimize-model.mjs,
# which locks open borders so panel edges stay put. Blender's collapse decimation has no
# such lock, so these are thinned here instead. Both are black on the site.
DECIMATE = {r"^wheel_..__tire$": 0.2, r"^wheel_..__chrome$": 0.1, r"^brake_..__disc$": 0.3}
depsgraph = bpy.context.evaluated_depsgraph_get()

for name in sorted(pieces):
    objs = pieces[name]
    if len(objs) > 1:
        with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs):
            bpy.ops.object.join()
    obj = objs[0]
    ratio = next((r for pattern, r in DECIMATE.items() if re.match(pattern, name)), None)
    if ratio:
        mod = obj.modifiers.new("decimate", "DECIMATE")
        mod.ratio = ratio
        depsgraph.update()
        baked = bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph))
        obj.modifiers.remove(mod)
        obj.data = baked
        report[name] = sum(len(p.vertices) - 2 for p in baked.polygons)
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
