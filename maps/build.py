# How data.js and img/ were first made, from project files with the old names. Do not run it again: change data.js by hand.
import re,json,subprocess,os,glob
from PIL import Image
P='/mnt/project-files/'
md=open(P+'fauna/ordaren-animals-v7.md').read()
A=[]
for m in re.finditer(r'\*\*([A-Z]\d+)\. (.+?)\*\*\n(.+)\n\n([\s\S]*?)(?=\n\*\*[A-Z]\d+\. |\n\*\*Who eats|\n## )',md):
    c,n,meta,b=m.groups(); g=lambda k:(re.search(r'\*\*'+k+r':\*\* ?(.*?)(?= \*\*|\n|$)',b) or [0,''])[1].strip()
    text=re.sub(r'\n- [\s\S]*','',b).strip(); strip=lambda t:re.sub(r' \(([A-Z]\d+)\)','',t)
    A.append(dict(c=c,n=n,m=meta,t=strip(text),eats=strip(g('Eats')),by=strip(g('Eaten by')),sign=strip(g('Sign')),danger=strip(g('Danger')),esc=strip(g('Escape'))))
print(len(A),A[0])
s=open(P+'codex/index.html').read(); i=s.index('const O=['); j=s.index('];',s.index("n:'Dolmarast'",i))+2
O=json.loads(subprocess.check_output(['node','-e',s[i:j]+';console.log(JSON.stringify(O))']))
print(len(O),[o['n'] for o in O])
open('data.js','w').write('// Made by build.py. Do not edit.\nconst ANIMALS='+json.dumps(A,ensure_ascii=False).replace('}, {','},\n{')+';\nconst ORDERS='+json.dumps(O,ensure_ascii=False).replace('}, {','},\n{')+';\n')
src=P+'fauna/bestiary-page/img/'
for a in A:
    im=Image.open(src+a['c']+'.jpg').convert('RGB'); w,h=im.size
    im.crop((int(w*.045),int(h*.035),int(w*.955),int(h*.945))).resize((440,440),Image.LANCZOS).save(f"img/{a['c']}.jpg",quality=80)
def sm(p,o,w,q=80):
    im=Image.open(p); im=im.convert('RGBA' if o.endswith('webp') else 'RGB'); im.thumbnail((w,w*3)); im.save('img/'+o,quality=q)
for b in 'drifter mirage shatterer silence stilt-walker storm-carrier tremor'.split(): sm(P+f'atlas/img/beast-{b}.jpg',b+'.jpg',760)
for b in 'ash-waste dry-sea farmlands forest-sacred-tree mere-low-tide rift-crevices people-ondavan people-sorenai people-olmiri'.split(): sm(P+f'atlas/img/{b}.jpg',b+'.jpg',760)
for o in O: sm(P+f"codex/img/arms-{o['n'].lower()}.webp",f"arms-{o['n'].lower()}.webp",240)
print(len(os.listdir('img')),sum(os.path.getsize(f) for f in glob.glob('img/*'))//1024,'KB')
