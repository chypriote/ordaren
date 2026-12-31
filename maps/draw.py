"""Draws the parchment map, map.jpg: the land of today as a cartographer of the world would draw it.

    python maps/draw.py

It needs numpy and Pillow. It reads the land in base/land/, the ground in globe/page/height.png, the rivers in
globe/build/rivers.json, the fonts of the compendium and the pictures of the beasts in the wiki.
The same land always gives the same map.
"""
import csv, json, math, random
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
read = lambda name: json.loads((ROOT / name).read_text(encoding="utf-8"))

# The map is laid out on a sheet of 3900 x 2758 units, and painted on A3 at 300 dots in an inch.
TW = 3900
TH = round(TW / math.sqrt(2))
S = 4961 / TW
OW, OH = 4961, 3508
W, M, MY = 3600, 150, 190                    # width of the land, and its margin left and top
NORTH, SOUTH = 67, -52                       # the far ash waste and the far south are left out
k = W / 360
ky = k * 2.06                                # north to south is stretched, to fill the sheet
H = int((NORTH - SOUTH) * ky)
X = lambda lon: M + ((lon + 180) % 360) * k
Y = lambda lat: MY + (NORTH - lat) * ky
px = lambda v: int(round(v * S))

rng = random.Random(7)
g = np.random.RandomState(7)


def noise(w, h, cell):
    """Soft chance between -0.5 and 0.5, in patches of this size."""
    small = (g.rand(max(2, h // cell), max(2, w // cell)) * 255).astype(np.uint8)
    return np.array(Image.fromarray(small).resize((w, h), Image.BICUBIC), float) / 255 - .5


class Pen:
    """ImageDraw in the units of the sheet."""
    def __init__(self, image):
        self.d = ImageDraw.Draw(image)

    def points(self, xy):
        if isinstance(xy[0], (tuple, list)):
            return [(x * S, y * S) for x, y in xy]
        return [v * S for v in xy]

    def line(self, xy, fill, width=1):
        self.d.line(self.points(xy), fill=fill, width=max(1, px(width)), joint="curve")

    def polygon(self, xy, fill=None, outline=None):
        self.d.polygon(self.points(xy), fill=fill, outline=outline)

    def ellipse(self, xy, fill=None, outline=None, width=1):
        self.d.ellipse(self.points(xy), fill=fill, outline=outline, width=px(width))

    def rectangle(self, xy, fill=None, outline=None, width=1):
        self.d.rectangle(self.points(xy), fill=fill, outline=outline, width=px(width))

    def arc(self, xy, start, end, fill, width=1):
        self.d.arc(self.points(xy), start, end, fill=fill, width=px(width))

    def rounded_rectangle(self, xy, radius, fill):
        self.d.rounded_rectangle(self.points(xy), radius * S, fill=fill)


ground = np.array(Image.open(ROOT / "globe/page/height.png")).astype(int)
hgt = ground[..., 0] * 256 + ground[..., 1] - 4000
land = ground[..., 2] >> 3                   # the kind of ground, see LAND in globe/ways.py
places, roads = read("base/land/places.json"), read("base/land/roads.json")

# the paper
base = np.array([214, 193, 148], float) + noise(OW, OH, px(300))[..., None] * np.array([40, 40, 36]) + noise(OW, OH, px(40))[..., None] * 18 + noise(OW, OH, 3)[..., None] * 14
yy, xx = np.mgrid[0:OH, 0:OW]
edge = np.clip(1 - np.minimum(np.minimum(xx, OW - xx), np.minimum(yy, OH - yy)) / (260 * S), 0, 1)
paper = np.clip(base - (edge ** 2)[..., None] * np.array([60, 66, 62]), 0, 255)
del base, edge, yy, xx

ink = Image.new("L", (OW, OH), 0)            # all that is drawn in brown ink
d = Pen(ink)

# land classes on the map, with a hand wobble
cols=((np.arange(W)/k)*2048/360).astype(int)%2048; rows=np.clip(((90-(NORTH-np.arange(H)/ky))*1024/180).astype(int),0,1023)
dx=(noise(W,H,28)*14).astype(int); dy=(noise(W,H,28)*14).astype(int)
ry=np.clip(np.arange(H)[:,None]+dy,0,H-1); cx=(np.arange(W)[None,:]+dx)%W
lm=land[rows[ry],cols[cx]]; hm=hgt[rows[ry],cols[cx]]
def stroke(pts,w=2,v=210,j=1.2):
    out=[]
    for (x0,y0),(x1,y1) in zip(pts,pts[1:]):
        m=max(1,int(math.hypot(x1-x0,y1-y0)/7))
        for i in range(m): out.append((x0+(x1-x0)*i/m+rng.uniform(-j,j),y0+(y1-y0)*i/m+rng.uniform(-j,j)))
    out.append(pts[-1]); d.line(out,fill=v,width=w)
# water: shore line and ripple lines
water=np.isin(lm,[4,5,6])
wi=Image.fromarray(water.astype(np.uint8)*255).filter(ImageFilter.MedianFilter(5))
def ring(off,wd):
    e=wi
    for _ in range(off): e=e.filter(ImageFilter.MinFilter(3))
    f=e
    for _ in range(wd): f=f.filter(ImageFilter.MinFilter(3))
    return ImageChops.subtract(e,f)
def onto(layer):
    """Puts a picture of the land, one pixel for each unit, over the ink."""
    box = (px(M), px(MY), px(M) + px(W), px(MY) + px(H))
    ink.paste(ImageChops.lighter(ink.crop(box), layer.resize((px(W), px(H)), Image.BICUBIC)), box[:2])


for off, wd, v in ((0, 1, 235), (6, 1, 120), (13, 1, 70)):
    onto(ring(off, wd).point(lambda p: v if p > 127 else 0))
onto(Image.fromarray(water.astype(np.uint8) * 42))
for y in range(6,H,11):
    for x in range(0,W-30,34):
        u=x+rng.randint(0,16); v=y+rng.randint(-2,2)
        if rng.random()<.45 and water[v if v<H else H-1,u] and water[v if v<H else H-1,min(W-1,u+18)]: d.line([(M+u,M+v),(M+u+18,M+v)],fill=110,width=1)
def signs(mask,step,fn,p=1.0):
    for y in range(step//2,H-step//2,step):
        for x in range(step//2,W-step//2,step):
            px=x+rng.randint(-step//3,step//3)+(step//2 if (y//step)%2 else 0); py=y+rng.randint(-step//4,step//4)
            if 0<=px<W and 0<=py<H and mask[py,px] and rng.random()<p: fn(M+px,MY+py,px,py)
def mountain(x,y,px,py,s=None):
    s=s or 11+min(14,max(0,hm[py,px]-1500)/220)+rng.uniform(-2,3)
    top=(x+rng.uniform(-3,3),y-s)
    d.polygon([(x-s,y+5),top,(x+s,y+5)],fill=0)   # hides the mountain behind
    stroke([(x-s*1.15,y+5),(x-s*.5,y-s*.35),top,(x+s*.45,y-s*.45),(x+s*1.15,y+5)],2,215)
    for i in range(1,5): t=i/5; stroke([(top[0]+s*.9*t,y-s+(s+5)*t),(top[0]+s*.35*t,y-s+(s+5)*min(1,t+.3))],1,150,.5)
def tree(x,y,px,py):
    r=rng.uniform(4,6.5)
    d.ellipse([x-r,y-r*1.6,x+r,y+r*.4],fill=0,outline=190,width=1); stroke([(x,y+r*.4),(x,y+r*1.3)],1,190,.3)
    d.arc([x-r*.6,y-r*1.2,x+r*.8,y],0,100,fill=130)
def tuft(x,y,px,py): stroke([(x-4,y),(x-1,y-4),(x,y),(x+2,y-5),(x+4,y)],1,110,.4)
def dune(x,y,px,py): d.arc([x-9,y-2,x+9,y+9],200,340,fill=110,width=1)
def dot(x,y,px,py): d.ellipse([x-1,y-1,x+1,y+1],fill=rng.randint(90,160))
def crack(x,y,px,py):
    q=[(x,y)]
    for i in range(3): q.append((q[-1][0]+rng.uniform(-8,8),q[-1][1]+rng.uniform(3,8)))
    stroke(q,2,200,1); stroke([(u+3,v) for u,v in q],1,90,1)
def hatch(x,y,px,py):
    for i in range(3): stroke([(x-6+i*4,y+5),(x+i*4,y-4)],1,130,.6)
def scrib(x,y,px,py): stroke([(x+rng.uniform(-8,8),y+rng.uniform(-6,6)) for _ in range(6)],1,185,.5)
signs(np.isin(lm,[3]),15,tree,.9)
signs(np.isin(lm,[15]),24,tree,.35)
signs(np.isin(lm,[0,14]),52,tuft,.35)
signs(np.isin(lm,[7,16,21]),24,dune,.55)
signs(lm==8,30,dune,.4)
signs(lm==1,11,dot,.75); signs(lm==1,46,hatch,.5)
signs(np.isin(lm,[13,19,20,22]),30,hatch,.4)
signs(lm==10,19,crack,.85)
signs(np.isin(lm,[9,17]),13,scrib,.9)
signs(((lm==2)|(lm==18)|((hm>2300)&~water))&(lm!=12),24,mountain,.8)
def volcano(x,y,px,py):
    s=rng.uniform(17,25)
    d.polygon([(x-s,y+7),(x-4,y-s),(x+4,y-s),(x+s,y+7)],fill=0)
    stroke([(x-s,y+7),(x-4,y-s),(x+4,y-s),(x+s,y+7)],2,230)
    for i in range(4): stroke([(x+1+i*3,y-s+7+i*5),(x-1+i*2,y+6)],1,140,.5)
    stroke([(x,y-s-3),(x+6,y-s-10),(x+2,y-s-17),(x+11,y-s-24)],1,150,1)
signs(lm==12,38,volcano,.75)
# rivers: only the long ones
for q in [r[0] for r in read('globe/build/rivers.json')]:
    if len(q)<130: continue
    pts=[(X((x+.5)*360/4096-180),Y(90-(v+.5)*180/2048)) for x,v in q[::3]+[q[-1]]]
    seg=[pts[0]]
    for p in pts[1:]:
        if abs(p[0]-seg[-1][0])>W/2: seg=[p]; continue
        if len(seg)>0: stroke([seg[-1],p],2 if len(q)>260 else 1,130,1.3)
        seg.append(p)
# great roads: a heavy line with a pale edge
for width,val in((11,0),(5,250)):
    for r in roads:
        if r['k']!='r' or not r.get('n'): continue
        pts=[(X(x),Y(y)) for x,y in r['p']]
        for p0,p1 in zip(pts,pts[1:]):
            if abs(p0[0]-p1[0])<W/2: d.line([p0,p1],fill=val,width=width); d.ellipse([p1[0]-width/2+.5,p1[1]-width/2+.5,p1[0]+width/2-.5,p1[1]+width/2-.5],fill=val)
# province borders: dotted
prov={r['place']:r['folder'].split('/') for r in csv.DictReader((ROOT/'base/land/provinces.csv').open(encoding='utf-8'))}
pts=[(p['x'],p['y'],prov[p['n']]) for p in places if p['n'] in prov and prov[p['n']][0] in('tranelle','varagne','neresol','medrenne')]
names=['tranelle','varagne','neresol','medrenne']
GW,GH=W//8,H//8
glo=np.arange(GW)*8/k-180; gla=NORTH-np.arange(GH)*8/ky
best=np.full((GH,GW),9e9); own=np.full((GH,GW),-1)
for x,y,f in pts:
    ddx=((glo-x+180)%360-180)*math.cos(math.radians(y)); dist=np.hypot(ddx[None,:],(gla-y)[:,None])
    m=dist<best; best[m]=dist[m]; own[m]=names.index(f[0])
own[best>9]=-1
for j in range(GH-1):
    for i in range(GW-1):
        if (own[j,i]!=own[j,i+1] or own[j,i]!=own[j+1,i]) and (i+j)%2==0:
            x,y=M+i*8+4+rng.uniform(-2,2),MY+j*8+4+rng.uniform(-2,2); d.ellipse([x-2.5,y-2.5,x+2.5,y+2.5],fill=200)
# lettering
F = lambda name, size: ImageFont.truetype(str(ROOT / f"compendium/fonts/{name}.woff2"), px(size))
boxes = []


def label(x, y, text, font, v=240, sp=0, force=False):
    """Writes a name with a clear patch around it. Without force, not where another name stands."""
    w = sum(font.getlength(c) / S + sp for c in text) - sp
    h = font.size / S
    box = (x - w / 2 - 6, y - h / 2 - 4, x + w / 2 + 6, y + h / 2 + 4)
    if not force and any(box[0] < c[2] and box[2] > c[0] and box[1] < c[3] and box[3] > c[1] for c in boxes):
        return False
    boxes.append(box)
    hole = Image.new("L", (OW, OH), 0)
    Pen(hole).rounded_rectangle(box, int(h) // 2, fill=230)
    ink.paste(0, (0, 0), hole.filter(ImageFilter.GaussianBlur(5 * S)))
    left = x - w / 2
    for c in text:
        d.d.text((left * S, y * S), c, font=font, anchor="lm", fill=v)
        left += font.getlength(c) / S + sp
    return True


def mean(lst):
    a_=[math.radians(x) for x,y in lst]; return math.degrees(math.atan2(sum(map(math.sin,a_)),sum(map(math.cos,a_)))), sum(y for x,y in lst)/len(lst)
later=[]
for n in names:
    lo,la=mean([(x,y) for x,y,f in pts if f[0]==n])
    la+={'tranelle':-24,'medrenne':3,'varagne':-20,'neresol':-25}[n]
    later.append((max(X(lo),M+400),Y(la),n.upper()))
for t,lo,la,s in(('The Mere',1.5,3,54),('Great Forest',-8,22,44),('The Ash Waste',-40,54,62),('The Dry Sea',14,-35.5,60),('The Crevices',-90,22,40),('Mirova',33,-17,28),('The High Range',-130,45,34)):
    label(X(lo),Y(la),t,F('im-fell-english-400-italic',s),235,3,True)
# places: a small drawing each
def castle(x,y,s):
    d.rectangle([x-s,y-s,x+s,y+s*.6],fill=0,outline=245,width=2)
    for o in(-s,0,s): d.rectangle([x+o-3,y-s-7,x+o+3,y-s],fill=0,outline=245,width=2)
    d.rectangle([x-2,y,x+2,y+s*.6],fill=245)
def town(x,y,s):
    for o,h in((-s,s*.6),(0,s),(s,s*.5)):
        d.rectangle([x+o-s*.45,y-h*.6,x+o+s*.45,y+s*.4],fill=0,outline=245,width=2); d.polygon([(x+o-s*.6,y-h*.6),(x+o,y-h*1.3),(x+o+s*.6,y-h*.6)],fill=0,outline=245)
for p in sorted(places,key=lambda p:(p.get('z') is None,p.get('z') or 0)):
    z=p.get('z'); fort=p['t'] in('fort',)
    if z is None and not fort: continue
    x,y=X(p['x']),Y(p['y'])
    (castle if fort else town)(x,y,12 if z==0 else 9)
    big=z==0; f=F('im-fell-english-400',34 if big else 23)
    for dy_,dx_ in((26,0),(-28,0),(2,1),(2,-1),(26,1),(26,-1),(-28,1),(-28,-1),(50,0),(-52,0)):
        if label(x+dx_*(f.getlength(p['n'])/S/2+22),y+dy_,p['n'],f,245): break
def pen(cx, cy, text, size, bend, tilt, space):
    """A large name by hand: each letter a little different, along a line that bends."""
    f = F("im-fell-english-400-italic", size)
    widths = [f.getlength(c) / S + space for c in text]
    total = sum(widths) - space
    u = -total / 2
    for i, c in enumerate(text):
        f = F("im-fell-english-400-italic", int(size * (1.18 if i == 0 else rng.uniform(.93, 1.05))))
        m = u + f.getlength(c) / S / 2
        u += widths[i]
        q = m / (total / 2)
        dy = bend * (q * q - .35) + 9 * math.sin(q * 3.1 + len(text)) + tilt * q + rng.uniform(-4, 4)
        slope = (2 * bend * q + 28 * math.cos(q * 3.1 + len(text)) + tilt) / (total / 2)
        side = px(size * 3)
        glyph = Image.new("L", (side, side), 0)
        gd = ImageDraw.Draw(glyph)
        gd.text((side / 2, side / 2), c, font=f, anchor="mm", fill=235)
        gd.text((side / 2 + 2 * S, side / 2 + S), c, font=f, anchor="mm", fill=235)
        glyph = glyph.rotate(-math.degrees(math.atan(slope)) + rng.uniform(-4, 4), resample=Image.BICUBIC)
        # a shaky hand
        ax, ay = [(noise(side, side, px(14)) * 8 * S).astype(int) for _ in "xy"]
        gy, gx = np.mgrid[0:side, 0:side]
        glyph = Image.fromarray(np.array(glyph)[np.clip(gy + ay, 0, side - 1), np.clip(gx + ax, 0, side - 1)])
        at = (px(cx + m) - side // 2, px(cy + dy) - side // 2)
        ink.paste(0, at, glyph.filter(ImageFilter.MaxFilter(11)).filter(ImageFilter.GaussianBlur(4 * S)))
        ink.paste(235, at, glyph)
    # a flourish below the name
    stroke([(cx + total * .55 * q, cy + size * .68 + bend * (q * q - .35) + tilt * q + 7 * math.sin(q * 5)) for q in [i / 20 for i in range(-18, 19)]], 2, 170, .8)


# The beasts: the pictures of the wiki, cut out along these lines and engraved.
BEASTS=ROOT/'wiki/pictures/12-the-seven-huge-beasts'
CUT={'orgomur':[[(270,310),(285,270),(320,215),(350,180),(420,167),(520,163),(620,175),(690,195),(712,230),(730,290),(760,350),(750,365),(700,365),(690,390),(600,385),(570,400),(520,395),(500,370),(440,378),(395,375),(380,355),(300,345),(270,325)]],
'undamur':[[(95,300),(190,0),(830,0),(880,300),(730,270),(650,385),(520,385),(470,310),(380,330),(230,330)]],
'zurragan':[[(470,40),(560,0),(880,0),(950,70),(880,110),(850,150),(800,135),(830,200),(760,270),(600,270),(640,170),(600,130),(540,140),(470,100)]],
'issurit':[[(60,125),(300,55),(420,25),(580,40),(760,130),(935,275),(860,280),(700,245),(620,260),(560,335),(450,305),(330,275),(220,235),(90,185)]],
'ur':[[(370,180),(360,90),(470,15),(640,8),(800,70),(940,210),(990,265),(900,305),(700,305),(500,295),(395,260),(440,185)]],
'amuruma':[[(600,0),(778,0),(735,45),(715,95),(690,108),(665,85),(640,60),(630,25)],[(622,152),(628,118),(650,103),(690,103),(720,118),(748,140),(722,148),(700,140),(690,155),(655,152),(640,160)]],
'eolur':[[(220,0),(805,0),(815,90),(720,135),(775,180),(805,240),(690,175),(625,225),(610,305),(490,305),(465,220),(330,195),(180,265),(130,250),(240,155),(330,145),(225,70)]],
'domurdom':[[(55,310),(90,165),(230,55),(350,32),(470,80),(545,180),(645,300),(640,335),(560,345),(500,375),(420,350),(300,375),(110,365),(55,345)]]}
def engrave(name,width,height):
    im=Image.open(BEASTS/(name+'.webp')).convert('L').resize((1000,440),Image.LANCZOS)
    m=Image.new('L',(1000,440),0)
    for q in CUT[name]: ImageDraw.Draw(m).polygon(q,fill=255)
    box=m.getbbox(); im=im.crop(box); m=m.crop(box)
    f=min(width*S/im.width,height*S/im.height); w,h=int(im.width*f),int(im.height*f)
    im=im.resize((w,h),Image.LANCZOS); m=m.resize((w,h)).filter(ImageFilter.GaussianBlur(w/60))
    if name in('zurragan','amuruma'):                        # pale shapes: stretch them
        a0=np.array(im,float); bg=np.array(im.filter(ImageFilter.GaussianBlur(14*S)),float)
        im=Image.fromarray(np.clip(205+(a0-bg)*3.2+(a0-150)*.35,0,255).astype(np.uint8))
    G=lambda r:np.array(im.filter(ImageFilter.GaussianBlur(r)),float)
    fine,soft,wide=G(.7*S),G(2.2*S),G(18*S)
    lines=np.clip((soft-fine-2.5)/14,0,1)                     # pen outlines
    tone=(G(1.2*S)-wide)*.8+G(10*S); lo,hi=np.percentile(tone,3),np.percentile(tone,90)
    dark=np.clip((hi-tone)/(hi-lo+1),0,1)
    yy_,xx_=np.mgrid[0:h,0:w]; wob=S*(3*np.sin(yy_/17/S)+2*np.sin(xx_/11/S))
    h1=((xx_+yy_+wob)%(6*S))<(dark*4.6-.6)*S                        # engraver's hatching
    h2=((xx_-yy_+wob)%(7*S))<(dark*5-2.4)*S
    v=np.clip(np.maximum(lines*1.25,np.maximum(h1*.8,h2*.75)),0,1)*245
    m=Image.fromarray((np.array(m,float)*np.clip((yy_+1)/(h*.16),0,1)).astype(np.uint8))   # fade where the picture ends
    return Image.fromarray(v.astype(np.uint8)),m
def beast(name, title, x, y):
    v, m = engrave(name, 380, 205)
    at = (px(x) - v.width // 2, px(y) - v.height)
    solid = m.point(lambda p: min(255, int(p * 1.6)))
    ink.paste(0, at, solid)
    ink.paste(ImageChops.multiply(v, m.point(lambda p: min(255, int(p * 1.4)))), at, solid)
    label(x, y + 36, title, F("im-fell-english-400", 38), 245, 3, True)


for i,(n,t) in enumerate((('undamur','The Stilt Walker'),('zurragan','The Storm Carrier'),('issurit','The Shatterer'),('ur','The Silence'),('amuruma','The Mirage'),('eolur','The Drifter'),('domurdom','The Tremor'),('orgomur','The Weight'))):
    beast(n,t,375+i*450,TH-150)
bends={'MEDRENNE':(34,-30),'VARAGNE':(-30,22),'TRANELLE':(40,6),'NERESOL':(-36,-24)}
for x,y,t in later:
    bend,tilt=bends[t]; y+={'MEDRENNE':-6,'VARAGNE':85,'TRANELLE':105,'NERESOL':115}[t]; x-={'MEDRENNE':70}.get(t,0); pen(x,y,t.title(),124,bend,tilt,26)
# A soft clearing for the title and the compass, where the land runs up behind them.
hole = Image.new("L", (OW, OH), 0)
h = Pen(hole)
h.rounded_rectangle((TW / 2 - 880, 60, TW / 2 + 880, 310), 110, fill=255)
h.rounded_rectangle((TW / 2 - 430, 285, TW / 2 + 430, 355), 35, fill=255)
h.ellipse((TW - 395, 100, TW - 95, 415), fill=255)
ink = ImageChops.multiply(ink, ImageChops.invert(hole.filter(ImageFilter.GaussianBlur(28 * S))))
d = Pen(ink)
label(TW / 2, 318, "as the roads and the old tales give it", F("im-fell-english-400-italic", 36), 220, 0, True)
for o, w in ((60, 6), (80, 2)):
    d.rectangle([o, o, TW - o, TH - o], outline=200, width=w)

# the compass
cx, cy = TW - 245, 265
for i in range(8):
    a = i * math.pi / 4
    r = 105 if i % 2 == 0 else 54
    tip = (cx + r * math.sin(a), cy - r * math.cos(a))
    left = (cx + 20 * math.sin(a + .8), cy - 20 * math.cos(a + .8))
    right = (cx + 20 * math.sin(a - .8), cy - 20 * math.cos(a - .8))
    stroke([(cx, cy), left, tip], 2, 220, .6)
    stroke([tip, right, (cx, cy)], 2, 220, .6)
    d.polygon([(cx, cy), left, tip], fill=170)
label(cx, cy - 132, "N", F("grenze-gotisch-600", 46), 240, 0, True)

# one ink, faded in places
al = np.array(ink.filter(ImageFilter.GaussianBlur(.6 * S)), float) / 255
al *= np.clip(.92 + noise(OW, OH, px(220)) * .45 + noise(OW, OH, 5) * .3, 0, 1)
out = paper * (1 - al[..., None]) + np.array([66, 44, 26], float) * al[..., None]
im = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))

# The title: a painted initial and two vines, in faded red, gold and blue. Painted larger, then made small.
SS=3; ow,oh=1800,300; o=Image.new('RGBA',(ow*SS,oh*SS),(0,0,0,0)); q=ImageDraw.Draw(o)
INK=(66,44,26,255); RED=(134,52,36,255); GOLD=(188,142,58,255); BLUE=(58,74,94,255); CREAM=(232,214,170,255)
P=lambda pts:[(x*SS,y*SS) for x,y in pts]
def ln(pts,c=INK,w=3): q.line(P(pts),fill=c,width=int(w*SS),joint='curve')
def leaf(x,y,an,l,c):
    u,v=math.cos(an),math.sin(an); side=[(x+u*l*t-v*l*.3*math.sin(math.pi*t),y+v*l*t+u*l*.3*math.sin(math.pi*t)) for t in [i/10 for i in range(11)]]
    other=[(x+u*l*t+v*l*.3*math.sin(math.pi*t),y+v*l*t-u*l*.3*math.sin(math.pi*t)) for t in [i/10 for i in range(10,-1,-1)]]
    q.polygon(P(side+other),fill=c); ln(side+other,INK,1.6); ln([(x,y),(x+u*l*.75,y+v*l*.75)],GOLD if c!=GOLD else INK,1)
def curl(x,y,a0,turn,length,w=3.5):
    pts=[(x,y)]; an=a0; n=60
    for i in range(n): an+=turn*(i/n)**2; x+=math.cos(an)*length/n; y+=math.sin(an)*length/n; pts.append((x,y))
    ln(pts,INK,w); ln(pts,GOLD,w*.4)
    for i,c in zip((12,24,36),(RED,BLUE,GOLD)):
        (x0,y0),(x1,y1)=pts[i],pts[i+1]; t=math.atan2(y1-y0,x1-x0)
        leaf(x0,y0,t+(1.1 if i%24 else -1.1),30,c)
    ex,ey=pts[-1]; q.ellipse(P([(ex-7,ey-7),(ex+7,ey+7)]),fill=RED,outline=INK,width=2*SS)
F_=lambda n,s_:ImageFont.truetype(str(ROOT/f'compendium/fonts/{n}.woff2'),s_*SS)
rest=F_('im-fell-english-400',150); sp=26
w=sum(rest.getlength(c)/SS+sp for c in 'RDAREN')-sp; box=190; total=box+24+w; x0=(ow-total)/2
# the painted box of the O
bx,by=x0,55
q.rectangle(P([(bx,by),(bx+box,by+box)]),fill=GOLD,outline=INK,width=4*SS)
q.rectangle(P([(bx+12,by+12),(bx+box-12,by+box-12)]),fill=BLUE,outline=INK,width=2*SS)
c=(bx+box/2,by+box/2)
for k_ in range(4):
    a0=k_*math.pi/2+.3; curl(c[0]+math.cos(a0)*40,c[1]+math.sin(a0)*40,a0+.4,.22,75,2.5)
q.text((c[0]*SS,(c[1]+4)*SS),'O',font=F_('im-fell-english-400',182),anchor='mm',fill=RED,stroke_width=5*SS,stroke_fill=CREAM)
for dx_,dy_ in((0,0),(box,0),(0,box),(box,box)):
    q.ellipse(P([(bx+dx_-10,by+dy_-10),(bx+dx_+10,by+dy_+10)]),fill=RED,outline=INK,width=2*SS)
x=bx+box+24
for ch in 'RDAREN':
    q.text((x*SS,(by+box/2+6)*SS),ch,font=rest,anchor='lm',fill=INK); x+=rest.getlength(ch)/SS+sp
# a flowering vine on both sides
def vine(x,y,d,length,amp):
    pts=[(x+d*length*t, y+amp*math.sin(t*math.pi*2.6)*(1-t*.45)) for t in [i/90 for i in range(91)]]
    ln(pts,INK,5); ln(pts,GOLD,2)
    for n,i in enumerate(range(8,86,9)):
        (x0,y0),(x1,y1)=pts[i],pts[i+1]; t=math.atan2(y1-y0,x1-x0); up=-1 if n%2 else 1
        curl(x0,y0,t+up*1.0,up*.2*d if d>0 else up*.2,46,2.2) if n%3==1 else leaf(x0,y0,t+up*.9,40-n*2,(RED,BLUE,GOLD)[n%3])
    ex,ey=pts[-1]; curl(ex,ey,0 if d>0 else math.pi,.24*d,80,3)
vine(bx-10,by+box/2,-1,300,46)
vine(x-sp+18,by+box/2,1,300,46)
ln([(bx+box+24,by+box-22),(x-sp,by+box-22)],RED,3); ln([(bx+box+60,by+box-10),(x-sp-36,by+box-10)],GOLD,3)
o=o.resize((px(ow),px(oh)),Image.LANCZOS)
# age the paint as the ink
al_=np.array(o,float); al_[...,3]*=np.clip(.9+noise(o.width,o.height,px(60))*.35+noise(o.width,o.height,4)*.35,0,1)
o=Image.fromarray(al_.astype(np.uint8),'RGBA')
im.paste(o,((OW-o.width)//2,px(45)),o)

im.save(ROOT / 'maps/map.jpg', quality=86, dpi=(300, 300))
