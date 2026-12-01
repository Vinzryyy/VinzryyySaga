#!/bin/bash
# ./pass.sh <outdir> <blend> <ws> <tag> [extra fit.py options...]
# Garment, sleeves and shoes renders of one VRoid outfit on the web canvas (1240x1754), posed to Lemari Eli's base.
# The garment pass is everything but the shoes and legwear in one render, the sleeves pass the parts that follow the
# arms on their own (compose.cjs puts them over Eli's arms). The extra options go to the garment, sleeves and behind
# passes; the shoes pass looks down 30 degrees with the VRoid body of $VROID_DIR/<ws>.vrm as a holdout.
# The pose: shoulders raised 20 degrees, so the garment covers Eli's drawn shoulders, with the arm angle and length
# set so the hands still land on hers (x 802, y 844).
#   HIDE=a,b     leave these parts out (object-name substrings), e.g. pieces that float off Eli's drawn arms
#   BEHIND=a,b   render these parts on their own (<tag>_behind.png): they hang behind Eli, so compose.cjs keeps them only outside her
#   BLENDER      Blender 5 with the VRM add-on (default: the macOS app)
out=$1; blend=$2; ws=$3; tag=$4; shift 4
: "${VROID_DIR:?set VROID_DIR to the folder of exported VRoid outfits}"
BL=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
D=$(cd "$(dirname "$0")" && pwd)
HIDE=${HIDE:-}; BEHIND=${BEHIND:-}
X=$HIDE${BEHIND:+${HIDE:+,}$BEHIND}
POSE="--shrug=20 --arm=15.1 --armlen=1.228 --chest=1.12"
run() { local name=$1; shift
  "$BL" -b --python-exit-code 1 -P "$D/fit.py" -- "$blend" "$out/${tag}_$name.png" "$@" > "$out/${tag}_$name.log" 2>&1 || echo "FAILED $tag $name (see $out/${tag}_$name.log)"; }
run garment --hide=Shoes,Legwear${X:+,$X} $POSE "$@"
run sleeves --split --only=__sleeve ${X:+--hide=$X} $POSE "$@"
[ -n "$BEHIND" ] && run behind --only=$BEHIND $POSE "$@"
run shoes --only=Shoes --tilt=30 --holdout=$VROID_DIR/$ws.vrm
echo "done $tag"
