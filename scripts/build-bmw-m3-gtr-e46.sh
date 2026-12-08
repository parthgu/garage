#!/usr/bin/env bash
# Rebuild the BMW M3 GTR (E46) model from the Sketchfab download.
#
#   scripts/build-bmw-m3-gtr-e46.sh [path/to/scene.gltf]
#
# Needs Blender 4.2+ (set BLENDER=/path/to/blender if it is not on PATH).
# See docs/MODEL.md ("The M3 GTR model").
#
# The model is CC-BY-NC-4.0 and its geometry comes from a video game, so the
# GLB is NOT committed: it is written to the git-ignored
# public/models/local/bmw-m3-gtr-e46/car.glb, which the committed
# public/models/bmw-m3-gtr-e46/binding.json points at.
set -euo pipefail
cd "$(dirname "$0")/.."

SRC="${1:-public/models/local/bmw-m3-gtr-e46/source/scene.gltf}"
OUT="public/models/local/bmw-m3-gtr-e46/car.glb"
BLENDER="${BLENDER:-blender}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

[ -f "$SRC" ] || { echo "Not found: $SRC - download the model first (docs/MODEL.md)"; exit 1; }

# 1. split by part, assign role materials, name nodes
"$BLENDER" -b --factory-startup -P scripts/blender/build_bmw-m3-gtr-e46.py -- --src "$SRC" --out "$TMP/m3-gtr-source.glb" \
  | grep -E "^(TOTAL|WROTE|UNKNOWN)|Error|Traceback" || true
[ -f "$TMP/m3-gtr-source.glb" ] || { echo "Blender export failed"; exit 1; }

# 2. compress. The source is only ~79k triangles, so nothing is simplified except
#    the cabin (scenery only) and the high-count hardware hidden behind the wheels.
mkdir -p "$(dirname "$OUT")"
node scripts/optimize-model.mjs "$TMP/m3-gtr-source.glb" "$OUT" \
  --ratio 1 \
  --part-ratio "body__interior=0.5" \
  --part-ratio "brake_*__caliper=0.5" \
  --texture-size 512

node scripts/inspect-model.mjs "$OUT" --binding public/models/bmw-m3-gtr-e46/binding.json | sed -n '/^binding/,$p'
