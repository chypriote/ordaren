# Builds the test page from globe/page. Usage: python3 build.py <repo> <out>
import json,re,shutil,sys,pathlib
repo,out=map(pathlib.Path,sys.argv[1:]); here=pathlib.Path(__file__).parent
shutil.rmtree(out,ignore_errors=True); shutil.copytree(repo/'globe/page',out,ignore=shutil.ignore_patterns('score*'))
shutil.copytree(repo/'compendium/fonts',out/'fonts')
js=(out/'globe.js').read_text(); html=(out/'index.html').read_text()
def sub(s,a,b,n=1):
    assert s.count(a)==n,(a,s.count(a)); return s.replace(a,b)
js=sub(js,'\n{\n','\n{\n'+(here/'proto.js').read_text())
js=sub(js,"function vsign(g,k,x,y,r){","function vsign(g,k,x,y,r){if(LOOK!='now'&&![3,12,13,17].includes(k))return small(g,k,x,y);")
js=sub(js,"function psign(g,p,x,y,r=4.2){","function psign(g,p,x,y,r=4.2){if(LOOK!='now'&&p.n&&placeSign(g,p,x,y))return;")
js=sub(js,"cx.lineJoin=cx.lineCap='round';if(z>2.6){","cx.lineJoin=cx.lineCap='round';if(LOOK!='now')roads(z);else{if(z>2.6){")
js=sub(js,"cx.lineWidth=z>2?2.1:1.3;if(!r.o)cx.setLineDash([5,5]);cx.stroke();cx.setLineDash([])}}","cx.lineWidth=z>2?2.1:1.3;if(!r.o)cx.setLineDash([5,5]);cx.stroke();cx.setLineDash([])}}}")
js=sub(js,"if(!big&&(kn||p.t=='stilt'&&z<1.4))continue;","if(LOOK=='now'?!big&&(kn||p.t=='stilt'&&z<1.4):z<STEP[FROM[tierOf(p)]])continue;")
js=sub(js,"const[,from,px,bold,clear]=tier(p);","const[from,px,bold,clear]=LOOK=='now'?tier(p).slice(1):[STEP[FROM[tierOf(p)]],...SIZE[tierOf(p)]];")
js=sub(js,"(b[0].m||0)-(a[0].m||0))","(LOOK=='now'?(b[0].m||0)-(a[0].m||0):SIZE[tierOf(b[0])][0]-SIZE[tierOf(a[0])][0]))")
js=sub(js,"if(z>(small?3.4:2.6)){","if(z>(LOOK!='now'?STEP[2]:small?3.4:2.6)){")
js=sub(js,"for(const v of VILLAGES){const a=proj(","for(const v of VILLAGES){if(LOOK!='now'&&z<=STEP[3]&&v[2]!=11&&v[2]!=18)continue;const a=proj(")
js=js.replace('../wiki/pictures/','pictures/')+'\nproto();\n'
(out/'globe.js').write_text(js)
html=sub(html,'<link rel="icon" href="../icon.svg">\n','')
html=sub(html,'../compendium/fonts/fonts.css','fonts/fonts.css')
html=sub(html,'<title>Globe of Ordaren</title>','<title>Tiers and ranks on the globe</title>')
html=sub(html,'</style>','''#held,#score{display:none}
#proto{position:fixed;left:50%;transform:translateX(-50%);bottom:12px;z-index:3;display:flex;gap:4px;align-items:center;background:#ece5d3;color:#10161a;border-radius:8px;padding:6px 10px;max-width:calc(100% - 20px);overflow-x:auto;white-space:nowrap}
#proto button{min-height:34px;padding:0 10px;background:none;color:#10161a;border-color:#8a8575;font-size:15px}#proto button[aria-pressed=true]{background:#10161a;color:#ece5d3}#proto i{width:1px;height:24px;background:#8a8575;margin:0 6px}#proto span{font-weight:700;margin-right:6px}
#pkey{position:fixed;left:14px;top:74px;z-index:0;background:rgba(25,33,38,.92);border:1px solid #3b474c;border-radius:6px;padding:8px 12px;font-size:14px;max-height:calc(100% - 210px);overflow:auto}#pkey div{display:flex;gap:8px;align-items:center}
#card{left:auto;right:20px;top:76px}#foot{bottom:70px}#zoom{bottom:76px}
@media(max-width:700px){#pkey{display:none}#card{right:8px;left:8px;top:auto;bottom:66px}}
</style>''')
(out/'index.html').write_text(html)
# the arms above the places
W=repo/'wiki/pictures'
for u in set(re.findall(r'"i":"(0[89][^"]+)"',(out/'data.js').read_text()))|{'08-all-places/foscar.webp'}:
    f=W/u.replace('-symbol.svg','-arms.webp')
    if f.exists():
        d=out/'pictures'/f.relative_to(W); d.parent.mkdir(parents=True,exist_ok=True); shutil.copy(f,d)
# pack the files into few: fonts into the page, arms into the script, ground pictures into one file
import base64
uri=lambda f,t:'data:%s;base64,'%t+base64.b64encode(f.read_bytes()).decode()
css=(out/'fonts/fonts.css').read_text()
css=re.sub(r"url\(['\"]?([^)'\"]+\.woff2)['\"]?\)",lambda m:'url(%s)'%uri(out/'fonts'/m[1],'font/woff2'),css)
html=(out/'index.html').read_text()
html=sub(html,'<link rel="stylesheet" href="fonts/fonts.css">','<style>'+css+'</style>')
(out/'index.html').write_text(html)
pics={f.relative_to(out/'pictures').as_posix():uri(f,'image/webp') for f in (out/'pictures').rglob('*.webp')}
js=(out/'globe.js').read_text()
js=sub(js,"p.im.src='pictures/'+u","p.im.src=PIC[u]||''")
js=sub(js,'src="pictures/${u}"','src="${PIC[u]||\'\'}"')
js=sub(js,"const get=u=>fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.blob()})",
 "const packed=fetch('tiles.json').then(r=>r.json()),get=u=>u.startsWith('t/')?packed.then(a=>new Blob([Uint8Array.from(atob(a[u]),c=>c.charCodeAt(0))],{type:'image/webp'})):fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.blob()})")
(out/'globe.js').write_text('const PIC='+json.dumps(pics)+';\n'+js)
(out/'tiles.json').write_text(json.dumps({'t/'+f.name:base64.b64encode(f.read_bytes()).decode() for f in (out/'t').glob('*.webp')}))
for d in('t','fonts','pictures'): shutil.rmtree(out/d)
