#!/usr/bin/env bash
# Rebuild public/models/bugatti-tourbillon/car.glb from the Sketchfab download
# ("2026 Bugatti Tourbillon" by Ddiaz Design, CC-BY-NC-SA-4.0 - see docs/MODEL.md).
#
#   scripts/build-bugatti-tourbillon.sh [path/to/scene.gltf]
#
# Needs Blender 4.2+ (set BLENDER=/path/to/blender if it is not on PATH).
# See docs/MODEL.md.
set -euo pipefail
cd "$(dirname "$0")/.."

SLUG=bugatti-tourbillon
SRC="${1:-public/models/local/$SLUG/src/scene.gltf}"
BLENDER="${BLENDER:-blender}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

[ -f "$SRC" ] || { echo "Not found: $SRC - download the model first (docs/MODEL.md)"; exit 1; }

# 1. split by part, assign role materials, name nodes <part>__<role>
"$BLENDER" -b --factory-startup -P "scripts/blender/build_$SLUG.py" -- --src "$SRC" --out "$TMP/source.glb" | grep -E "^(SCALE|TOTAL|WROTE|UNCLASSIFIED|DROPPED)|Error|Traceback" || true
[ -f "$TMP/source.glb" ] || { echo "Blender export failed"; exit 1; }

# 2. simplify + compress. A third of the source's triangles are the cabin (it is
#    seen through the glass and the open doors, but is not interactive), and much
#    of the rest is the V16 bay and wheel hardware; the painted panels, glass and
#    lamps are left alone.
mkdir -p "public/models/$SLUG"
node scripts/optimize-model.mjs "$TMP/source.glb" "public/models/$SLUG/car.glb" \
  --ratio 1 \
  --part-ratio "body__interior=0.3" \
  --part-ratio "engine__*=0.45" \
  --part-ratio "body__carbon=0.5" \
  --part-ratio "body__chrome=0.6" \
  --part-ratio "wheel_*__rim=0.6" \
  --part-ratio "brake_*__caliper=0.5" \
  --part-ratio "diffuser__carbon=0.7" \
  --part-ratio "exhaust__*=0.5" \
  --texture-size 512

node scripts/inspect-model.mjs "public/models/$SLUG/car.glb" --binding "public/models/$SLUG/binding.json" | sed -n '/^binding/,$p'
