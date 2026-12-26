import numpy as np,json,sys;from scipy import ndimage as nd;from PIL import Image,ImageDraw
b=np.load('base4096.npz');F=b['F'];q=lambda a:a.reshape(512,4,1024,4).mean((1,3));f=[q(x) for x in F];z=json.load(open('places.json'));A=b['A'].reshape(2048,4096);lab=b['lab'].reshape(2048,4096)
wt=q((b['mere']|b['mir']|b['fl']|b['rl']).astype('f4'));riv=((A>70000)&(lab>0)&(lab<6)).reshape(512,4,1024,4).max((1,3));d=np.pi/180;la=90-(np.arange(512)+.5)*180/512;lo=(np.arange(1024)+.5)*360/1024-180
LO,LA=np.meshgrid(lo,la);U=np.stack([np.cos(LA*d)*np.cos(LO*d),np.cos(LA*d)*np.sin(LO*d),np.sin(LA*d)],-1).astype('f4')
V=np.array([v[:2] for v in z['vil'] if v[2] not in(3,)]+[[p['x'],p['y']] for p in z['places']]);X=np.stack([np.cos(V[:,1]*d)*np.cos(V[:,0]*d),np.cos(V[:,1]*d)*np.sin(V[:,0]*d),np.sin(V[:,1]*d)],-1).astype('f4')
c=np.full((512,1024),-1,'f4')
for i in range(0,len(X),300): c=np.maximum(c,(U@X[i:i+300].T).max(-1))
D=np.degrees(np.arccos(np.clip(c,-1,1)))*55.56;land=(f[1]<.5)&(f[6]<.5)&(f[5]<.5)&(wt<.5)
cla=np.select([f[8]>.45,f[7]>.4,f[17]>.4,f[22]>.25,f[20]>.4,f[23]>.4,f[18]>.4,f[19]>.4,f[2]>.4,f[3]>.5,f[24]>.45,f[16]>.4,f[11]<.27],['rift','lava','sand','salt','badl','shield','table','highland','range','forest','fold','burnt','steppe'],'plain')
E_=land&(D>150);L,n=nd.label(E_)
im=Image.open('whole.png').convert('RGB').resize((1024,512));a=np.asarray(im).copy();a[E_]=a[E_]*.45+np.array([255,0,80])*.55
im=Image.fromarray(a.astype('u1')).resize((2048,1024));dr=ImageDraw.Draw(im);s=2048/360
for p in z['places']: x,y=(p['x']+180)*s,(90-p['y'])*s;dr.ellipse((x-2,y-2,x+2,y+2),fill='#000');dr.text((x+3,y-5),p['n'],fill='#000')
for v in z['vil']: x,y=(v[0]+180)*s,(90-v[1])*s;dr.point((x,y),'#fff')
for x in range(-180,180,20):
    for y in(-40,-20,0,20,40): dr.text(((x+180)*s,(90-y)*s),f'{x},{y}',fill='#00f')
im.crop((0,200,2048,830)).save('em.png')
ar=np.cos(LA*d)*(20000/1024)**2
for t in np.unique(cla): m=land&(cla==t);print(t,'land %.1f Mkm2, empty %.0f%%, >300km %.0f%%'%((ar*m).sum()/1e6,100*(ar*m*(D>150)).sum()/(ar*m).sum(),100*(ar*m*(D>300)).sum()/(ar*m).sum()))
np.savez('em.npz',D=D,land=land,cla=cla,riv=riv,wet=f[11])
