#!/usr/bin/env bash
# Rebuild public/models/mercedes-amg-gt3-evo/car.glb from the Sketchfab download.
#
#   scripts/build-mercedes-amg-gt3-evo.sh [path/to/scene.gltf]
#
# Needs Blender 4.2+ (set BLENDER=/path/to/blender if it is not on PATH).
# See docs/MODEL.md ("The Mercedes-AMG GT3 Evo model").
set -euo pipefail
cd "$(dirname "$0")/.."

SRC="${1:-public/models/local/mercedes-amg-gt3-evo/src/scene.gltf}"
OUT="public/models/mercedes-amg-gt3-evo/car.glb"
BLENDER="${BLENDER:-blender}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

[ -f "$SRC" ] || { echo "Not found: $SRC - download the model first (docs/MODEL.md)"; exit 1; }

# 1. split by part (the central shell along its UV seams), assign role materials,
#    crop the stars out of the shared detail atlas, name nodes
"$BLENDER" -b --factory-startup -P scripts/blender/build_mercedes_amg_gt3_evo.py -- \
  --src "$SRC" --out "$TMP/gt3-source.glb" --tmp "$TMP" | grep -E "^(TOTAL|WROTE)|Error|Traceback" || true
[ -f "$TMP/gt3-source.glb" ] || { echo "Blender export failed"; exit 1; }

# 2. simplify + compress. The full race interior (190k triangles), the engine
#    and suspension, and 12.5k-triangle rims are simplified; painted panels,
#    glass and lamps are left alone (the black metallic paint shows faceting).
mkdir -p "$(dirname "$OUT")"
node scripts/optimize-model.mjs "$TMP/gt3-source.glb" "$OUT" \
  --ratio 1 \
  --part-ratio "body__interior=0.12" \
  --part-ratio "body__trim=0.4" \
  --part-ratio "brake_*__trim=0.3" \
  --part-ratio "brake_*__caliper=0.4" \
  --part-ratio "wheel_*__rim=0.45" \
  --part-ratio "bumper_*__trim=0.6" \
  --part-ratio "hood__trim=0.6" \
  --part-ratio "wing__trim=0.5" \
  --part-ratio "*__keep_light=0.7" \
  --error 0.002 \
  --texture-size 512

node scripts/inspect-model.mjs "$OUT" --binding public/models/mercedes-amg-gt3-evo/binding.json | sed -n '/^binding/,$p'
