import random,sys
random.seed(4)
o=[]
INK='#3a2a1e'
def P(d,f,sw=2,st=INK,extra=''): o.append(f'<path d="{d}" fill="{f}" stroke="{st}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round" {extra}/>')
def L(d,sw=1.2,c=INK,op=.55): o.append(f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{sw}" stroke-linecap="round" opacity="{op}"/>')
SK='#c79a72';FUR='#7a4f33';MANE='#4a2f20'
def mirror(f):
    o.append('<g transform="scale(-1,1)">'); f(); o.append('</g>')
def both(f): f(); mirror(f)
# figure origin: x=0 centre, y=0 ground, up negative. height 360 = 1.75 m. head top -360
def mane(): P('M-26,-338 C-44,-300 -46,-270 -38,-246 L38,-246 C46,-270 44,-300 26,-338 Z',MANE)
def head():
    P('M-9,-296 L-9,-276 L9,-276 L9,-296 Z',SK)
    P('M-19,-334 C-20,-312 -12,-296 0,-294 C12,-296 20,-312 19,-334 C16,-352 -16,-352 -19,-334 Z',SK)
    L('M-9,-323 l5,0 M4,-323 l5,0',2.4,op=1); L('M0,-320 l-2,8 l3,0',1.2); L('M-5,-304 q5,2.5 10,0',1.4,op=.9)
    P('M-20,-326 C-22,-352 -8,-358 0,-357 C8,-358 22,-352 20,-326 C16,-338 10,-344 0,-344 C-10,-344 -16,-338 -20,-326 Z',MANE,1.5)
def arm(fur=True):
    # lower arm + hand right side
    P('M44,-216 C52,-196 56,-178 56,-158 L43,-156 C42,-176 36,-194 30,-208 Z',FUR if fur else SK)
    if fur:
        for y in range(-206,-160,7): L(f'M{52+random.random()*3},{y} l5,4',1.2,FUR,1)
    P('M43,-158 C41,-146 43,-136 49,-134 C56,-136 58,-146 56,-158 Z',SK)
def leg(top=-130,shoe='#6b4a2f',w=11,kind='shoe'):
    P(f'M8,{top} L9,-12 L{9+2*w-4},-12 L{12+2*w},{top} Z',SK)
    if kind=='shoe': P('M6,-14 L30,-14 C34,-8 40,-4 40,0 L6,0 Z',shoe)
    if kind=='sandal':
        P('M7,-13 L29,-13 C34,-8 42,-6 42,-3 L6,-3 Z',SK); P('M1,-4 L48,-4 L48,2 L1,2 Z',shoe); L('M10,-12 L36,-4 M30,-13 L16,-4',2.4,shoe,1)
def folds(x0,x1,y0,y1,n,spread=1.0,c=INK,op=.35):
    for i in range(n):
        t=(i+.5)/n; x=x0+(x1-x0)*t; L(f'M{x*spread*.55:.0f},{y0+random.randint(0,12)} C{x*.7:.0f},{(y0+y1)/2:.0f} {x*.9:.0f},{(y0+y1)/2+20:.0f} {x+random.randint(-2,2):.0f},{y1-random.randint(3,30)}',1.3,c,op)
def hat(w,h,c,band='#6b4a2f',y=-338,kind='flat',weave=True):
    if kind=='flat':
        P(f'M{-w},{y+4} C{-w*.6},{y-10} {w*.6},{y-10} {w},{y+4} C{w*.6},{y+15} {-w*.6},{y+15} {-w},{y+4} Z',c)
        P(f'M-23,{y} C-22,{y-h} -12,{y-h-3} 0,{y-h-3} C12,{y-h-3} 22,{y-h} 23,{y} C12,{y+5} -12,{y+5} -23,{y} Z',c)
        P(f'M-23,{y-1} C-12,{y+5} 12,{y+5} 23,{y-1} L22,{y-9} C12,{y-3} -12,{y-3} -22,{y-9} Z',band,1.2)
    else:
        P(f'M0,{y-h} L{w},{y+6} C{w*.5},{y+16} {-w*.5},{y+16} {-w},{y+6} Z',c)
    if weave:
        for i in range(-5,6):
            L(f'M{i*w/7:.0f},{y+8-abs(i)*.4:.0f} L{i*w/7*(.55 if kind=="flat" else .1):.0f},{(y-2) if kind=="flat" else y-h+4}',1,op=.4)
def belt(c,y=-222,w=30): P(f'M{-w},{y-6} C-10,{y} 10,{y} {w},{y-6} L{w},{y+6} C10,{y+12} -10,{y+12} {-w},{y+6} Z',c,1.6)
def sleeve(c,wide=16,long=0,band=None):
    P(f'M22,-272 C36,-272 44,-258 50,-226 L{58+wide*.6},{-196+long} C{50},{-188+long} {40},{-188+long} {34-wide*.1},{-196+long} C34,-216 32,-230 28,-240 Z',c)
    if band: P(f'M{58+wide*.6-2},{-206+long} L{58+wide*.6},{-196+long} C50,{-188+long} 40,{-188+long} {34-wide*.1},{-196+long} L{34-wide*.1},{-206+long} C40,{-198+long} 50,{-198+long} {58+wide*.6-2},{-206+long} Z',band,1.2)
def pat(x0,x1,y,s,c,kind='dia',curve=6):
    n=int((x1-x0)/s)
    for i in range(n+1):
        x=x0+(x1-x0)*i/n; yy=y+curve*(1-((2*i/n-1)**2))
        if kind=='dia': o.append(f'<path d="M{x:.1f},{yy-s*.45:.1f} l{s*.4:.1f},{s*.45:.1f} l{-s*.4:.1f},{s*.45:.1f} l{-s*.4:.1f},{-s*.45:.1f} Z" fill="{c}"/>')
        if kind=='leaf': o.append(f'<path d="M{x-s*.4:.1f},{yy+s*.35:.1f} q{s*.1:.1f},{-s*.8:.1f} {s*.8:.1f},{-s*.7:.1f} q{-s*.05:.1f},{s*.75:.1f} {-s*.8:.1f},{s*.7:.1f} Z" fill="{c}"/>')
        if kind=='ring': o.append(f'<circle cx="{x:.1f}" cy="{yy:.1f}" r="{s*.3:.1f}" fill="none" stroke="{c}" stroke-width="2"/>')

def mere():
    mane(); both(lambda:leg(-140,'#a9ad8a',kind='sandal')); both(arm)
    P('M-30,-270 L30,-270 L30,-222 C40,-190 44,-160 46,-142 C20,-134 -20,-134 -46,-142 C-44,-160 -40,-190 -30,-222 Z','#8a6844'); folds(-44,44,-215,-138,7); belt('#5c4229')
    R='#c3c9b0'
    for y0,y1,w0,w1 in((-232,-186,46,66),(-256,-206,36,60),(-278,-230,18,50)):
        def half():
            n=11; pts=[]
            for i in range(n+1):
                x=6+(w1-6)*i/n; pts.append(f'{x:.0f},{y1-(i/n)**2*4+(7 if i%2 else 0)+random.randint(-2,2):.0f}')
            P(f'M4,{y0} L{w0},{y0+8} L{w1},{y1-6} L'+' L'.join(reversed(pts))+' Z',R,1.6)
            for i in range(1,n): 
                x=6+(w1-6)*i/n; L(f'M{4+(w0-4)*i/n:.0f},{y0+4} L{x:.0f},{y1}',1.1,'#6f7760',.8)
        both(half)
    head(); hat(66,34,R,kind='cone')
def wrap(c):
    P('M-34,-268 C-20,-280 -4,-276 6,-266 C22,-246 38,-226 42,-212 L34,-196 C10,-214 -20,-226 -40,-226 Z',c,1.8); P('M-40,-262 C-52,-240 -52,-190 -48,-152 L-30,-156 C-30,-196 -28,-230 -26,-256 Z',c,1.8); L('M-24,-268 C-4,-258 22,-232 34,-208 M-42,-240 L-40,-160',1.2)
def longrobe(c,hem=-14,w=52,col='#e4d3ae',cross=True):
    P(f'M-24,-276 L24,-276 C34,-262 32,-240 29,-222 C36,-150 {w-6},-80 {w},{hem} C20,{hem+9} -20,{hem+9} {-w},{hem} C{-w+6},-80 -36,-150 -29,-222 C-32,-240 -34,-262 -24,-276 Z',c)
    if cross: P('M-13,-279 L10,-226 L18,-226 L-4,-279 Z',col,1.2); P('M13,-279 L-1,-246 L-7,-256 L4,-279 Z',col,1.2)
def valmor(rich=False):
    mane(); both(lambda:leg(-40,'#5c4229'))
    if not rich:
        both(arm); C='#a5583a'; longrobe(C,-34,46); folds(-44,44,-212,-34,9); both(lambda:sleeve(C,10)); belt('#4b3524'); wrap('#c9ad7c'); head(); hat(58,24,'#c8a765')
    else:
        C='#8e2f35'; longrobe(C,-3,62,'#efe0bd'); folds(-58,58,-212,-10,13); both(lambda:sleeve(C,40,34,'#e7c98b')); belt('#e2bb6a')
        for y,w in((-14,58),(-28,56),(-42,54)): pat(-w,w,y,12,'#f0cf8c','dia' if y!=-28 else 'ring')
        pat(-22,22,-206,9,'#f0cf8c','ring'); head(); hat(84,24,'#ead9ae','#8e2f35')
def varagne(rich=False):
    mane(); both(lambda:leg(-40,'#5c4229')); C='#5f7f45'; D='#dfd3a4'
    if not rich: both(arm)
    longrobe(D,-22 if not rich else -3,46); folds(-40,40,-212,-24,7); belt('#6b4a2f')
    def coat():
        h=-40 if not rich else -6
        P(f'M16,-277 C36,-276 40,-250 36,-222 C48,-150 60,-90 {66 if rich else 60},{h} C50,{h+8} 36,{h+8} {24},{h+4} C22,-110 18,-180 14,-226 C16,-244 18,-262 16,-277 Z',C); 
        for x in(32,40,49): L(f'M{x*.8-3:.0f},-214 C{x*.9:.0f},-150 {x},-90 {x+3},{h-6}',1.3)
        if rich:
            for i,y in enumerate(range(-206,h-4,17)):
                t=(y+206)/200; x0=17+t*8; x1=36+t*26; pat(x0+4,x1-3,y,11,'#d9c878','leaf',1)
        else: L(f'M18,-226 C22,-180 25,-110 27,{h+2}',4,'#d9c878',.95)
    both(coat); both(lambda:sleeve(C,24 if not rich else 40,8 if not rich else 34,'#d9c878' if rich else None))
    head(); hat(50 if not rich else 62,40,'#d9bf7a','#5f7f45')
def neresol(rich=False):
    mane(); both(arm); C='#d99232' if not rich else '#e0a02c'; T='#ecdcb0'
    both(lambda:P('M6,-12 L34,-12 L36,0 L6,0 Z','#5c4229'))
    both(lambda:(P('M0,-150 L46,-150 C54,-100 50,-50 34,-24 L34,-14 L10,-14 L10,-24 C4,-60 2,-100 0,-150 Z',T),[L(f'M{x},-120 C{x+4},-80 {x+1},-50 {14+x*.35:.0f},-26',1.3) for x in(12,24,36)],L('M9,-22 L35,-22',3,'#6b4a2f',1)))
    def side():
        P('M0,-276 L22,-276 C34,-266 33,-240 30,-222 L50,-112 C34,-104 14,-104 0,-106 Z',C)
    both(side); L('M0,-222 L0,-106',1.6,op=.8); folds(-46,46,-210,-110,8); P('M-12,-279 L0,-250 L12,-279 L5,-279 L0,-266 L-5,-279 Z',T,1.2)
    both(lambda:sleeve(C,4,-6)); belt('#7c3a22')
    if rich:
        for y,w,k in((-118,46,'ring'),(-132,44,'dia'),(-146,41,'ring'),(-160,39,'dia'),(-174,36,'ring')): pat(-w,w,y,10,'#5b6f78' if k=='ring' else '#f6efdc',k,6)
        pat(-24,24,-242,9,'#5b6f78','ring',3); both(lambda:pat(36,56,-206,8,'#5b6f78','ring',2))
    else: pat(-46,46,-116,12,'#7c3a22','dia',6)
    P('M-30,-330 C-40,-300 -40,-280 -36,-262 L-22,-268 L-20,-326 Z',T,1.6); P('M30,-330 C40,-300 40,-280 36,-262 L22,-268 L20,-326 Z',T,1.6)
    head(); hat(80,16,'#e6c56f','#7c3a22')
def medrenne():
    mane(); 
    both(lambda:(P('M7,-130 L10,-12 L31,-12 L38,-130 Z','#8b7a63'),[L(f'M9,{y} L34,{y-9}',2,'#5a4a39',.8) for y in range(-24,-110,-13)],P('M4,-20 L32,-22 C38,-14 44,-8 44,0 L4,0 Z','#5a3f2b')))
    P('M-40,-200 L40,-200 L46,-104 C20,-96 -20,-96 -46,-104 Z','#9aa07c'); folds(-44,44,-160,-100,7)
    def s():
        P('M20,-276 C46,-276 56,-250 60,-190 L64,-158 L38,-154 C36,-190 34,-220 28,-236 Z','#8a6a4c'); P('M37,-164 L65,-168 L66,-154 L37,-150 Z','#e8e0d0'); P('M42,-150 C42,-138 46,-132 52,-132 C58,-134 60,-142 60,-152 Z',SK)
    both(s)
    P('M-26,-278 L26,-278 C42,-262 40,-240 38,-222 L50,-140 C20,-130 -20,-130 -50,-140 L-38,-222 C-40,-240 -42,-262 -26,-278 Z','#8a6a4c')
    P('M-50,-146 C-20,-136 20,-136 50,-146 L51,-130 C20,-120 -20,-120 -51,-130 Z','#e8e0d0'); L('M0,-262 L0,-134',2,op=.8)
    for y in(-250,-200,-172): L(f'M-7,{y} L7,{y}',4,'#e8e0d0',1)
    for i in range(46):
        x=random.randint(-36,36);y=random.randint(-262,-152); L(f'M{x},{y} l{random.randint(-2,2)},7',1.1,op=.4)
    belt('#3f2d1f',w=37)
    P('M-34,-280 C-20,-262 20,-262 34,-280 C24,-292 -24,-292 -34,-280 Z','#e8e0d0')
    head(); L('M-19,-330 C-17,-304 -8,-290 0,-290 C8,-290 17,-304 19,-330',2.4,'#3f2d1f',1); hat(38,22,'#7a5a3e','#e8e0d0',weave=False)
def mirova():
    mane(); both(lambda:leg(-120,'#5c4229')); both(arm); C='#b99b6b'
    o.append('<defs><linearGradient id="st" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b99b6b"/><stop offset=".5" stop-color="#b99b6b"/><stop offset="1" stop-color="#9c2f48"/></linearGradient></defs>')
    P('M-24,-276 L24,-276 C34,-262 32,-240 29,-222 L48,-70 L36,-82 L28,-62 L14,-78 L2,-60 L-10,-80 L-24,-64 L-34,-84 L-50,-92 L-29,-222 C-32,-240 -34,-262 -24,-276 Z','url(#st)'); folds(-42,42,-205,-84,8)
    P('M22,-272 C36,-272 44,-258 50,-226 L52,-212 L34,-208 C34,-220 32,-230 28,-240 Z','#7d6b4c'); P('M-22,-272 C-36,-272 -44,-258 -48,-236 L-32,-228 L-28,-240 Z','#8f4b36')
    for i in range(-5,6):
        x=i*5.4; P(f'M{x-2.6:.1f},-262 L{x+2.6:.1f},-262 L{x+2.6:.1f},{-198+abs(i)} L{x-2.6:.1f},{-198+abs(i)} Z','#e9e8d8' if i%2 else '#d5d9bd',1)
    for y in(-252,-230,-208): L(f'M-29,{y} L29,{y}',3,'#5c4229',1)
    L('M-22,-276 L-18,-262 M22,-276 L18,-262',4,'#5c4229',1)
    head(); hat(62,24,'#a98f5c','#9c2f48')
figs=[('Water towns of the Mere','cape of dried floating reeds','short robe',mere),('Around the Mere, also Valmor','long robe, wrap on the shoulder','rust from burnt roots',valmor),('Varagne','robe with an open coat over it','green from day leaves',varagne),('Neresol','robe to the knee, wide trousers','orange from the crater lakes',neresol),('Medrenne','short coat of skins','leg wraps, tied hat',medrenne),('Mirova','pieces from everywhere, reed armor','hem stained by the red water',mirova)]
rich=[('Rich in Valmor','cloth to the ground, wide sleeves','red from Mirova',lambda:valmor(True)),('Rich in Varagne','leaves woven into the cloth','',lambda:varagne(True)),('Rich in Neresol','thread of metal fern','',lambda:neresol(True))]
W=1500;H=1060
T=lambda x,y,s,z,w='normal',c=INK:o.append(f'<text x="{x}" y="{y}" font-size="{z}" text-anchor="middle" font-family="DejaVu Serif" font-weight="{w}" fill="{c}">{s}</text>')
def put(x,y,f): o.append(f'<ellipse cx="{x}" cy="{y+2}" rx="62" ry="8" fill="#000" opacity=".12"/><g transform="translate({x},{y})">'); f(); o.append('</g>')
for i,(a,b,c,f) in enumerate(figs):
    x=130+i*248; put(x,440,f); T(x,474,a,15,'bold'); T(x,494,b,12.5); T(x,511,c,12.5)
for i,(a,b,c,f) in enumerate(rich):
    x=378+i*372; put(x,945,f); T(x,981,a,15,'bold'); T(x,1001,b,12.5); T(x,1018,c,12.5)
svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><rect width="{W}" height="{H}" fill="#f4ecd8"/>'+'\n'.join(o)+f'<text x="{W-14}" y="{H-12}" font-size="12" text-anchor="end" font-family="DejaVu Serif" fill="{INK}">Proposal, rough outlines only</text></svg>'
open(sys.argv[1]+'/clothes.svg','w').write(svg)
