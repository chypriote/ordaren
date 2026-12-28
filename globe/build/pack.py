# Makes the web files: ground pictures (4 levels), heights, places.
import os,patois,sys,json,numpy as np;from PIL import Image;from v8lib import fwd;from concurrent.futures import ThreadPoolExecutor as X
O='../g3/'
K='old'  # ground pictures of the version before; used where raw/ has no picture or says that nothing changed
def pics():
    from PIL import ImageDraw;from scipy import ndimage as nd
    b=np.load('base4096.npz');h=b['F'][0];wt=nd.gaussian_filter((b['mere']|b['mir']|b['rl']|b['fl']).astype('f4'),1);cl=np.maximum(np.cos(np.radians(90-(np.arange(2048)+.5)*180/2048)),.08)[:,None]
    M=0  # wide shading, so that hills and valleys also show from far away
    for sg,e in((2,.0095),(6,.022)):
        q=nd.gaussian_filter(h,sg,mode=('nearest','wrap'));gy,gx=np.gradient(q);gx=gx/cl/7.324;gy=gy/7.324;M=M+np.clip((gx+gy)*e*.6,-.32,.32)
    M=(1+M*(1-wt)).astype('f4');MI=Image.fromarray(np.concatenate([M[:,-64:],M,M[:,:64]],1))
    RV=json.load(open('rivers.json'))
    def lines(im,W,ox,oy,mn,k):
        S=2;m=Image.new('L',(im.width*S,im.height*S));d=ImageDraw.Draw(m);c=W/4096*S
        for p,wd,x1,x2,y1,y2 in RV:
            if wd[1]<mn: continue
            for o in(0,4096,-4096):
                if (x2+o)*c-ox*S<0 or (x1+o)*c-ox*S>m.width or y2*c-oy*S<0 or y1*c-oy*S>m.height: continue
                d.line([((x+o+.5)*c-ox*S,(y+.5)*c-oy*S) for x,y in p[::2]],fill=int(255*min(1,k+wd[1]*.18)),width=2 if wd[1]<3 else 3)
        im.paste((58,108,122),(0,0),m.resize(im.size,Image.BOX));return im
    def one(a):
        x,y=a
        if not os.path.exists(f'raw/{x}_{y}.png'): i=Image.open(f'{K}/3_{x}_{y}.webp').convert('RGB');return a,i.resize((1024,1024),Image.LANCZOS)
        i=Image.open(f'raw/{x}_{y}.png');al=i.getchannel(3) if i.mode=='RGBA' else None;i=i.convert('RGB');m=np.asarray(MI.resize((2048,2048),Image.BICUBIC,box=(64+x*512,y*512,576+x*512,512+y*512)))
        i=Image.fromarray(np.clip(np.asarray(i,'f4')*m[...,None],0,255).astype('u1'))
        if al: i=Image.composite(i,Image.open(f'{K}/3_{x}_{y}.webp').convert('RGB'),al)  # only the changed ground is new
        i.save(f'{O}t/3_{x}_{y}.webp',quality=74,method=4);return a,i.resize((1024,1024),Image.LANCZOS)
    with X(4) as e: R=dict(e.map(one,[(x,y) for y in range(4) for x in range(8)]))
    L=Image.new('RGB',(8192,4096))
    for (x,y),i in R.items(): L.paste(i,(x*1024,y*1024))
    for l,w,mn,k in((2,4,1.1,.2),(1,2,1.9,.1)):
        for y in range(w//2):
            for x in range(w): lines(L.crop((x*2048,y*2048,x*2048+2048,y*2048+2048)),L.width,x*2048,y*2048,mn,k).save(f'{O}t/{l}_{x}_{y}.webp',quality=80,method=5)
        L=L.resize((L.width//2,L.height//2),Image.LANCZOS)
    lines(L,2048,0,0,2.6,-.1).save(f'{O}t/0_0_0.webp',quality=84,method=5);L.save('whole.png')
def dl(P):  # footpaths as whole steps of 0.01 degree
    o=[]
    for p in P:
        q=[(round(a*100),round(b*100)) for a,b in p];o.append([*q[0]]+[v for a,b in zip(q,q[1:]) for v in((b[0]-a[0]+18000)%36000-18000,b[1]-a[1])])
    return o
def data():
    b=np.load('base4096.npz');F=b['F'];f=lambda a:a.reshape(1024,2,2048,2).mean((1,3));k=lambda i:f(F[i]);h=f(F[0]);c=np.where(k(11)<.27,14,0)
    c[k(16)>.4]=15;c[k(18)>.45]=17;c[k(19)>.45]=18;c[k(20)>.45]=19;c[k(17)>.45]=16;c[k(23)>.45]=20;c[k(24)>.5]=22;c[k(22)>.25]=21;
    c[k(3)>.45]=3;c[k(9)>.45]=11;c[k(8)>.45]=10;c[k(10)>.35]=12;c[k(7)>.45]=9;c[(k(2)>.4)&(h>1500)]=2;c[k(1)>.5]=1;c[k(5)>.5]=7;c[k(6)>.5]=8
    c[f(b['rl'].astype('f4'))+f(b['fl'].astype('f4'))>.5]=6;c[f(b['mir'].astype('f4'))>.5]=5
    from scipy import ndimage as nd
    m=b['mere'];d=f(np.load('mud.npy'));mm=f(m.astype('f4'))>.5;c[mm]=np.where(d[mm]<140,13,4)
    v=np.clip(np.round(h+4000),0,65535).astype(int);Image.fromarray(np.stack([v>>8,v&255,c.astype(int)*8+np.load('cause.npy')],-1).astype('u1')).save(O+'height.png',optimize=True)
    area=np.cos(np.radians(90-(np.arange(2048)+.5)*180/2048))[:,None]*4.883**2;ar=lambda m:float((m*area).sum())
    s=dict(mere=ar(m),mir=ar(b['mir']),rl=ar(b['rl']),forest=ar((F[3]>.5)&(np.abs(np.arange(4096)*360/4096-180)<75)),farm=ar(F[9]>.5),rift=ar(F[8]>.5),dry=ar((F[5]>.5)&(F[6]<.5)),ice=ar(F[6]>.5),ash=ar(F[1]>.5),lava=ar(F[7]>.5),lakes=int(nd.label(b['rl'])[1]),total=ar(np.ones((2048,4096))),hmax=float(F[0].max()),hmin=float(F[0][F[5]>.5].min()))
    ys,xs=np.where(m);s['mw']=float((xs.max()-xs.min())*4.883);s['mh']=float((ys.max()-ys.min())*4.883);print(json.dumps(s))
    j=json.load(open('places.json'));n=lambda x:f'{int(round(x,-5)):,} km²' if x>1e6 else f'{int(round(x,-3)):,} km²'
    cnt={}
    for r in j['roads']: i=cnt.get(r['n'],0);cnt[r['n']]=i+1
    a=lambda k:[['Area',n(s[k])]];vy,vx=b['vy'],b['vx']
    Z=[('Anelora',[[3,-25.5]],30,0,'The land inside the old crater rings: the Mere, its rims and its river cities. It is the oldest land of the Ondavan. People speak slowly here, and a long word loses its start or its middle. They pay with Astrel, and with Nodra for small things. The land around the lake belongs to dukes and counts. Each one has a court of knights, who swear to the lord and not to an order. They fight for land, make alliances and break them. The orders take no part.',[['People','about 570,000, with Mirova']]),
    ('Oltravu',[[-114,-27]],30,0,'The land of those who crossed the crevices. It was one kingdom, Estevarre, until 1,600 years ago. People here swallow the weak vowels. They pay with Venross, a metal that is red, green or yellow.',[['People','about 700,000']]),
    ('Zollan',[[118,-27]],30,0,'The land of black soil, from the volcanoes to the far range. The hard sounds of a word become soft here. Villages live close to the young lava. The cities stand on stable ground, farther from the volcanoes, and have many furnaces. No king ever ruled this land. They pay with Moltren, blue discs that snap into pieces and fuse again.',[['People','about 800,000']]),
    ('Medrenne',[[-158,31.5]],26,0,'The cold land between the great lake, the end of the crevices and the far range. Hunters and wood cutters lived here first. When the old kingdom, Estevarre, broke, the soldiers of the wall at Portalorn and the diggers of Scavorn had no food for the way home. They stayed, and carriers from Zollan married into their families. So their speech is a mix of both sides. Small clans fight here for small fields, and some quarrels are centuries old. A clan divides its food equally and leaves nobody behind. They pay mostly with Polsier, a soft grey wire that they wear around the wrist and cut to pay. Money from outside is worth more near the land where it comes from.',[['People','about 40,000']])]
    L=[('Ash waste',[[0,74],[180,76],[90,72],[-90,72]],34,0,'A harsh desert behind the high range, all around the north pole. Thick ash buries the old ice.',a('ash')),
    ('High range',[[24,43],[-120,61],[170,63],[-50,47]],20,0,'Young, sharp mountains along the whole edge of the ash waste, on both faces. Rain and snow here feed the rivers of the world.',[['Highest point',f"{int(round(s['hmax'],-1)):,} m"]]),
    ('Great forest',[[3,29],[45,43]],28,0,'The high range stops the wet wind from the Mere, so rain falls almost all the time. Giant trees stand above a thick jungle.',a('forest')),
    ('The Mere',[[1,3]],30,0,'One huge, shallow lake in an old impact crater. The brown belt near the shore is mud flats: ground at low tide, water at high tide. The water towns can close the lake, and the coast lords can stop the grain and the wood. So nobody wants a full war, and quarrels end in small fights.',[['Across',f"{int(round(s['mw'],-2)):,} km"]]+a('mere'),1),
    ('Mirova',[[35,-24]],15,1.6,'A small, salty sea in a second impact crater. No river leaves it, so the sun leaves the salt. The Sorenai believe that it is the last water of their sea. People fight here more often than elsewhere, because the knights guard the trade roads and not this sea. Companies of fighters rule the shore: the Senzasa, the Scannari, the Dolaqua and the Malisti. When a leader dies in a fight, another fighter takes the place. Outlaws and mercenaries come here. Two rivers bring sweet water, and the sun takes the same amount, so the sea stays level and salty. The sweet water at Brinella is open to everybody.',a('mir'),1),
    ('Ring hills',[[-13,-24],[27,14]],11,1.7,'The great impact pushed up two rings of hills outside the rim. They are old and broken now. Small lakes and old watch towers stand between them.',[]),
    ('Burnt woodland',[[-29,3],[30,1]],10,1.7,'A forest stood here. In the long war, the people from the old coast burned it. Now groups of trees stand between open fields and dead roots.',[]),
    ('Lake country',[[46,38]],11,1.9,'Old ice dug the ground below the high range. Meltwater fills about 120 lakes now: two are huge, a few are big, and many are small. Short rivers join them. The river Lorn starts here.',[]),
    ('Lava tableland',[[51,9]],9,1.7,'Very old floods of lava, one above the other. The rivers cut them into giant steps.',[]),
    ('Badlands',[[48,-34]],12,1.5,'The soft floor of an older, higher sea. Rain cuts it into red ridges. Hunters of slaves use its hidden valleys.',[]),
    ('Rift highland',[[-43,11],[-43,-5]],8,2.2,'The ground rises where the plates pull apart. It is cold, windy and poor. Only the valley of the river Sarn makes an easy way through it, and Ondrant guards that valley.',[]),
    ('Sand desert',[[-34,-34],[138,-36]],12,1.4,'The wind from the Dry Sea carries the old seabed over the low coast. Nobody stays here.',[]),
    ('Steppe',[[5,-35],[-100,-36],[118,36]],14,1.4,'Dry grass with deep roots. Each step to the south has less rain. Near the coast, the wind from the Dry Sea brings salt, and no field can live there.',[]),
    ('Old low range',[[0,-28.5]],14,1.6,'Two plates collided here long ago. The mountains are old, low and round now.',[]),
    ('Rift lakes and crevices',[[-58,-6],[-107,36]],15,0,'The plates pull apart here. The ground broke in three directions: to the north, to the south, and to the west into the old shield. Separate lakes lie all over the land, between long ravines. Eight orders each hold one way through it, with small outposts on the rocks. Other paths have no guard. The orders keep each stone with a white core.',[['Lakes','about 430']]+a('rift')),
    ('Volcanoes',[[round(float(fwd(62,14)),1),14]],14,1.2,'The belt bends from the high range far into the Dry Sea. In the south, the volcanoes are extinct and lower.',[]),
    ('Lava fields',[[round(float(fwd(72,2)),1),2]],13,1,'Black, young lava next to the volcanoes. Rain sinks into its cracks, so no river crosses it. The water comes out again in strong springs at the edge, and the farm rivers start there. Very old lava breaks down into rich, dark soil.',a('lava')),
    ('East farm valleys',[[97,2]],14,0,'Old lava made the soil, and the rivers of the high range bring the water. The fields are only narrow strips next to the villages: people work the soil by hand, and one person can work about one hectare. The rest stays wild. Small trees grow in the wet valleys and reeds along the slow rivers. Grass stands between the rivers, and steppe where little rain falls.',[['Good soil, east and west',n(s['farm'])],['Part of the world',f"{s['farm']/s['total']*100:.0f}%"],['Fields','about 7,200 km²']]),
    ('West farm valleys',[[-90,13]],12,1,'Dust and springs of the crevices made a deep soil. The first settlers who crossed the crevices came here, and Vallaro, Bonavo and Ventaro grew from their villages. Today, too, people work only the soil next to a village.',[['Good soil, east and west',n(s['farm'])],['Fields','about 7,200 km²']]),
    ('Sunk rows', [[round(float(fwd(a,b)),1),b] for a,b in((87.5,11),(84.5,-7))], 10, 2.2, 'The good soil lies on very old lava, and long, empty tubes run through that lava. Where a roof fell in, water filled the hole. So a black, narrow swamp crosses the dry grass, a few steps wide and many kilometers long. Trees grow only down there, and their tops stand at the height of your feet. The ground next to it sounds hollow. No cart can cross it, so the paths go around.', []),
    ('Walking meadow', [[-164.6, 11.2], [-155.6, -4.2]], 10, 2.2, 'No river leaves the great lake, and its water sinks only slowly into an old rift, so it rises in each melt season. The grass at the river mouths does not drown. It lets go of the ground and floats, thick enough to carry a person and small trees. The wind moves it, so the path of last week can end in open water.', []),
    ("King's ditches", [[-168.6, -3.1], [-163.4, -9.6], [-92, 8.6]], 10, 2.2, 'Estevarre dug ditches for many more fields than people work today. When the kingdom broke, nobody cleaned them, and the water came back. Now a swamp forest stands there. Its trees still follow the ditches in broken lines, with wild grain between them. Mill stones and door steps lie under the water.', []),
    ('Dead cones',[[106,25]],11,1.7,'An old line of volcanoes, cold for a very long time. Terraces go up their sides.',[]),
    ('Far range',[[168,-8],[156,33]],13,0,'Two plates met here and stopped. The mountains take the rain that comes from the great lake: wet woods on the east side, a dry salt basin on the west side. Two passes cross them: a high one with snow at Varcona, and a low, dry one at Portalorn.',[]),
    ('Salt basin',[[143,-2]],12,1.2,'No river leaves this basin, so the water dries and the salt stays. It lies west of the far range, where little rain comes.',[]),
    ('Great lake',[[-161,2]],10,1.8,'The lowest ground of the far face. The rivers of the far range and of the old shield end here.',[],1),
    ('Old shield',[[-131,24]],15,0,'The oldest rock of the world, worn flat. The west arm of the crevices broke its north side. Thin soil, bushes and a thousand small lakes. The rock lets no roots in, so only the stone cutters of Petrara and a few camps live here.',[]),
    ('Fold hills',[[-109,-12]],14,1.1,'The crevices push the ground to the west and fold it into long ridges. Woods stand on the ridges, and villages in the valleys between them.',[]),
    ('Empty strip',[[-25,42],[-150,51],[100,47]],10,2,'Cold land below the high range, with floods in each melt season and no old town. People also say that the ground there brings bad luck. Nobody remembers that the huge beasts came down here.',[]),
    ('Dry Sea',[[-70,-60],[11,-59],[150,-57]],32,0,'The floor of a sea that died: bare stone, salt and old ruins. The pale areas are salt flats in the lowest places.',[['Lowest point',f"{int(round(s['hmin'],-1)):,} m"]]+a('dry')),
    ('Stone forest',[[j['sf'][0],round(j['sf'][1]-1.2,2)]],14,2.2,'River mud buried the forest of the old coast. Its trunks turned to stone, and the wind uncovered them.',[]),
    ('South ice',[[0,-83],[180,-83],[90,-81],[-90,-81]],28,0,'The world became colder, and the ice at both poles took the water of the southern sea.',a('ice'))]
    L=[z+(2,) for z in Z]+L;L=[dict(n=x[0],at=x[1],s=x[2],z=x[3],d=x[4],f=x[5],w=x[6] if len(x)>6 else 0) for x in L]
    V=[{'n':nm,'q':[[float((x+.5)*2*np.pi/4096-np.pi),float(np.pi/2-(y+.5)*np.pi/2048)] for y,x in list(zip(vy,vx))[::4]]} for nm,vy,vx in(('Vell',vy,vx),('Lorn',b['ly'],b['lx']),('Sarn',b['sy'],b['sx']))]
    T={k:sum(r['km'] for r in j['roads'] if r['n']==k) for k in cnt};0
    AB=f"""<button class="x" aria-label="Close" onclick="document.getElementById('about').click()">×</button><h2>About this map</h2><p class="kind">The whole globe at true scale</p>
<p>Ordaren is about 6,400 km across and 20,000 km around. The globe shows shapes and sizes as they are. The flat map is an Equal Earth map: areas are true, and shapes near the poles are not.</p><p>Longitude 0° looks at the giant. The dashed line is the border between the near face and the far face.</p>
<h3>Decided</h3><ul><li>The size: 20,000 km around, 6,400 km across</li><li>The large lands and why they are there</li><li>The west was one kingdom, Estevarre, until the orders broke it 1,600 years ago</li><li>The orders guard only the dangerous stages of the roads</li><li>Each order has a stronghold in the highland east of the crevices</li><li>Small paths, Vorshon, join all strongholds. Nobody guards them</li><li>The Ondavan live in four zones, and each one has its own accent and money</li><li>The names and positions of all places, and the life of each town</li><li>The history behind the map, and its dates</li><li>Inns stand on the roads. Villages stand away from them, only where people can live</li><li>All shapes, heights, rivers, roads, paths and villages</li><li>About 2.25 million people live on Ordaren. A normal village has about 500</li></ul>
<h3>How the ground was made</h3><p>A model builds the land from its causes: impacts, colliding plates, a rift, a volcano belt and a dead sea. Then rain and rivers cut the valleys. Roads take the easiest ground between their places. Each piece of land gets a value for water, food, work, danger and the way to the next market. People live only where this value is high. Tap empty land to read why nobody lives there. Inns stand at water, a pass or a busy part of a road. Fields lie next to the villages, and the map draws them larger than they are.</p>"""
    J=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
    open(O+'data.js','w').write(patois.say('// Made by pack.py. Do not edit.\nconst PLACES='+J(j['places'])+';\nconst ROADS='+J(j['roads'])+';\nconst VILLAGES='+J([[round(a*20),round(b*20),t] for a,b,t in j['vil']])+';\nconst PATHS='+J(dl(j['fp']))+';\nconst LANDS='+J(L)+';\nconst RIVERS='+J(V)+';\nconst ABOUT='+J(AB)+';\n'));print(T)
if 'data' in sys.argv: data()
if 'pics' in sys.argv: pics()
