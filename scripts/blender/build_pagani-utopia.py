"""Build the Pagani Utopia GLB from the Sketchfab download.

Source: "Pagani Utopia 2023" by DFLEX, CC-BY-4.0
        https://sketchfab.com/3d-models/pagani-utopia-2023-a8a0264c80714a21b6f3e2ab4b538b0b
        (download the glTF, unzip to public/models/local/pagani-utopia/source/ - git-ignored)

Usage (Blender 4.2+; built with 5.3.1, headless):

    blender -b --factory-startup -P scripts/blender/build_pagani-utopia.py -- \
        --src public/models/local/pagani-utopia/source/scene.gltf --out /tmp/utopia-source.glb

normally via scripts/build-pagani-utopia.sh (see docs/MODEL.md).

What it does
------------
The download is a CSR2-style car asset (the same material scheme as the M4's):
130 meshes, one material each, under `desirefx_me_<n>` group nodes inside the
Sketchfab_model / root / GLTF_SceneRootNode wrappers. Unlike the M4, the groups
are already roughly by *assembly*: the front clamshell, the rear clamshell, each
door, each mirror, each wheel and brake are their own meshes. The main painted
shell (roof, sills, front and rear lower fascias) is one mesh made of separate
islands. So this script, copied from build_m4.py:

  1. imports the glTF and bakes every mesh into world space (which flattens the
     wrapper nodes),
  2. finds the connected islands of every mesh (positions welded virtually, so
     the mesh and its custom normals are untouched),
  3. classifies each island into a manifest part by which source mesh it comes
     from, where it is and what it is made of (`classify`), splitting
     left/right and front/rear; the roof is cut out of the central shell face
     by face (`split_faces`),
  4. gives every piece a *role* material (`paint`, `glass`, `tire`, ...) that the
     app shades itself - that is what repaints the car black metallic. The
     Pagani badges, the rear plate, the lamp reflectors and the engine keep
     their original textured materials (`keep_*`),
  5. joins pieces into one node per part + material, named `<part>__<material>`
     - the naming convention the app binds by, so no part map is needed.

Coordinates below are the model's own units after import (Blender, Z up; about
2.17 units to the metre - the app rescales to the manifest's length anyway).
The nose points to -Y, the car's right-hand side is -X (the steering wheel is
on +X, the car's left: a left-hand-drive car). The centreline is at x = CX, so
`dx` below is the signed distance from it (+ = the car's left). Front axle at
y ~ 12.1, rear axle at y ~ 18.1.
"""

import sys
from collections import defaultdict

import bmesh
import bpy
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


SRC = arg("--src")
OUT = arg("--out", "utopia-source.glb")
if not SRC:
    raise SystemExit("usage: blender -b -P build_pagani-utopia.py -- --src scene.gltf --out out.glb")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

CX = 7.145  # centreline (between the wheel centres)
FRONT_AXLE_Y = 12.13
REAR_AXLE_Y = 18.14

# ------------------------------------------------------------------- materials

# source material -> short key (exact names; unknown names are reported)
KINDS = {
    "CSR2_CarPaint": "paint",
    "CSR2_Coloured": "black",  # satin-black trim
    "CSR2_Base": "base",  # flat black: frits, floor, frames
    "CSR2_Carbon1": "carbon",
    "CSR2_Carbon1M": "carbon",
    "CSR2_Badge": "badge",
    "CSR2_ManufacturerPlate": "plate",
    "CSR2_Engine": "engine",
    "CSR2_EngineA": "engine",
    "CSR2_Light": "lamp",  # untextured lamp emitters
    "CSR2_Light.001": "reflector",  # textured lamp reflectors (Pagani lettering on the sheet)
    "GlassClear": "lens",
    "GlassRed": "redlens",
    "Window": "glass",
    "CSR2_Grille1": "mesh",
    "CSR2_Grille2": "mesh",
    "CSR2_Grille3": "mesh",
    "CSR2_Grille4": "mesh",
    "CSR2_Grille5": "mesh",
    "CSR2_Interior": "interior",
    "CSR2_InteriorA": "interior",
    "CSR2_InteriorColourZone": "interior",
    "CSR2_InteriorZone1": "interior",
    "CSR2_InteriorZone2A": "interior",
    "Material.001": "interior",  # a photo of an instrument cluster on the dash: dropped for the interior role
    "Material.002": "interior",
    "CSR2_Wheel1A_Rim": "rim",
    "CSR2_Wheel1A_Tire": "tyre",
    "CSR2_Wheel1A_Rotor": "disc",
    "CSR2_Calliper_Color": "caliper",
    "CSR2_CalliperZone": "caliper",
    "CSR2_CalliperBadge": "caliper",  # a blank white texture
    "wire_177088027": "drop",  # one stray 2-triangle helper
}

# materials that keep their original (textured) look instead of a role
KEEP = {"badge": "keep_badge", "plate": "keep_plate", "reflector": "keep_light", "engine": "keep_engine"}

SOURCE_KIND = {}
unknown = set()
for _m in list(bpy.data.materials):
    SOURCE_KIND[_m] = KINDS.get(_m.name)
    if SOURCE_KIND[_m] is None:
        unknown.add(_m.name)
        SOURCE_KIND[_m] = "black"
    _m.name = f"src_{_m.name}"  # out of the way, so role materials own their names exactly
if unknown:
    print("UNKNOWN MATERIALS", sorted(unknown))

# The kept materials carry CSR2-style extra maps (metal/roughness, normal, occlusion,
# specular) on three more UV sets. Keep only the colour texture (UV set 0) and flat
# metal/roughness values: at 512 px the rest adds bytes, not detail.
KEEP_FINISH = {"badge": (0.6, 0.35), "plate": (0.0, 0.6), "reflector": (1.0, 0.18), "engine": (0.55, 0.45)}
for _m, _kind in SOURCE_KIND.items():
    if _kind not in KEEP or not _m.node_tree:
        continue
    _nodes = _m.node_tree.nodes
    _bsdf = next((n for n in _nodes if n.type == "BSDF_PRINCIPLED"), None)
    if not _bsdf:
        continue
    _keep, _todo = set(), [_bsdf.inputs["Base Color"]]
    while _todo:  # every node upstream of the colour input
        for _l in _todo.pop().links:
            if _l.from_node not in _keep:
                _keep.add(_l.from_node)
                _todo += list(_l.from_node.inputs)
    for _n in list(_nodes):
        if _n.type == "TEX_IMAGE" and _n not in _keep:
            _nodes.remove(_n)
        elif _n.type == "TEX_IMAGE":
            for _l in list(_n.inputs["Vector"].links):
                _m.node_tree.links.remove(_l)  # back to the default UV set
    _bsdf.inputs["Metallic"].default_value, _bsdf.inputs["Roughness"].default_value = KEEP_FINISH[_kind]
    for _inp in ("Normal", "Specular IOR Level", "Specular Tint"):
        if _inp in _bsdf.inputs:
            for _l in list(_bsdf.inputs[_inp].links):
                _m.node_tree.links.remove(_l)

_roles = {}


def role_material(role):
    if role not in _roles:
        m = bpy.data.materials.new(role)
        _roles[role] = m
    return _roles[role]


# ------------------------------------------------------------------ classifying

# source meshes by assembly (the `desirefx_me_<n>` group they hang under)
FRONT_CLAMSHELL = {"Object_183", "Object_187", "Object_191", "Object_195", "Object_199", "Object_201", "Object_205",
                   "Object_209", "Object_213", "Object_217", "Object_453"}  # fmt: skip
REAR_CLAMSHELL = {"Object_329", "Object_333", "Object_337", "Object_341", "Object_345", "Object_349", "Object_351",
                  "Object_355", "Object_357", "Object_361", "Object_363", "Object_457"}  # fmt: skip
DOOR_L = {"Object_221", "Object_225", "Object_229", "Object_233", "Object_237", "Object_241", "Object_243",
          "Object_247", "Object_251", "Object_255", "Object_259", "Object_263"}  # fmt: skip
DOOR_R = {"Object_267", "Object_271", "Object_275", "Object_279", "Object_283", "Object_287", "Object_289",
          "Object_293", "Object_297", "Object_301", "Object_305", "Object_309"}  # fmt: skip
MIRRORS = {"Object_437", "Object_441"}
WING = {"Object_371", "Object_375", "Object_379", "Object_383"}  # the two active rear flaps
SHELL = "Object_25"  # the main painted shell: roof, sills, front and rear lower fascias

# glass panes, by their bounding boxes: the black frit / frame pieces that share a
# pane's box go with it
PANES = {
    "glass_windshield": ((12.0, 13.8), (-0.3, 0.45)),
    "roof": ((14.0, 15.45), (0.45, 0.62)),
    "glass_rear": ((15.6, 16.15), (0.2, 0.46)),
}


def side(dx):
    """The car's own left/right: its right-hand side is -X."""
    return "l" if dx > 0 else "r"


def corner(c):
    return ("f" if c.y < (FRONT_AXLE_Y + REAR_AXLE_Y) / 2 else "r") + side(c.x - CX)


def pane(c, mn, mx):
    for part, ((y0, y1), (z0, z1)) in PANES.items():
        if y0 <= mn.y and mx.y <= y1 and z0 <= mn.z and mx.z <= z1 and abs(c.x - CX) < 1.4:
            return part
    return None


def in_lamp(c):
    """the four round tail lamps, two per side at the outer ends of the tail"""
    return c.y > 19.15 and 1.4 < abs(c.x - CX) < 2.0 and -0.95 < c.z < -0.12


def classify(name, kind, c, mn, mx):
    """(part, role) for one island. `c` = bbox centre, mn/mx = bbox corners.
    A role of None keeps the source material. Returning part "SPLIT:<how>"
    asks for a face-by-face split of that island (see `split_faces`)."""
    dx = c.x - CX
    s = side(dx)
    wide = mx.x - mn.x > 2.5  # spans most of the car

    if kind == "drop":
        return None, None

    # ---- wheels and brakes: one mesh per corner -----------------------------------
    if kind in ("rim", "tyre") or (kind == "carbon" and abs(dx) > 1.9 and mn.z < -1.6 and mx.z > -0.6):
        # the carbon piece is the turbine-shaped extractor on the wheel face
        return f"wheel_{corner(c)}", {"rim": "rim", "tyre": "tire", "carbon": "carbon"}[kind]
    if kind == "disc":
        return f"brake_{corner(c)}", "disc"
    if kind == "caliper":
        return f"brake_{corner(c)}", "caliper"

    # ---- doors and mirrors ---------------------------------------------------------
    if name in MIRRORS:
        return f"mirror_{s}", "paint"
    if name in DOOR_L or name in DOOR_R:
        d = "l" if name in DOOR_L else "r"
        if abs(dx) > 2.05 and 13.15 < c.y < 13.75 and c.z > -0.35:
            return f"mirror_{d}", "carbon" if kind != "paint" else "paint"  # the stalk and its trim
        role = {"paint": "paint", "glass": "glass", "carbon": "carbon", "badge": None, "black": "trim"}.get(kind, "interior")
        return f"door_{d}", role

    # ---- the active rear flaps ------------------------------------------------------
    if name in WING:
        return "wing", "paint" if kind == "paint" else "trim"

    # ---- lamps ------------------------------------------------------------------------
    if kind in ("reflector", "lamp", "lens"):
        if c.y < 12:
            if c.z < -0.95:
                return "hood", "light_emissive_front" if kind == "lamp" else (None if kind == "reflector" else "light_glass")
            return f"headlight_{s}", None if kind == "reflector" else ("light_glass" if kind == "lens" else "light_emissive_front")
        if in_lamp(c):
            return f"taillight_{s}", None if kind == "reflector" else ("light_glass" if kind == "lens" else "light_emissive_rear")
        if c.y > 19 and abs(dx) < 0.4:
            return "bumper_rear", None if kind == "reflector" else ("light_glass" if kind == "lens" else "light_emissive_rear")
        return "body", None if kind == "reflector" else "light_glass"
    if kind == "redlens":
        return "bumper_rear", "light_glass"  # the low red strip in the rear fascia

    # ---- glass --------------------------------------------------------------------------
    if kind == "glass":
        if name in REAR_CLAMSHELL:
            return "decklid", "glass"  # the window over the engine
        p = pane(c, mn, mx)
        if p:
            return p, "glass"
        return "body", "glass"

    # ---- badges and the plate keep their artwork ---------------------------------------
    if kind == "badge":
        if name in FRONT_CLAMSHELL or (c.y < 13.2 and abs(dx) > 1.5) or c.y < 12:
            return "hood", None
        if name in REAR_CLAMSHELL or (15.3 < c.y < 19.2 and abs(dx) > 1.5):
            return "decklid", None
        if abs(dx) < 0.7 and 16.4 < c.y < 17.2 and c.z > -0.3:
            return "engine", None  # the lettering on the intake
        if c.y > 19.2:
            return "bumper_rear", None
        return "body", None
    if kind == "plate":
        return "bumper_rear", None

    # ---- the two clamshells -------------------------------------------------------------
    if name in FRONT_CLAMSHELL:
        if name == "Object_187" and abs(dx) > 1.0:
            return f"headlight_{s}", "light_housing"  # the carbon bowls behind the lamps
        role = {"paint": "paint", "carbon": "carbon", "black": "trim", "base": "trim", "engine": "trim"}.get(kind, "trim")
        return "hood", role
    if name in REAR_CLAMSHELL:
        if kind == "black" and in_lamp(c):
            return f"taillight_{s}", "light_housing"
        if kind == "black" and abs(dx) < 0.35 and c.y > 19.3:
            return "exhaust", "trim"  # the round surround of the four tailpipes
        role = {"paint": "paint", "carbon": "carbon", "black": "trim", "base": "trim", "engine": "trim"}.get(kind, "trim")
        return "decklid", role

    # ---- the main painted shell ---------------------------------------------------------
    if name == SHELL:
        if mx.y < 12.1 and mn.z < -1.0:
            return "bumper_front", "paint"  # the lower nose under the clamshell
        if mn.y > 18.3 or (c.y > 19.3 and abs(dx) < 0.3):
            return "bumper_rear", "paint"
        if c.y < 12.6 and c.z > -1.0 and abs(dx) > 1.0:
            return "hood", "paint"  # small pieces that sit in the clamshell
        if wide and mx.z > 0.5:
            return "SPLIT:roof", "paint"  # the central shell: cut the roof out of it
        return "body", "paint"

    # ---- everything else, by place -----------------------------------------------------
    p = pane(c, mn, mx) if kind in ("base", "black") else None
    if p:
        return p, "trim"

    if kind == "engine":
        if abs(dx) < 0.35 and c.y > 19.3 and c.z > -0.8:
            return "exhaust", None  # the pipes behind the tips
        if c.y > 15.9 and abs(dx) < 1.05 and c.z > -1.45:
            return "engine", None  # the V12, gearbox and the tubular frame around them
        return "body", "trim"  # suspension, hinges, actuators

    if kind == "carbon":
        if c.y < 12:
            return "bumper_front", "carbon"  # splitter and its fins
        if wide and mn.y > 15.9 and mx.z < -0.5:
            return "diffuser", "carbon"
        if abs(dx) < 1.5 and 15.9 < c.y < 17.8 and c.z > -1.2:
            return "engine", "carbon"  # airbox and cam covers
        return "body", "carbon"

    if kind == "black":
        if in_lamp(c):
            return f"taillight_{s}", "light_housing"
        if abs(dx) < 0.35 and c.y > 19.25 and c.z > -0.8:
            return "exhaust", "chrome"  # the four tailpipes
        if c.y < 11.9 and c.z < -0.65:
            return "bumper_front", "trim"  # the central intake and its surround
        if abs(dx) > 1.85 and 10.9 < c.y < 11.3:
            return "hood", "trim"  # the side markers set in the clamshell
        if abs(dx) > 1.85 and 15.4 < c.y < 15.85 and c.z < -0.4:
            return "decklid", "trim"
        if c.y > 19.3 and mx.z < -1.0:
            return "bumper_rear", "trim"
        return "body", "trim"

    if kind == "mesh":
        if name == "Object_49":
            return "bumper_rear", "trim"  # the mesh panel around the exhaust
        if c.y < 11.5:
            return "bumper_front", "trim"
        if name == "Object_65":
            return "body", "trim"  # vent behind the cabin
        if 15.9 < c.y < 17.5 and abs(dx) < 1.5:
            return "engine", "trim"
        return "body", "interior"  # gear gate, steering wheel and seat meshes

    if kind == "base":
        return "body", "trim"
    if kind == "interior":
        return "body", "interior"
    if kind == "paint":
        return "body", "paint"
    unclassified.append(f"{name} {kind} faces at ({c.x:.2f}, {c.y:.2f}, {c.z:.2f})")
    return "body", "trim"


unclassified = []

ROOF_Z = 0.40  # the roof panel: the shell above this height, between the screen and the rear window
ROOF_Y = (13.62, 15.62)


def split_faces(how, c, verts):
    """Face-by-face refinement for islands that hold more than one part.
    `c` is the face centre, `verts` its corner positions."""
    if how == "roof":
        if all(v.z > ROOF_Z and ROOF_Y[0] < v.y < ROOF_Y[1] for v in verts):
            return "roof"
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
dropped = 0

sources = [o for o in bpy.data.objects if o.type == "MESH"]
for src in sources:
    material = src.material_slots[0].material
    kind = SOURCE_KIND[material]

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
        mn = Vector((min(xs), min(ys), min(zs)))
        mx = Vector((max(xs), max(ys), max(zs)))
        part, role = classify(src.name, kind, (mn + mx) / 2, mn, mx)
        for f in faces:
            poly = mesh.polygons[f]
            if part and part.startswith("SPLIT:"):
                face_part[f] = split_faces(part[6:], poly.center, [mesh.vertices[v].co for v in poly.vertices])
            else:
                face_part[f] = part
            face_role[f] = role

    names = sorted({(face_part[i], face_role[i]) for i in range(len(face_part))}, key=str)
    for part, role in names:
        if part is None:
            dropped += sum(1 for i in range(len(face_part)) if face_part[i] is None)
            continue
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
            # two source materials can share a kept name (Engine / EngineA use the same
            # colour texture): the first one claimed keeps it and stands in for both
            shared = bpy.data.materials.get(matname)
            if shared is None:
                material.name = matname
                shared = material
            piece.materials.append(shared)
            while len(piece.uv_layers) > 1:  # only UV set 0 is still used (see KEEP_FINISH)
                piece.uv_layers.remove(piece.uv_layers[-1])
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
        with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs):
            bpy.ops.object.join()
    obj = objs[0]
    obj.name = name
    obj.data.name = name
    obj.parent = root
    print(f"PART {name:36s} tris={report[name]:7d}")
for u in unclassified:
    print("UNCLASSIFIED", u)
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
