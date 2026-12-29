#!/bin/sh
# sheet.sh <project dir> t1 t2 …  → <dir>/stills/sheet.jpg     NOSUB=1 = clean frames without captions, saved as stills/c_<t>.jpg
T=$(cd "$(dirname "$0")" && pwd); D=$(cd "$1" && pwd); shift; sh $T/build.sh "$D" || exit 1; PRE=t_; Q=''; [ -n "$NOSUB" ] && PRE=c_ && Q="--q nosub=1"
(cd ${LEMO_OPUSCAR_HOME:-$HOME/lemo-opuscar} && node core/render/still.mjs "$D" "$@" --size 1080x1920 $Q --prefix $PRE 2>&1 | grep -i 'error' -A4 | cut -c1-400)
python3 - "$D" $PRE "$@" <<'PY'
import sys
from PIL import Image
D,p,*ts=sys.argv[1:]; n=min(6,len(ts)); r=-(-len(ts)//n); im=Image.new('RGB',(n*400,r*711))
for i,t in enumerate(ts): im.paste(Image.open(f'{D}/stills/{p}{t}.jpg').resize((400,711)),((i%n)*400,(i//n)*711))
im.save(f'{D}/stills/sheet.jpg',quality=88)
PY
