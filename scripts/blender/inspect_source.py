"""Look inside a downloaded model before writing a build script for it.

    blender -b --factory-startup -P scripts/blender/inspect_source.py -- <scene.gltf|.glb|.fbx|.obj|.blend>
    blender -b --factory-startup -P scripts/blender/inspect_source.py -- <file> --islands Object_101,Object_63 [--min-faces 120]

Without --islands: every mesh object (triangles, world-space bounds, materials,
parent path) and every material (base colour, alpha, textures).

With --islands: the connected islands of the named objects, largest first, with
their bounds - this is what tells you whether a "one mesh per material" model
can be split into panels (hood, doors, bumpers ...) by island, and where the
islands are. Edges are matched by position, so vertices duplicated along
UV/normal seams still connect. See build_m4.py for a script written from this
output.

Bounds are in Blender's space after import: Z is up. Work out which way the
nose points from where the hood / headlights / exhaust are.
"""

import sys
from collections import defaultdict

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
if not argv:
    raise SystemExit(__doc__)
src = argv[0]
names = argv[argv.index("--islands") + 1].split(",") if "--islands" in argv else []
min_faces = int(argv[argv.index("--min-faces") + 1]) if "--min-faces" in argv else 60

ext = src.lower().rsplit(".", 1)[-1]
if ext == "blend":
    bpy.ops.wm.open_mainfile(filepath=src)
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if ext in ("gltf", "glb"):
        bpy.ops.import_scene.gltf(filepath=src)
    elif ext == "fbx":
        bpy.ops.import_scene.fbx(filepath=src)
    elif ext == "obj":
        bpy.ops.wm.obj_import(filepath=src)
    else:
        raise SystemExit(f"don't know how to import .{ext}")

meshes = sorted((o for o in bpy.data.objects if o.type == "MESH"), key=lambda o: o.name)


def fmt(mn, mx):
    return f"x[{mn[0]:7.2f},{mx[0]:7.2f}] y[{mn[1]:7.2f},{mx[1]:7.2f}] z[{mn[2]:6.2f},{mx[2]:6.2f}]"


def parents(o):
    out = []
    while o.parent:
        o = o.parent
        out.append(o.name)
    return "/".join(reversed(out[:3]))


if not names:
    total = 0
    print(f"MESHES {len(meshes)}  (other objects: {len(bpy.data.objects) - len(meshes)})")
    for o in meshes:
        corners = [o.matrix_world @ Vector(c) for c in o.bound_box]
        mn = [min(v[i] for v in corners) for i in range(3)]
        mx = [max(v[i] for v in corners) for i in range(3)]
        o.data.calc_loop_triangles()
        tris = len(o.data.loop_triangles)
        total += tris
        mats = [s.material.name if s.material else None for s in o.material_slots]
        print(f"{o.name[:38]:38s} {tris:7d} {fmt(mn, mx)} mats={mats} parent={parents(o)[-70:]}")
    print(f"TOTAL triangles {total}")
    print("MATERIALS")
    for m in bpy.data.materials:
        nodes = m.node_tree.nodes if m.use_nodes else []
        bsdf = next((n for n in nodes if n.type == "BSDF_PRINCIPLED"), None)
        colour = [round(c, 2) for c in bsdf.inputs["Base Color"].default_value[:3]] if bsdf else None
        alpha = round(bsdf.inputs["Alpha"].default_value, 2) if bsdf else None
        textures = [n.image.name for n in nodes if n.type == "TEX_IMAGE" and n.image]
        print(f"  {m.name[:50]:50s} colour={colour} alpha={alpha} users={m.users} textures={textures}")
else:
    EPS = 0.0015
    for name in names:
        o = bpy.data.objects[name]
        mesh = o.data.copy()
        mesh.transform(o.matrix_world)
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
            for i in range(len(vs)):
                a, b = key[vs[i]], key[vs[(i + 1) % len(vs)]]
                edge = (a, b) if a <= b else (b, a)
                other = owner.setdefault(edge, poly.index)
                if other != poly.index:
                    ra, rb = find(poly.index), find(other)
                    if ra != rb:
                        parent[ra] = rb
        groups = defaultdict(list)
        for i in range(len(mesh.polygons)):
            groups[find(i)].append(i)
        mats = [s.material.name if s.material else None for s in o.material_slots]
        print(f"== {name} mats={mats} faces={len(mesh.polygons)} islands={len(groups)}")
        small = 0
        for faces in sorted(groups.values(), key=len, reverse=True):
            if len(faces) < min_faces:
                small += len(faces)
                continue
            cos = [mesh.vertices[v].co for f in faces for v in mesh.polygons[f].vertices]
            mn = [min(c[i] for c in cos) for i in range(3)]
            mx = [max(c[i] for c in cos) for i in range(3)]
            print(f"   faces={len(faces):6d} {fmt(mn, mx)}")
        print(f"   (+{small} faces in islands smaller than {min_faces})")
