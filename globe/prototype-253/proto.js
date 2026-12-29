// PROTOTYPE for issue 253. Throwaway: the looks that Nico chose, beside the globe of today.
const LOOKS={now:'Today',new:'New'};
let LOOK=location.hash=='#now'?'now':'new';
const GREAT='Solvano Campouvre Bandur Zommar Girest Galzot Caldrun'.split(' ');
const CITY='Benarve Vauquet Luscet Maigel Labrig Ruvalda Mezzau Bevvig Ridouce Quires Ferrun Foscar Coflens Narmay Valmor Lirost Graddon Bonripos Selmarc Malfan Tendelo Bostre Tagnova Ulonda Bomola Lumera Madrel Porzate Boccalt'.split(' ');
const ORDERTOWN='Catrovie Salpian Zafred Colsass Mescor Crovi'.split(' ');
const TRADE=['Rancasson','Nova Shon','Secorshon','Ladrashon','Pashon Shon','Sarshon','Ducashon','Vasolson','Salcassen','Orshon','Zengalz','Brascalon','Grancausse','Famashon'];
const tierOf=p=>['ruin','fall','temple','monastery','enclave','clan'].includes(p.t)||p.n=='Nemuriz'?'one':GREAT.includes(p.n)||p.k=='Great city'?'great':CITY.includes(p.n)||p.k=='City'?'city':p.t=='fort'||p.n=='Nocant'?'fort':ORDERTOWN.includes(p.n)?'order':p.t=='post'?'guard':['Fincrev','Grassaut','Porsenza'].includes(p.n)||/^Village/.test(p.k)?'village':'town';
// the zoom steps (1 = whole world): 0 great cities and great roads, then cities, then towns, then villages
const STEP=[0,1.5,2.2,3.2];
const FROM={great:0,city:1,fort:1,town:2,order:2,one:2,village:3,guard:2};
const SIZE={great:[18,700,1],city:[16,700,.96],fort:[15.5,700,.96],town:[14,600,.9],order:[14,600,.9],one:[13,500,.8],village:[12.5,500,.75],guard:[12.5,500,.75]};
const HOME='#fff3d6',INK='#10161a';
function shape(g,fill,f,w=1.5){g.beginPath();f();g.fillStyle=fill;g.strokeStyle=INK;g.lineWidth=w;g.lineJoin='round';g.fill();g.stroke()}
const circle=(g,x,y,r,fill,w)=>shape(g,fill,()=>g.arc(x,y,r,0,7),w),square=(g,x,y,r,fill,w=1.2)=>shape(g,fill,()=>g.rect(x-r,y-r,2*r,2*r),w),poly=(g,fill,...q)=>shape(g,fill,()=>{q.forEach(([a,b],i)=>g[i?'lineTo':'moveTo'](a,b));g.closePath()},1.2);
const SIGN={village:(g,x,y)=>circle(g,x,y,1.8,HOME,1),town:(g,x,y)=>circle(g,x,y,4.8,HOME),city:(g,x,y)=>circle(g,x,y,7,HOME),
 great:(g,x,y)=>{circle(g,x,y,11,HOME,2);circle(g,x,y,6,HOME,2)},
 guard:(g,x,y,c)=>square(g,x,y,2.6,c,1),order:(g,x,y,c)=>circle(g,x,y,4.8,c),fort:(g,x,y,c)=>square(g,x,y,6,c,1.5)};
// villages layer: 0 inn, 2 4 6 7 camp, 3 dead harbour, 11 outpost, 12 17 bridge, 13 watch house, 14 mine, 18 contested guard house
function small(g,k,x,y){
 if(k==11)return SIGN.guard(g,x,y,'#ff9d5c');
 if(k==18)return SIGN.order(g,x,y,COL.Luctarond);
 if(k==0)square(g,x,y,2.2,'#ff9d5c',1);
 else if(k==6||k==7)poly(g,'#e9c58f',[x-4.5,y+3],[x,y-4.5],[x+4.5,y+3]);
 else if(k==14)poly(g,'#8a8f93',[x-4,y],[x,y-4.5],[x+4,y],[x,y+4.5]);
 else SIGN.village(g,x,y)}
function placeSign(g,p,x,y){const t=tierOf(p);if(t=='one'){if(p.n=='Nemuriz'){circle(g,x,y,6,HOME);circle(g,x,y,3.4,'#8cc3c9');return true}return false}SIGN[t](g,x,y,p.o?COL[p.o]:'#d9d4c5');return true}
// ---- roads: great road wide, road thin, path dashed, footpath dotted. The colour is the order. Water: blue
const rankOf=r=>r.k=='b'?'road':r.k=='o'?'path':r.n=='Lorcal Shon'?'path':TRADE.includes(r.n)?'great':r.k=='r'||r.k=='w'?'road':'path';
// q is a line on the globe, or the canvas of a row in the key
function line(q,w,col,dash=[]){const g=q.getContext?q.getContext('2d'):cx;if(g==cx)path(q);else{g.beginPath();g.moveTo(1,12);g.lineTo(33,12)}g.lineCap='round';g.setLineDash(dash);g.lineWidth=w;g.strokeStyle=col;g.stroke();g.setLineDash([])}
const DARK='rgba(14,18,18,.75)',WATER='#8fdcff';
const ROAD={great:(q,c,f)=>{line(q,6*f,DARK);line(q,3.6*f,c||HOME)},road:(q,c,f)=>{line(q,3.2*f,DARK);line(q,1.4*f,c||HOME)},path:(q,c,f)=>{line(q,3*f,DARK,[7,5]);line(q,1.4*f,c||HOME,[7,5])},foot:(q,f)=>line(q,1.8*f,'rgba(255,240,205,.85)',[.1,5])};
function roads(z){const f=cl(.55+z*.2,.7,1.15);
 if(z>STEP[3])for(const p of PATHS){const a=proj(p.m[0],p.m[1]);if(a[2]<.1||a[0]<-120||a[0]>vw+120||a[1]<-120||a[1]>vh+120)continue;ROAD.foot(p.q,f)}
 for(const[k,from]of[['path',2],['road',1],['great',0]])if(z>=STEP[from])for(const r of ROADS)if(rankOf(r)==k)for(const d of r.own)ROAD[k](d,r.k=='b'||r.k=='o'?WATER:r.o?COL[r.o]:'',f)}
// ---- the bar and the key
const VIEWS=[['1 Whole world',1],['2 Cities',1.7],['3 Towns',2.5],['4 Villages',3.8]];
function proto(){const bar=document.createElement('div');bar.id='proto';document.body.append(bar);
 const key=document.createElement('div');key.id='pkey';document.body.append(key);
 const row=(label,f)=>{const d=document.createElement('div'),c=document.createElement('canvas');c.width=68;c.height=48;c.style.cssText='position:static;width:34px;height:24px;flex:none';const g=c.getContext('2d');g.scale(2,2);f(g);d.append(c,label);key.append(d)};
 for(const[t,n]of[['great','Great city'],['city','City'],['town','Town'],['village','Village'],['fort','Stronghold'],['order','Town of an order'],['guard','Guard house']])row(n,g=>SIGN[t](g,17,12,t=='fort'||t=='order'||t=='guard'?COL.Galbrond:HOME));
 for(const[k,n]of[[0,'Inn'],[6,'Camp'],[14,'Mine']])row(n,g=>small(g,k,17,12));
 for(const[k,n]of[['great','Great road'],['road','Road'],['path','Path'],['foot','Footpath'],['water','Water way'],['float','Floating path']])row(n,g=>{const q=g.canvas;k=='foot'?ROAD.foot(q,1):k=='water'?ROAD.road(q,WATER,1):k=='float'?ROAD.path(q,WATER,1):ROAD[k](q,'',1)});
 const draw=()=>{location.hash=LOOK;bar.innerHTML='<span>Test page</span>'+Object.entries(LOOKS).map(([k,n])=>`<button data-l="${k}" aria-pressed="${k==LOOK}">${n}</button>`).join('')+'<i></i>'+VIEWS.map((v,i)=>`<button data-v="${i}">${v[0]}</button>`).join('');key.hidden=LOOK=='now';dirty=true};
 bar.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.l){LOOK=b.dataset.l;draw()}else{const[x,y]=window.GLOBE.c,z=VIEWS[b.dataset.v][1];window.GLOBE.cam(x,y,z*smin())}};
 draw()}
