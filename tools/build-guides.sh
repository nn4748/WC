#!/bin/sh
# يحوّل كل PDF في مجلد guides إلى صور صفحات خفيفة للعرض في الموقع
# الاستخدام: sh tools/build-guides.sh   (يحتاج pdftoppm و python3 مع Pillow)
cd "$(dirname "$0")/.." || exit 1
for f in guides/*.pdf; do
  id=$(basename "$f" .pdf); out="guides/$id"; rm -rf "$out"; mkdir -p "$out"
  pdftoppm -r 110 -png "$f" "$out/p"
  python3 - "$out" <<'PY'
import sys, glob, os
from PIL import Image
for p in sorted(glob.glob(sys.argv[1] + "/p-*.png")):
    n = int(p.rsplit("-", 1)[1].split(".")[0])
    im = Image.open(p).convert("RGB")
    if im.width > 1000: im = im.resize((1000, round(im.height * 1000 / im.width)), Image.LANCZOS)
    im.save(f"{sys.argv[1]}/{n}.webp", "WEBP", quality=78, method=6)
    os.remove(p)
PY
  echo "$id: $(ls $out | wc -l) pages"
done
