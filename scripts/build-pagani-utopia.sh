#!/usr/bin/env bash
# Rebuild public/models/pagani-utopia/car.glb from the Sketchfab download
# ("Pagani Utopia 2023" by DFLEX, CC-BY-4.0 - see docs/MODEL.md).
#
#   scripts/build-pagani-utopia.sh [path/to/scene.gltf]
#
# Needs Blender 4.2+ (set BLENDER=/path/to/blender if it is not on PATH).
# See docs/MODEL.md.
set -euo pipefail
cd "$(dirname "$0")/.."

SLUG=pagani-utopia
SRC="${1:-public/models/local/$SLUG/source/scene.gltf}"
BLENDER="${BLENDER:-blender}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

[ -f "$SRC" ] || { echo "Not found: $SRC - download the model first (docs/MODEL.md)"; exit 1; }

# 1. split by part, assign role materials, name nodes <part>__<role>
"$BLENDER" -b --factory-startup -P "scripts/blender/build_$SLUG.py" -- --src "$SRC" --out "$TMP/source.glb" | grep -E "^(TOTAL|WROTE|UNCLASSIFIED|UNKNOWN)|Error|Traceback" || true
[ -f "$TMP/source.glb" ] || { echo "Blender export failed"; exit 1; }

# 2. simplify + compress. The engine bay, the cabin and the lamp reflectors carry
#    most of the triangles; the painted panels and glass are left alone.
mkdir -p "public/models/$SLUG"
node scripts/optimize-model.mjs "$TMP/source.glb" "public/models/$SLUG/car.glb" \
  --ratio 1 \
  --part-ratio "engine__keep_engine=0.5" \
  --part-ratio "body__trim=0.6" \
  --part-ratio "body__interior=0.45" \
  --part-ratio "body__carbon=0.6" \
  --part-ratio "headlight_*__keep_light=0.5" \
  --part-ratio "taillight_*__keep_light=0.5" \
  --part-ratio "wheel_*__rim=0.6" \
  --part-ratio "wheel_*__tire=0.6" \
  --part-ratio "brake_*__caliper=0.5" \
  --error 0.002 \
  --texture-size 512

node scripts/inspect-model.mjs "public/models/$SLUG/car.glb" --binding "public/models/$SLUG/binding.json" | sed -n '/^binding/,$p'
