#!/usr/bin/env bash
# Rebuild public/models/ferrari-laferrari/car.glb from the Sketchfab download.
#
#   scripts/build-ferrari-laferrari.sh [path/to/scene.gltf]
#
# Needs Blender 4.2+ (built with 5.3.1; set BLENDER=/path/to/blender if it is not on PATH).
# See docs/MODEL.md ("The LaFerrari model").
#
# The model is CC-BY-NC-SA-4.0 (non-commercial, like this site; ShareAlike, so the
# built GLB carries the same licence). The raw download stays in the git-ignored
# public/models/local/; the built GLB is committed.
set -euo pipefail
cd "$(dirname "$0")/.."

SLUG=ferrari-laferrari
SRC="${1:-public/models/local/$SLUG/source/scene.gltf}"
BLENDER="${BLENDER:-blender}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

[ -f "$SRC" ] || { echo "Not found: $SRC - download the model first (docs/MODEL.md)"; exit 1; }

# 1. split by part (the front clip, rear shell and tail along their UV seams),
#    assign role materials, name nodes <part>__<role>
"$BLENDER" -b --factory-startup -P "scripts/blender/build_$SLUG.py" -- --src "$SRC" --out "$TMP/source.glb" \
  | grep -E "^(TOTAL|WROTE|UNCLASSIFIED)|Error|Traceback" || true
[ -f "$TMP/source.glb" ] || { echo "Blender export failed"; exit 1; }

# 2. simplify + compress. Over half of the source's 587k triangles are wheel and
#    brake hardware (45k of moulded tread per tyre, 22k of disc and hub and 14k of
#    caliper per corner) and the cabin; those are simplified hard. The painted
#    panels, glass and lamps are left alone (the black paint shows any faceting).
mkdir -p "public/models/$SLUG"
node scripts/optimize-model.mjs "$TMP/source.glb" "public/models/$SLUG/car.glb" \
  --ratio 1 \
  --part-ratio "wheel_*__tire=1" \
  --part-ratio "brake_*__disc=0.35" \
  --part-ratio "brake_*__caliper=0.35" \
  --part-ratio "body__interior=0.35" \
  --part-ratio "body__trim=0.5" \
  --part-ratio "*__trim=0.7" \
  --part-ratio "exhaust__carbon=0.5" \
  --part-ratio "diffuser__carbon=0.6" \
  --error 0.002 \
  --texture-size 512

node scripts/inspect-model.mjs "public/models/$SLUG/car.glb" --binding "public/models/$SLUG/binding.json" | sed -n '/^binding/,$p'
