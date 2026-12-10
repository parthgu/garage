"""Build the BMW S 1000 RR GLB from the Sketchfab download.

Source: "BMW S1000RR 2019" by VTX, CC-BY-NC-SA-4.0
        https://sketchfab.com/3d-models/bmw-s1000rr-2019-f842e86791ae4820aa7d45f76ecc94dc
        (download the glTF, unzip to public/models/local/bmw-s1000rr/source/ - git-ignored)

The built GLB is an adaptation, so it is CC-BY-NC-SA-4.0 too (ShareAlike).

Usage (Blender 4.2+; written against 5.3, see "Blender 5.x" below), headless:

    blender -b --factory-startup -P scripts/blender/build_bmw-s1000rr.py -- \
        --src public/models/local/bmw-s1000rr/source/scene.gltf --out /tmp/s1000rr-source.glb

then `pnpm model:optimize` (scripts/build-bmw-s1000rr.sh does both).

What it does
------------
The first motorcycle on the site. Like the M4 download, this one is organised by
*material*, but every mesh is also skinned to exactly one bone of a motorcycle rig
(`forks_u`, `wheel_lf`, `swingarm`, `bodyshell`, `misc_a`..`misc_g`, ...; see the
provenance note in docs/MODEL.md). So the source object already says which assembly
a mesh belongs to (fork, front wheel, swingarm, ...), and only the three big meshes
- the painted panels, the black panels and the frame-and-engine - need to be split
by island. The script:

  1. imports the glTF and bakes every mesh into world space (the armatures are at
     their rest pose, so this is the mesh as authored) - which flattens the
     Sketchfab / GLTF_created_* wrappers;
  2. drops what is not the stock bike: the winglets (`bmws19_wings`), an aftermarket
     slip-on exhaust (`bmws19_exh_1`: its own headers, link pipe, hanger and silencer,
     drawn over the stock ones) and two 12-triangle helper boxes (`bmws19_null*`).
     The stock silencer is kept: the source hides it with a fully transparent
     material, which does not matter here because it gets a role material;
  3. maps every remaining object to a manifest part (`SOURCES`), or classifies its
     connected islands by position (`classify_*`); left/right is the bike's own
     (its right-hand side is +X here);
  4. hands the small hardware (fasteners) to whichever part is nearest, so it comes
     away with the panel it holds on;
  5. gives every piece a *role* material: that is what repaints the bike black
     metallic. The livery (Motorsport white / blue / red, the S1000 RR lettering)
     is in the paint texture and goes black with it. The real BMW roundels are kept:
     they are printed in the same texture, so the faces under each roundel are
     copied into a decal just above the paint, textured with a crop of that roundel
     whose surround is transparent (`add_badges`). The headlight internals keep their
     original material as well (`keep_*`);
  6. joins everything into one node per part + material, named `<part>__<material>`
     - the naming convention the app binds by, so the binding needs no part map.

Coordinates below are the download's own, after import (Blender, Z up), in metres
at the scale the upload is set to: the nose points to +Y, the bike's right-hand
side is +X, the tyres stand on z = -0.482, and the bike is 1.93 long (the app
scales it to the manifest's 2.073 m).

Blender 5.x
-----------
Written for 5.3 (the other cars' scripts were written for 4.5 LTS). The one change
that matters: `Material.use_nodes` is deprecated, so role materials are created as
they come and never touch it (the exporter writes them as plain materials either
way, and the app replaces them by role).
"""

import sys
from collections import defaultdict

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


SRC = arg("--src")
OUT = arg("--out", "s1000rr-source.glb")
if not SRC:
    raise SystemExit("usage: blender -b -P build_bmw-s1000rr.py -- --src scene.gltf --out out.glb")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

# ----------------------------------------------------------------- what to drop

DROP = {
    "Object_8": "winglets (bmws19_wings: an add-on, not on the 2019 bike)",
    "Object_15": "helper box (bmws19_null2)",
    "Object_22": "helper box (bmws19_null)",
    "Object_158": "aftermarket silencer (bmws19_exh_1)",
    "Object_160": "aftermarket headers, link pipe and hanger (bmws19_exh_1)",
}

# ------------------------------------------------------------------ classifying


def side(x):
    """The bike's own left/right: its right-hand side is +X."""
    return "r" if x > 0 else "l"


def classify_paint(c, mn, mx, n):
    """Object_39, the painted panels (the livery texture)."""
    if mx.y < -0.36:
        return "tail"  # the tail section and the pillion seat cover
    if mn.y > 0.35:
        return "fairing_front"  # the nose, in two halves
    if mx.z < -0.1:
        return f"fairing_{side(c.x)}"  # the painted lower corners of the side fairings
    if abs(c.x) > 0.06 and mx.y > 0.6:
        return f"fairing_{side(c.x)}"  # the side fairings
    if mn.z > 0.1 and -0.25 < c.y < 0.4:
        return "tank"  # the tank cover, its rear section and the knee recesses
    return "SMALL"


def classify_black(c, mn, mx, n):
    """Object_97, the black panels."""
    if n > 20000:
        return "SPLIT:lr"  # both lower fairings and the belly between them: one island
    if mx.y < -0.4:
        return "tail"  # the tail's sides and underside
    if mn.y > 0.5:
        return "fairing_front"  # under the nose
    if mx.y > 0.35:
        return f"fairing_{side(c.x)}"  # the vent fins and the upper inner panels
    if mn.z > 0.1:
        return "tank"  # the black flanks of the tank, running back under the seat
    return "SMALL"


def classify_chassis(c, mn, mx, n):
    """Object_41, the frame, the engine and the radiator (one atlas)."""
    if n > 5000 or (n > 600 and mn.y < -0.45 and mn.z > 0):
        return "frame"  # the aluminium bridge frame, and the rear subframe's two rails
    if abs(c.x) < 0.21 and 0.29 < c.y < 0.5 and -0.16 < c.z < 0.2 and mx.y - mn.y < 0.2:
        return "radiator"
    if -0.2 < c.y < 0.32 and c.z < 0.13 and abs(c.x) < 0.19:
        # (behind it, the rear shock and the footrest hangers stay with the frame)
        return "engine"
    if c.z > 0.12 and (c.y < -0.4 or c.y > 0.5 or abs(c.x) > 0.15):
        # trim in the panels' own atlas: the tail's inner sides, the nose's air intake, edge
        # strips along the fairings. They go with the panel they sit in. (The middle - the
        # airbox and throttle bodies under the tank - stays with the frame.)
        return "NEAREST_PANEL"
    return "body"


def classify_fork_lower(c, mn, mx, n):
    """Object_51: the two front calipers and the hardware on the fork's feet."""
    if n > 1000:
        return f"brake_f{side(c.x)}"
    return "fork"


def classify_swingarm(c, mn, mx, n):
    """Object_99, rigged to the swingarm: the arm, the chain guard, the shock linkage - and,
    in this file, the right footrest hanger and brake pedal, which belong to the frame."""
    if mx.z > 0.1:
        return "body"
    return "swingarm"


def classify_rear_lights(c, mn, mx, n):
    """Object_87: the plate holder, and the stalks of the rear lights."""
    if abs(c.x) > 0.055 and c.z > 0.32:
        return "taillight"
    return "plate"


def by_side(prefix):
    return lambda c, mn, mx, n: f"{prefix}{side(c.x)}"


# object -> (part or island classifier, role). A role of None keeps the source material.
SOURCES = {
    # wheels and brakes
    "Object_111": ("wheel_f", "rim"),
    "Object_113": ("wheel_f", "tire"),
    "Object_115": ("wheel_r", "rim"),
    "Object_117": ("wheel_r", "tire"),
    "Object_29": (by_side("brake_f"), "disc"),
    "Object_51": (classify_fork_lower, "caliper"),
    "Object_31": ("brake_r", "disc"),
    "Object_33": ("brake_r", "caliper"),
    "Object_35": ("brake_r", "caliper"),
    # front end
    "Object_55": ("fork", "chrome"),  # tubes and the lower triple clamp
    "Object_53": ("fork", "chrome"),
    "Object_73": ("fork", "trim"),  # the side reflectors
    "Object_75": ("mudguard", "paint"),
    "Object_57": ("handlebars", "trim"),  # clip-ons, levers, switch gear, top yoke
    "Object_77": (by_side("mirror_"), "trim"),
    "Object_79": (by_side("mirror_"), "chrome"),  # the mirror glass
    "Object_95": (None, "glass"),  # windscreen (+ the display's glass, see SPLIT_SCREEN)
    "Object_45": ("dash", "trim"),
    "Object_43": ("dash", "light_housing"),
    "Object_47": ("dash", "glass"),
    # headlights
    "Object_59": ("headlight_l", "light_glass"),
    "Object_63": ("headlight_r", "light_glass"),
    "Object_61": ("headlight_l", None),
    "Object_65": ("headlight_r", None),
    "Object_91": (by_side("headlight_"), None),
    "Object_93": (by_side("headlight_"), "light_housing"),
    # rear
    "Object_103": ("taillight", "light_glass"),
    "Object_107": ("taillight", "light_glass"),
    "Object_105": ("taillight", "light_emissive_rear"),
    "Object_109": ("taillight", "light_emissive_rear"),
    "Object_85": ("taillight", "light_emissive_rear"),
    "Object_87": (classify_rear_lights, "trim"),
    "Object_81": ("plate", "trim"),
    "Object_83": ("plate", "trim"),
    "Object_37": ("seat", "interior"),
    # swingarm, chain, hugger
    "Object_99": (classify_swingarm, "chrome"),
    "Object_101": ("swingarm", "chrome"),
    "Object_67": ("swingarm", "chrome"),  # the chain
    "Object_49": ("swingarm", "trim"),  # the hugger over the rear tyre
    # stock exhaust: headers, the pre-silencer under the engine, link pipe and silencer
    "Object_71": ("exhaust", "chrome"),
    "Object_69": ("exhaust", "chrome"),
    # the three big ones, by island
    "Object_39": (classify_paint, "paint"),
    "Object_97": (classify_black, "paint"),
    "Object_41": (classify_chassis, "chrome"),
    # fasteners: to the nearest part
    "Object_89": ("NEAREST", "chrome"),
}

# per part, a different role than the source object's: of the frame-and-engine atlas, only the
# frame is bare metal; the engine, the radiator and the trim pieces in the panels are matte
ROLE_FOR_PART = {"Object_41": lambda part: "chrome" if part == "frame" else "trim"}

# what a "NEAREST_PANEL" island may go to ("NEAREST" and "SMALL" may go to any part)
PANELS = ["fairing_front", "fairing_l", "fairing_r", "tank", "tail"]
UNRESOLVED = ("NEAREST", "NEAREST_PANEL", "SMALL")

# source material -> name of the material it keeps (role None above)
KEEP_NAME = {"lights_f": "keep_light"}

# The BMW roundels, printed in the livery texture (Object_39's Material.002): UV centre
# and radius (Blender UV, v up). Measured off the 4096 px texture.
ROUNDELS = [(0.1650, 0.6072, 0.0303), (0.2693, 0.2663, 0.0437), (0.7305, 0.1579, 0.0303)]

_roles = {}


def role_material(role):
    if role not in _roles:
        _roles[role] = bpy.data.materials.new(role)
    return _roles[role]


# Source materials are renamed out of the way first, so a role material can own its
# name exactly ("glass", not "glass.001").
for _m in list(bpy.data.materials):
    _m["source_name"] = _m.name
    _m.name = f"src_{_m.name}"

# ------------------------------------------------------------------ processing

EPS = 0.0015  # 1.5 mm: vertices this close count as one when finding islands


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


depsgraph = bpy.context.evaluated_depsgraph_get()
sources = {o.name: o for o in bpy.data.objects if o.type == "MESH" and not o.name.startswith("Icosphere")}

unknown = sorted(set(sources) - set(SOURCES) - set(DROP))
if unknown:
    print("UNCLASSIFIED objects (not in SOURCES or DROP):", ", ".join(unknown))
for name in DROP:
    print(f"DROP {name}: {DROP[name]}")

# (object, mesh, per-face part, per-face role, source material)
work = []
for name, (rule, role) in SOURCES.items():
    src = sources[name]
    material = src.material_slots[0].material
    mesh = bpy.data.meshes.new_from_object(src.evaluated_get(depsgraph), preserve_all_data_layers=True, depsgraph=depsgraph)
    mesh.transform(src.matrix_world)
    if src.matrix_world.determinant() < 0:
        mesh.flip_normals()

    nf = len(mesh.polygons)
    face_part = [None] * nf
    if rule is None:  # Object_95: the windscreen, and the small island that is the display's glass
        label = islands_of(mesh)
        size = defaultdict(int)
        for root in label:
            size[root] += 1
        for i, root in enumerate(label):
            face_part[i] = "windscreen" if size[root] > 1000 else "dash"
    elif isinstance(rule, str):
        face_part = [rule] * nf
    else:
        label = islands_of(mesh)
        groups = defaultdict(list)
        for i, root in enumerate(label):
            groups[root].append(i)
        for faces in groups.values():
            cos = [mesh.vertices[v].co for f in faces for v in mesh.polygons[f].vertices]
            mn = Vector([min(c[k] for c in cos) for k in range(3)])
            mx = Vector([max(c[k] for c in cos) for k in range(3)])
            part = rule((mn + mx) / 2, mn, mx, len(faces))
            for f in faces:
                face_part[f] = part
        for f, part in enumerate(face_part):
            if part == "SPLIT:lr":
                face_part[f] = f"fairing_{side(mesh.polygons[f].center.x)}"
    work.append((name, mesh, face_part, role, material))

# ---- fasteners and stray small islands: to the nearest classified part ----------
anchors = defaultdict(list)
for name, mesh, face_part, role, material in work:
    for f, part in enumerate(face_part):
        if part not in UNRESOLVED and part != "body":
            anchors[part].append(mesh.polygons[f].center.copy())


def tree_of(parts):
    tree = KDTree(sum(len(anchors[p]) for p in parts))
    owners = []
    for part in parts:
        for p in anchors[part]:
            tree.insert(p, len(owners))
            owners.append(part)
    tree.balance()
    return tree, owners


everything = tree_of(sorted(anchors))
trees = {"NEAREST": everything, "SMALL": everything, "NEAREST_PANEL": tree_of(PANELS)}

for name, mesh, face_part, role, material in work:
    if not any(p in UNRESOLVED for p in face_part):
        continue
    label = islands_of(mesh)
    groups = defaultdict(list)
    for i, root in enumerate(label):
        if face_part[i] in UNRESOLVED:
            groups[root].append(i)
    for faces in groups.values():
        centre = sum((mesh.polygons[f].center for f in faces), Vector()) / len(faces)
        tree, owners = trees[face_part[faces[0]]]
        _, index, _ = tree.find(centre)
        for f in faces:
            face_part[f] = owners[index]

# ------------------------------------------------------------------ the roundels


def roundel_images(material):
    """One small RGBA image per roundel, cropped from the livery texture; transparent outside the roundel."""
    tex = next(n.image for n in material.node_tree.nodes if n.type == "TEX_IMAGE" and n.image)
    w, h = tex.size
    px = np.empty(w * h * 4, dtype=np.float32)
    tex.pixels.foreach_get(px)
    px = px.reshape(h, w, 4)
    out = []
    for k, (u, v, r) in enumerate(ROUNDELS):
        half = int(r * w * 1.15)
        cx, cy = int(u * w), int(v * h)
        crop = px[cy - half : cy + half, cx - half : cx + half].copy()
        yy, xx = np.mgrid[-half:half, -half:half] + 0.5
        dist = np.sqrt(xx * xx + yy * yy)
        rim = r * w
        crop[..., 3] = np.clip(rim + 0.5 - dist, 0, 1)  # one antialiased pixel at the edge of the black ring
        img = bpy.data.images.new(f"bmw_roundel_{k}", 2 * half, 2 * half, alpha=True)
        img.pixels.foreach_set(crop.ravel())
        img.pack()
        out.append((img, cx - half, cy - half, 2 * half, w, h))
    return out


def badge_material(k, img):
    m = bpy.data.materials.new(f"keep_badge_{k}")
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    node = nt.nodes.new("ShaderNodeTexImage")
    node.image = img
    nt.links.new(node.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(node.outputs["Alpha"], bsdf.inputs["Alpha"])
    bsdf.inputs["Roughness"].default_value = 0.25
    bsdf.inputs["Metallic"].default_value = 0.0
    return m


badges = []  # (part, mesh piece, material)


def add_badges(mesh, face_part, material):
    """Copy the faces printed with a roundel into a decal piece, lifted just off the paint."""
    uv = mesh.uv_layers.active.data
    images = roundel_images(material)
    for k, (u, v, r) in enumerate(ROUNDELS):
        img, x0, y0, size, w, h = images[k]
        mat = badge_material(k, img)
        hit = defaultdict(list)
        for poly in mesh.polygons:
            # (the source's UVs run outside 0..1 - the texture repeats - so compare them wrapped)
            if any((uv[li].uv.x % 1 - u) ** 2 + (uv[li].uv.y % 1 - v) ** 2 < (r * 1.05) ** 2 for li in poly.loop_indices):
                hit[face_part[poly.index]].append(poly.index)
        for part, faces in hit.items():
            bm = bmesh.new()
            bm.from_mesh(mesh)
            bm.faces.ensure_lookup_table()
            keep = set(faces)
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.index not in keep], context="FACES")
            layer = bm.loops.layers.uv.active
            for f in bm.faces:
                for loop in f.loops:
                    t = loop[layer].uv
                    loop[layer].uv = ((t.x % 1 * w - x0) / size, (t.y % 1 * h - y0) / size)
            for vert in bm.verts:
                vert.co += vert.normal * 0.0004  # 0.4 mm off the paint: no z-fighting, no visible gap
            piece = bpy.data.meshes.new(f"{part}__keep_badge_{k}")
            bm.to_mesh(piece)
            bm.free()
            piece.materials.clear()
            piece.materials.append(mat)
            centre = sum((mesh.polygons[f].center for f in faces), Vector()) / len(faces)
            print(f"BADGE {k} -> {part:14s} faces={len(faces):4d} at ({centre.x:.2f}, {centre.y:.2f}, {centre.z:.2f})")
            badges.append((part, piece, mat))


for name, mesh, face_part, role, material in work:
    if name == "Object_39":
        add_badges(mesh, face_part, material)

# ------------------------------------------------------------------ pieces

pieces = defaultdict(list)  # node name -> [objects]
report = defaultdict(int)


def emit(node_name, piece):
    obj = bpy.data.objects.new(piece.name, piece)
    bpy.context.scene.collection.objects.link(obj)
    pieces[node_name].append(obj)
    report[node_name] += sum(len(p.vertices) - 2 for p in piece.polygons)


for name, mesh, face_part, role, material in work:
    for part in sorted(set(face_part)):
        r = ROLE_FOR_PART[name](part) if name in ROLE_FOR_PART else role
        matname = r if r else KEEP_NAME[material["source_name"]]
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if face_part[f.index] != part], context="FACES")
        piece = bpy.data.meshes.new(f"{part}__{matname}")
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
        emit(f"{part}__{matname}", piece)

for part, piece, mat in badges:
    emit(f"{part}__{mat.name}", piece)

# ---------------------------------------------------------------------- export

for o in list(bpy.data.objects):
    if not any(o in objs for objs in pieces.values()):
        bpy.data.objects.remove(o, do_unlink=True)

root = bpy.data.objects.new("bike", None)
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
