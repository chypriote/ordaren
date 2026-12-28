"""PROTOTYPE, throwaway. Makes the test page for issue 177 in a folder: python build.py OUT"""
import base64, csv, json, re, shutil, sys
from pathlib import Path

HERE = Path(__file__).parent
GLOBE = HERE.parent / 'page'
ROOT = HERE.parent.parent
out = Path(sys.argv[1])
(out / 't').mkdir(parents=True, exist_ok=True)

js = (GLOBE / 'globe.js').read_text()


def patch(old, new):
    global js
    assert js.count(old) == 1, old
    js = js.replace(old, new)


# the canvas may leave room for panels
patch("vw=innerWidth;vh=innerHeight;", "vw=gc.clientWidth;vh=gc.clientHeight;")
# layers of the living world, under and over the map
patch(" // the border between the near face and the far face\n", " LIVE.under(cx);\n")
# the pictures beside a name in the cards and the lists
patch('src="../wiki/pictures/${u}"', 'src="${ARMS[u.split(\'/\').pop()]||\'\'}"')
patch(" // scale and position\n", " LIVE.over(cx,hits);\n")
patch("function show(o,go){pin=null;panel();", "function show(o,go){pin=null;panel();if(LIVE.show(o,go))return;")
patch("get c(){return[cam.x/D,cam.y/D,cam.s]}};", "get c(){return[cam.x/D,cam.y/D,cam.s]}};\nLIVE.init({proj,un,fly,card,close,km,smin,R,redraw:()=>dirty=true,size:()=>size(),get s(){return cam.s},PLACES,ROADS,VILLAGES,COL});")
patch("'../wiki/pictures/'+u}", "ARMS[u.split('/').pop()]||''}")
# icons for temples and monasteries
patch("if(p.g){const d=p.t=='abbey'?5:7;cx.moveTo(a[0],a[1]-d);cx.lineTo(a[0]+d,a[1]);cx.lineTo(a[0],a[1]+d);cx.lineTo(a[0]-d,a[1]);cx.closePath()}", "if(p.g){LIVE.sacred(cx,a,p.t=='abbey')}")
# only the road under the pointer and the chosen road have a name
patch("if(z>(small?1.6:1.25)){const fs=", "{const fs=")
patch("ROADS.filter(r=>r.n&&(r.k=='r'||z>1.7))", "ROADS.filter(r=>r.n&&LIVE.named(r))")
# a click on the map drops the chosen road or caravan
patch("const click=(x,y)=>{panel();", "const click=(x,y)=>{panel();LIVE.clear(x,y);")
# fewer files: no closest ground pictures
patch("while(L<3&&", "while(L<2&&")
(out / 'globe.js').write_text(js)

for name in ('data.js', 'height.png'):
    shutil.copy(GLOBE / name, out / name)
for tile in (GLOBE / 't').glob('[012]_*.webp'):
    shutil.copy(tile, out / 't' / tile.name)
for name in ('index.html', 'proto.js'):
    shutil.copy(HERE / name, out / name)

data = (GLOBE / 'data.js').read_text()
pics = {ROOT / 'wiki/pictures/08-all-places/foscar.webp'}
# the signs of the clans of the Sorenai
pics |= set((ROOT / 'wiki/pictures/06-the-three-peoples').glob('*shi.webp'))
for pic in re.findall(r'0[89][\w./-]*?-symbol\.svg|0[89][\w./-]*?\.webp', data):
    pics.add(ROOT / 'wiki/pictures' / pic.replace('-symbol.svg', '-arms.webp'))
# the signs of the faiths, the groves and the clans of Medrenne (Nico, 2026-12-28)
pics |= set((HERE / 'symbols').glob('*.webp'))
# the symbols of the regions of the Ondavan, for their cards
pics |= set((ROOT / 'wiki/pictures/07-the-regions-of-the-ondavan').glob('symbol-*.svg'))
arms = {p.name: ('data:image/svg+xml;base64,' if p.suffix == '.svg' else 'data:image/webp;base64,') + base64.b64encode(p.read_bytes()).decode() for p in sorted(pics) if p.exists()}
(out / 'arms.js').write_text('const ARMS=' + json.dumps(arms) + ';\n')

people = list(csv.DictReader((ROOT / 'wiki/numbers/people.csv').open()))
(out / 'people.js').write_text('const PEOPLE=' + json.dumps(people, ensure_ascii=False, separators=(',', ':')) + ';\n')
