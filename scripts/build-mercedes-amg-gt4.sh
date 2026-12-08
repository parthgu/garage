#!/usr/bin/env bash
# Build the Mercedes-AMG GT4 model from the Sketchfab download.
#
#   scripts/build-mercedes-amg-gt4.sh [path/to/scene.gltf]
#
# Needs Blender 4.2+ (set BLENDER=/path/to/blender if it is not on PATH).
#
# The source is CC-BY-NC-SA-4.0, so the result is a NonCommercial-ShareAlike
# derivative: it is written to the git-ignored public/models/local/ and is NOT
# committed. public/models/mercedes-amg-gt4/binding.json points the app at it.
# See docs/MODEL.md ("The Mercedes-AMG GT4 model").
set -euo pipefail
cd "$(dirname "$0")/.."

SRC="${1:-public/models/local/mercedes-amg-gt4/src/scene.gltf}"
OUT="public/models/local/mercedes-amg-gt4/car.glb"
BLENDER="${BLENDER:-blender}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

[ -f "$SRC" ] || { echo "Not found: $SRC - download the model first (docs/MODEL.md)"; exit 1; }

# 1. split by part (the painted shell along its UV seams), assign role materials,
#    crop the badge textures out of the livery / decal atlases, name nodes
"$BLENDER" -b --factory-startup -P scripts/blender/build_mercedes_amg_gt4.py -- \
  --src "$SRC" --out "$TMP/gt4-source.glb" --tmp "$TMP" | grep -E "^(TOTAL|WROTE)|Error|Traceback" || true
[ -f "$TMP/gt4-source.glb" ] || { echo "Blender export failed"; exit 1; }

# 2. simplify + compress. Almost half of the source is a fully detailed race
#    interior (cage, wiring, switch panels) that is only scenery here, and the
#    rims are 10k triangles each; the painted body is left alone.
mkdir -p "$(dirname "$OUT")"
node scripts/optimize-model.mjs "$TMP/gt4-source.glb" "$OUT" \
  --ratio 1 \
  --part-ratio "body__interior=0.15" \
  --part-ratio "door_*__interior=0.25" \
  --part-ratio "wheel_*__rim=0.45" \
  --part-ratio "body__trim=0.6" \
  --part-ratio "diffuser__trim=0.6" \
  --part-ratio "grille__trim=0.7" \
  --part-ratio "wing__trim=0.6" \
  --texture-size 512

node scripts/inspect-model.mjs "$OUT" --binding public/models/mercedes-amg-gt4/binding.json | sed -n '/^binding/,$p'
