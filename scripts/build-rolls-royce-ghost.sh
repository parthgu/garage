#!/usr/bin/env bash
# Rebuild public/models/rolls-royce-ghost/car.glb from the Sketchfab download.
#
#   scripts/build-rolls-royce-ghost.sh [path/to/scene.gltf]
#
# Needs Blender 4.2+ (set BLENDER=/path/to/blender if it is not on PATH).
# See docs/MODEL.md.
set -euo pipefail
cd "$(dirname "$0")/.."

SLUG=rolls-royce-ghost
SRC="${1:-public/models/local/$SLUG/source/scene.gltf}"
BLENDER="${BLENDER:-blender}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

[ -f "$SRC" ] || { echo "Not found: $SRC - download the model first (docs/MODEL.md)"; exit 1; }

# 1. drop variant duplicates, name nodes <part>__<role>, assign role materials
"$BLENDER" -b --factory-startup -P "scripts/blender/build_$SLUG.py" -- --src "$SRC" --out "$TMP/source.glb" | grep -E "^(TOTAL|WROTE|UNCLASSIFIED)|Error|Traceback" || true
[ -f "$TMP/source.glb" ] || { echo "Blender export failed"; exit 1; }

# 2. simplify + compress. The 21-inch rims (44k triangles each), the cabin (207k),
#    the tyre tread, the hidden chassis and the mesh in the lower front grille carry
#    most of the triangles; the painted panels, glass and lamps are left alone (the
#    glossy black paint shows every facet). The rest uses a looser error bound.
mkdir -p "public/models/$SLUG"
node scripts/optimize-model.mjs "$TMP/source.glb" "public/models/$SLUG/car.glb" \
  --ratio 1 \
  --error 0.005 \
  --part-ratio "wheel_*__rim=0.25" \
  --part-ratio "wheel_*__tire=0.35" \
  --part-ratio "brake_*__caliper=0.35" \
  --part-ratio "brake_*__disc=0.7" \
  --part-ratio "body__interior=0.2" \
  --part-ratio "body__trim=0.4" \
  --part-ratio "door_*__interior=0.4" \
  --part-ratio "door_*__trim=0.5" \
  --part-ratio "roof__interior=0.5" \
  --part-ratio "engine__trim=0.5" \
  --part-ratio "bumper_front__trim=0.3" \
  --part-ratio "grille__chrome=0.6" \
  --part-ratio "decklid__chrome=0.5" \
  --part-ratio "exhaust__*=0.6" \
  --part-ratio "headlight_*__light_housing=0.5" \
  --part-ratio "taillight_*__light_reflector=0.6" \
  --texture-size 512

node scripts/inspect-model.mjs "public/models/$SLUG/car.glb" --binding "public/models/$SLUG/binding.json" | sed -n '/^binding/,$p'
