#!/usr/bin/env bash
# Rebuild public/models/m4/car.glb from the Sketchfab download
# ("BMW M4 Widebody Modified" by VTDAT23, CC-BY-4.0 - see docs/MODEL.md).
#
#   scripts/build-m4.sh [path/to/scene.gltf]
#
# Needs Blender 4.2+ (set BLENDER=/path/to/blender if it is not on PATH).
set -euo pipefail
cd "$(dirname "$0")/.."

SRC="${1:-public/models/local/bmw-m4-widebody/scene.gltf}"
BLENDER="${BLENDER:-blender}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

[ -f "$SRC" ] || { echo "Not found: $SRC - download the model first (docs/MODEL.md)"; exit 1; }

# 1. split by part, assign role materials, name nodes
"$BLENDER" -b --factory-startup -P scripts/blender/build_m4.py -- --src "$SRC" --out "$TMP/m4-source.glb" | grep -E "^(TOTAL|WROTE|WARNING)|Error|Traceback" || true
[ -f "$TMP/m4-source.glb" ] || { echo "Blender export failed"; exit 1; }

# 2. simplify + compress. A third of the source's triangles are interior, engine
#    and brake calipers that are barely seen; spend the budget on the body, the
#    wide-body kit and the lamps instead.
mkdir -p public/models/m4
node scripts/optimize-model.mjs "$TMP/m4-source.glb" public/models/m4/car.glb \
  --ratio 1 \
  --part-ratio "brake_*__caliper=0.2" \
  --part-ratio "wheel_*__rim=0.5" \
  --part-ratio "body__interior=0.3" \
  --part-ratio "body__keep_engine=0.45" \
  --part-ratio "body__carbon=0.5" \
  --part-ratio "bumper_front__carbon=0.5" \
  --part-ratio "decklid__carbon=0.6" \
  --part-ratio "decklid__trim=0.5" \
  --part-ratio "exhaust__*=0.5" \
  --part-ratio "headlight_*__keep_hl_plastic=0.6" \
  --part-ratio "headlight_*__light_housing=0.6" \
  --texture-size 512

node scripts/inspect-model.mjs public/models/m4/car.glb --binding public/models/m4/binding.json | sed -n '/^binding/,$p'
