#!/usr/bin/env bash
# Rebuild public/models/porsche-911-gt3-rs/car.glb from the Sketchfab download.
#
#   scripts/build-porsche-911-gt3-rs.sh [path/to/scene.gltf]
#
# Needs Blender 4.2+ (set BLENDER=/path/to/blender if it is not on PATH).
# See docs/MODEL.md.
set -euo pipefail
cd "$(dirname "$0")/.."

SLUG=porsche-911-gt3-rs
SRC="${1:-public/models/local/$SLUG/scene.gltf}"
BLENDER="${BLENDER:-blender}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

[ -f "$SRC" ] || { echo "Not found: $SRC - download the model first (docs/MODEL.md)"; exit 1; }

# 1. drop variant duplicates, name nodes <part>__<role>, assign role materials
"$BLENDER" -b --factory-startup -P "scripts/blender/build_$SLUG.py" -- --src "$SRC" --out "$TMP/source.glb" | grep -E "^(TOTAL|WROTE|UNCLASSIFIED)|Error|Traceback" || true
[ -f "$TMP/source.glb" ] || { echo "Blender export failed"; exit 1; }

# 2. simplify + compress. Tyre tread, brake calipers, the cabin, the chassis
#    underneath and the headlight internals carry most of the triangles; the
#    painted panels, glass and aero are left alone.
mkdir -p "public/models/$SLUG"
node scripts/optimize-model.mjs "$TMP/source.glb" "public/models/$SLUG/car.glb" \
  --ratio 1 \
  --part-ratio "wheel_*__tire=0.35" \
  --part-ratio "wheel_*__rim=0.6" \
  --part-ratio "brake_*__caliper=0.3" \
  --part-ratio "brake_*__disc=0.7" \
  --part-ratio "body__interior=0.3" \
  --part-ratio "body__trim=0.4" \
  --part-ratio "body__carbon=0.5" \
  --part-ratio "door_*__interior=0.4" \
  --part-ratio "decklid__trim=0.4" \
  --part-ratio "engine__trim=0.6" \
  --part-ratio "headlight_*__light_housing=0.5" \
  --part-ratio "bumper_front__trim=0.7" \
  --part-ratio "taillight__light_glass=0.7" \
  --texture-size 512

node scripts/inspect-model.mjs "public/models/$SLUG/car.glb" --binding "public/models/$SLUG/binding.json" | sed -n '/^binding/,$p'
