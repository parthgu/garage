#!/usr/bin/env bash
# Rebuild public/models/lamborghini-urus/car.glb from the Sketchfab download.
#
#   scripts/build-lamborghini-urus.sh [path/to/scene.gltf]
#
# Needs Blender 4.2+ (set BLENDER=/path/to/blender if it is not on PATH; built with 5.3.1).
# See docs/MODEL.md ("The Lamborghini Urus model").
#
# The model is CC-BY-NC-4.0 (non-commercial, like this site). The raw download
# stays in the git-ignored public/models/local/; the built GLB is committed.
set -euo pipefail
cd "$(dirname "$0")/.."

SLUG=lamborghini-urus
SRC="${1:-public/models/local/$SLUG/source/scene.gltf}"
BLENDER="${BLENDER:-blender}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

[ -f "$SRC" ] || { echo "Not found: $SRC - download the model first (docs/MODEL.md)"; exit 1; }

# 1. split by part, assign role materials, name nodes <part>__<role>
"$BLENDER" -b --factory-startup -P "scripts/blender/build_$SLUG.py" -- --src "$SRC" --out "$TMP/source.glb" \
  | grep -E "^(TOTAL|WROTE|UNKNOWN|UNCLASSIFIED)|Error|Traceback" || true
[ -f "$TMP/source.glb" ] || { echo "Blender export failed"; exit 1; }

# 2. simplify + compress. The source is 1.26M triangles, and 1.15M of them are the
#    wheels and brakes (every rim spoke ~20k triangles, every tyre ~116k). The Blender
#    step already decimates those (see DECIMATE in the script: this optimiser locks
#    island borders and cannot thin them). Here only the grille mesh, the diffuser fins
#    and the tailgate lettering are trimmed; the painted panels, carbon kit, glass and
#    lamps are left alone.
mkdir -p "public/models/$SLUG"
node scripts/optimize-model.mjs "$TMP/source.glb" "public/models/$SLUG/car.glb" \
  --ratio 1 \
  --part-ratio "grille__trim=0.35" \
  --part-ratio "diffuser__carbon=0.6" \
  --part-ratio "decklid__keep_lettering=0.5" \
  --part-ratio "body__interior=0.6" \
  --texture-size 512

node scripts/inspect-model.mjs "public/models/$SLUG/car.glb" --binding "public/models/$SLUG/binding.json" | sed -n '/^binding/,$p'
