#!/usr/bin/env bash
# Rebuild public/models/lamborghini-aventador-svj/car.glb from the Sketchfab download.
#
#   scripts/build-lamborghini-aventador-svj.sh [path/to/scene.gltf]
#
# Needs Blender 4.2+ (set BLENDER=/path/to/blender if it is not on PATH); built with 5.3.1.
# See docs/MODEL.md ("The Aventador SVJ model").
#
# The model is CC-BY-NC-4.0 (non-commercial, like this site). The raw download
# stays in the git-ignored public/models/local/; the built GLB is committed.
set -euo pipefail
cd "$(dirname "$0")/.."

SLUG=lamborghini-aventador-svj
SRC="${1:-public/models/local/$SLUG/src/scene.gltf}"
BLENDER="${BLENDER:-blender}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

[ -f "$SRC" ] || { echo "Not found: $SRC - download the model first (docs/MODEL.md)"; exit 1; }

# 1. split by part, assign role materials, name nodes <part>__<role>
"$BLENDER" -b --factory-startup -P "scripts/blender/build_$SLUG.py" -- --src "$SRC" --out "$TMP/source.glb" \
  | grep -E "^(TOTAL|WROTE|UNCLASSIFIED|UNKNOWN)|Error|Traceback" || true
[ -f "$TMP/source.glb" ] || { echo "Blender export failed"; exit 1; }

# 2. simplify + compress. The source is 882k triangles, and more than half of them are
#    the wheels: 45k per tyre (tread blocks), 28k per rim, 30k per rim's ring of lip bolts,
#    16k per brake disc and hub. The taillights are another 137k of LED detail and the rear
#    bumper's honeycomb mesh 57k. Those are cut hard; the painted panels, glass and aero
#    are left alone (glossy black paint shows every facet).
mkdir -p "public/models/$SLUG"
node scripts/optimize-model.mjs "$TMP/source.glb" "public/models/$SLUG/car.glb" \
  --ratio 1 \
  --part-ratio "wheel_*__tire=1" \
  --part-ratio "wheel_*__rim=0.3" \
  --part-ratio "wheel_*__chrome=1" \
  --part-ratio "brake_*__disc=1" \
  --part-ratio "brake_*__caliper=0.5" \
  --part-ratio "taillight_*__light_*=0.3" \
  --part-ratio "bumper_rear__carbon=0.5" \
  --part-ratio "bumper_rear__keep_badge=0.3" \
  --part-ratio "exhaust__*=0.4" \
  --part-ratio "intake_*__carbon=0.5" \
  --part-ratio "bumper_front__carbon=0.6" \
  --part-ratio "body__carbon=0.6" \
  --error 0.002 \
  --texture-size 512

node scripts/inspect-model.mjs "public/models/$SLUG/car.glb" --binding "public/models/$SLUG/binding.json" | sed -n '/^binding/,$p'
