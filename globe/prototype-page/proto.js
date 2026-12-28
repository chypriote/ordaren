// PROTOTYPE, throwaway (issue 177). Every event, number and story below is invented.
const LIVE=(()=>{
const $=i=>document.getElementById(i),D=Math.PI/180,PI=Math.PI,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),esc=s=>String(s).replace(/[&<>"]/g,m=>'&#'+m.charCodeAt()+';'),num=n=>Math.round(n).toLocaleString('en-US');
// ---- time. T counts long days; 0 is the first day of the year 1,041. One long day is 302 s, so one year is 8.4 hours.
const ic=(n,d)=>`<span class="part" role="img" aria-label="${n}" title="${n}"><svg viewBox="0 0 24 20" width="24" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg></span>`;
const PARTS=[ic('Morning','<path d="M2 17h20M7 17a5 5 0 0 1 10 0M12 9V2M9 5l3-3 3 3"/>'),ic('Afternoon','<circle cx="12" cy="10" r="4.5" fill="currentColor"/><path d="M12 1v2M12 17v2M3 10h2M19 10h2M5.6 3.6l1.5 1.5M16.9 14.9l1.5 1.5M5.6 16.4l1.5-1.5M16.9 5.1l1.5-1.5"/>'),ic('Evening','<path d="M2 17h20M7 17a5 5 0 0 1 10 0M12 2v7M9 6l3 3 3-3"/>'),ic('Deep night','<path d="M15 2a8.5 8.5 0 1 0 5 13A7 7 0 0 1 15 2z" fill="currentColor"/>')];
const PLAY='<svg viewBox="0 0 12 12" width="12" height="12" fill="currentColor"><path d="M2 1l9 5-9 5z"/></svg>',STOP='<svg viewBox="0 0 12 12" width="12" height="12" fill="currentColor"><path d="M2 1h3v10H2zM7 1h3v10H7z"/></svg>';
const DAY=302,at=(y,h,d)=>(y-1041)*100+(h-1)*50+d-1,START=at(1041,2,1),NOW0=at(1068,1,22)+.6,T0=performance.now(),LAST=NOW0-572;
const now=()=>NOW0+(performance.now()-T0)/1000/DAY;
let view=null/* null = today */,playing=0,speed=1;
const T=()=>view==null?now():view;
const year=t=>1041+Math.floor(t/100),fmt=(t,part=true)=>{const y=Math.floor(t/100),r=t-y*100;return`year ${num(1041+y)}, ${r<50?'first':'second'} half, long day ${Math.floor(r%50)+1}`+(part?', '+['morning','afternoon','evening','deep night'][Math.floor(t%1*4)]:'')};
// km in one long day (rules of the days): an army, a walker or a cart, news
const ARMY=80,WALK=120;
// ---- events. s: one line. text: the long line. k: kind, g: great
const KINDS={ruler:'Rulers',war:'War',rise:'People rise',order:'Orders',faith:'Faith',magic:'Magic',land:'Land and hunger',road:'Roads and news',people:'Clans and groves',beast:'Huge beasts'};
const E=[];const ev=(id,t,k,g,at_,s,text,o={})=>E.push({id,t,k,g,at:at_,s,text,c:[],who:[],...o});
ev('mill',at(1042,1,8),'rise',0,'Campouvre','Campouvre farmers burn a mill','The farmers of Campouvre burn a mill, because the miller takes too much, and nobody builds it again.',{c:['an old quarrel']});
ev('fields',at(1043,2,20),'war',1,'Narmay','Battle between Coflens and Narmay','Lariona of Coflens attacks Narmay for the river fields, near the end of the half year.',{c:['soldiers without pay','the harvest ends the half year'],who:[3,4],battle:1,dur:1,res:['The army of Narmay keeps the fields','The army of Narmay wins, and Narmay keeps the fields.']});
ev('harvest',at(1045,1,45),'land',1,'Bandur','Bad harvests around Bandur','Two bad harvests empty the stores around Bandur, and grain costs three times more until the third harvest.',{c:['tired soil'],hunger:['Bandur','Zommar','Mezzau','Galzot','Durrive','Vauquet'],dur:220});
ev('store',at(1046,1,30),'rise',0,'Durrive','Durrive farmers open the store','The farmers of Durrive stand before the full store without weapons, the guards put down their spears, and the council opens it.',{c:['harvest']});
ev('rock',at(1047,2,5),'road',0,'Donselva','Rock fall closes Rancasson','A rock fall closes the Rancasson road, and caravans go round for 40 long days.',{c:['the ground shakes'],closed:'Rancasson',dur:40});
ev('pay',at(1048,1,3),'order',0,'Nocant','Two inns close near Nocant','The orders in the west cannot pay their road guards, and two inns on the road to Nocant close.',{c:['less money from the toll']});
ev('walk',at(1050,2,1),'faith',0,'Valmor','Far face pilgrims stay in Valmor','People from the far face walk to the front face to pray to the giant, and many stay in Valmor.',{c:['harvest']});
ev('march',at(1051,1,1),'war',0,'Ferrun','The army of Ferrun marches on Rialta','Vidisa of Ferrun marches on Rialta for its ore. Tendelo is already under the protection of Ferrun.',{c:['Ferrun wants the ore of Rialta','an old quarrel with Foscar'],who:[1]});
ev('rialta',at(1051,1,20),'war',1,'Rialta','Battle between Ferrun and Foscar','Foscar hears of the march of Ferrun and waits for Vidisa at Rialta.',{c:['march'],who:[1,2],own:{Rialta:'Ferrun'},battle:1,dur:1,res:['The army of Ferrun takes Rialta','Vidisa wins and takes the town and its ore.']});
ev('letter',at(1051,1,22),'road',0,'Rialta','A peace letter comes too late','A letter of peace from Selmarc arrives after the battle.',{c:['rialta']});
ev('guard',at(1052,2,11),'order',0,'Foscar','Severast guards the Rialta road','Foscar pays Severast to guard the road to Rialta, so Ferrun sends its ore by a longer way.',{c:['rialta'],who:[2]});
ev('count',at(1054,1,40),'ruler',1,'Valmor','Orsante takes Valmor','Livero of Valmor dies, and the second child, Orsante, takes the seat, because the traders want it.',{c:['the death of a ruler'],who:[5,'orsante']});
ev('wed',at(1055,2,30),'ruler',0,'Campouvre','Campouvre marries into Valmor','Odline of Campouvre marries into Valmor, so two seats share one heir.',{c:['count'],who:['odline','orsante']});
ev('maigel',at(1056,1,19),'war',1,'Maigel','Battle between Campouvre and Maigel','Odline of Campouvre attacks Maigel for its fields.',{c:['harvest','an old quarrel'],who:['odline'],own:{Maigel:'Campouvre'},name:{Maigel:'Ripel'},battle:1,dur:1,res:['The army of Campouvre takes Maigel','Campouvre takes the town and calls it Ripel.']});
ev('school',at(1058,2,44),'magic',0,'Bevvig','A school of magic opens at Bevvig','An open school of magic starts at Bevvig, and two students go through all five flows.',{c:['old books of the wizards']});
ev('wedding',at(1060,1,9),'ruler',0,'Coflens','Coflens and Narmay make peace','Bedora of Coflens and Aldegonda of Narmay marry their children, and the war for the fields ends.',{c:['fields'],who:['bedora','aldegonda']});
ev('oldsong',at(1061,2,2),'people',0,'Tornasel','Grass fire at Tornasel','A grass fire reaches Tornasel, and the Olmiri cut a new burnt strip around the grove.',{c:['a dry season']});
ev('issurit',at(1062,1,36),'beast',1,'Torlamp','Issurit walks toward Torlamp','Issurit comes out of the crevices and walks toward Torlamp.',{c:['too many stones in one place'],closed:'Secorshon',dur:2.25});
ev('leave',at(1062,1,37),'order',0,'Torlamp','Belisond leaves Torlamp','The news comes before the beast, and the knights of Belisond leave Torlamp for Salpian.',{c:['issurit']});
ev('broken',at(1062,1,38)+.25,'beast',1,'Torlamp','Issurit breaks Torlamp','Issurit breaks Torlamp, eats the stones and goes back into the crevices, and Secorshon stays empty.',{c:['issurit'],closed:'Secorshon',dur:300});
ev('hunt',at(1064,1,25),'people',0,'Nunosemi','Sorenai flee Nunosemi','Slave hunters find a water tank of the Sorenai near Nunosemi, and the clan leaves in one night.',{c:['fewer stones, so more miners are needed']});
ev('salt',at(1066,1,33),'faith',0,'Zommar','Zommar shuts out western traders','A sickness comes with western pilgrims, and the traders of Zommar close their doors to them.',{c:['walk']});
ev('king',at(1066,2,20),'ruler',1,'Campouvre','Estvar calls himself king','Estvar of Campouvre calls himself king of the east fields, and Vauquet and Durrive refuse.',{c:['maigel','wed'],who:['estvar'],gov:{Campouvre:'Kingdom'}});
ev('gather',at(1067,2,35),'war',0,'Vauquet','Vauquet calls its villages to arms','Vauquet calls its villages to arms against the new king, and waits for the harvest to end.',{c:['king','the harvest comes first']});
ev('rafts',at(1067,2,48),'road',0,'Bostre','Bostre raft crews ask double','The raft crews of Bostre ask a double price, because the war takes their sons.',{c:['gather']});
ev('siege',at(1068,1,1),'war',1,'Vauquet','The army of Vauquet marches on Campouvre','The army of Vauquet leaves after the harvest, so that it is home before the next one.',{c:['king','gather'],who:['estvar']});
ev('out',at(1068,1,6),'war',0,'Maigel','The army of Maigel marches to help Campouvre','The army of Maigel leaves to join Campouvre against Vauquet, because its lord owes Campouvre.',{c:['siege','maigel']});
// written ahead: the page hides these until their time comes
const soon=s=>NOW0+s/DAY;
ev('camp',soon(12),'war',0,'Campouvre','The army of Vauquet camps near Campouvre','The army of Vauquet sets camp one day from Campouvre.',{c:['siege']});
ev('fire',soon(50),'land',0,'Luscet','A store burns at Luscet','A store burns at Luscet, and the town buys grain from its neighbors.',{c:['a dry season']});
ev('battle',at(1068,1,23),'war',1,'Campouvre','Battle between Vauquet and Campouvre','The armies of Campouvre and Maigel meet the army of Vauquet at dawn.',{c:['camp','out'],who:['estvar'],battle:1,dur:1.5,res:['The army of Vauquet beats the army of Campouvre','The army of Vauquet wins, and Estvar goes back behind the walls.']});
ev('flee',soon(200),'ruler',0,'Campouvre','Estvar flees, Campouvre opens','Estvar flees to Catrovie, and the council of Campouvre opens the gates.',{c:['battle'],who:['estvar'],own:{Maigel:'Maigel'},gov:{Campouvre:'Council of the office families'}});
ev('old',soon(280),'road',0,'Ripel','Ripel is Maigel again','The people of Ripel take the old name Maigel again.',{c:['flee'],name:{Maigel:'Maigel'}});
const byId=Object.fromEntries(E.map(e=>[e.id,e]));
const past=()=>{const t=T();return E.filter(e=>e.t<=t).sort((a,b)=>a.t-b.t)},run=e=>{const t=T();return t>=e.t&&t<e.t+(e.dur||1)};
// ---- armies. An army walks ARMY km in a long day. side: whom it fights for. stop: km before the goal. max: km that it goes at most
const ARMIES=[];const army=(town,from,to,t0,t1,size,goal,evs,o={})=>ARMIES.push({town,from,to,t0,t1,size,goal,evs:evs.split(' '),side:town,...o});
army('Coflens','Coflens','Narmay',at(1043,2,2),at(1043,2,20)+.3,1100,'going to Narmay','fields',{stop:20});
army('Coflens','Narmay','Coflens',at(1043,2,21),at(1043,2,38),900,'going home','fields');
army('Narmay','Narmay','Coflens',at(1043,2,14),at(1043,2,20)+.3,1000,'going to fight the army of Coflens','fields',{max:40});
army('Ferrun','Ferrun','Rialta',at(1051,1,1),at(1051,1,20)+.3,900,'going to Rialta','march rialta',{stop:15});
army('Foscar','Foscar','Rialta',at(1051,1,9),at(1051,1,20)+.3,700,'going to defend Rialta','rialta');
army('Campouvre','Campouvre','Maigel',at(1056,1,1),at(1056,1,19)+.5,2000,'going to Maigel','maigel',{stop:10});
army('Maigel','Maigel','Maigel',at(1056,1,12),at(1056,1,20),700,'going to defend Maigel','maigel');
army('Vauquet','Vauquet','Campouvre',at(1068,1,1),at(1068,1,60),3000,'going to Campouvre','siege camp battle',{stop:35});
army('Campouvre','Campouvre','Vauquet',at(1068,1,4),at(1068,1,24),2000,'going to fight the army of Vauquet','battle',{max:20});
army('Maigel','Maigel','Campouvre',at(1068,1,6),at(1068,1,23)+.3,800,'going to join Campouvre','out battle',{side:'Campouvre'});
// ---- caravans: 12 carts each (rule days 6)
const CARAVANS=[['Foscar','Valmor','ore'],['Valmor','Passavent','grain'],['Coflens','Lacaten','grain'],['Lacaten','Colsass','salt meat'],['Bandur','Zommar','grain'],['Galzot','Ruvalda','oil'],['Campouvre','Durrive','grain'],['Foscar','Selmarc','charcoal'],['Narmay','Ovarim','salt'],['Mondorm','Bandur','stone'],['Vosperse','Foscar','wool'],['Cadorle','Bevvig','grain']];
// ---- people: the rulers of today from the wiki, and a few invented heirs
const born=(id,name,w,b,seat,role,stats,extra={})=>({id,name,woman_or_man:w,born:b,people:'Ondavan',lives_in:seat,comes_from:seat,role,ambition:stats[0],courage:stats[1],loyalty:stats[2],cleverness:stats[3],strength:stats[4],faith:'None',...extra});
const P={};for(const p of PEOPLE)P[p.id]={...p,born:+p.born};
P.orsante=born('orsante','Orsante','man',1026,'Valmor','count of Valmor',[7,5,4,6,5],{from:1054,hates:'the duke of Ferrun'});
P.odline=born('odline','Odline','woman',1027,'Campouvre','keeper of the grain of Campouvre',[9,6,3,7,4],{promised:'To give her child the seat of Valmor',secret:'She bought two votes of the council of Vauquet.'});
P.estvar=born('estvar','Estvar','man',1035,'Campouvre','king of the east fields (says he)',[9,8,4,3,6],{from:1066,sword:'yes, living',hates:'the council of Bevvig'});
P.bedora=born('bedora','Bedora','woman',1019,'Coflens','duke of Coflens',[3,4,7,6,4],{from:1058});
P.aldegonda=born('aldegonda','Aldegonda','woman',1021,'Narmay','duke of Narmay',[4,5,6,7,4],{from:1058});
P.lavina=born('lavina','Lavina','woman',1041,'Valmor','brick maker',[4,6,7,5,5],{faith:'Rommola'});
let follow=['estvar','lavina'];
const GOV={};for(const[g,list]of Object.entries({'Duchy':'Ferrun Foscar Coflens Narmay','County':'Valmor Vassarn Timpoz Lirost Graddon Boccalt Bonripos Vetroner','Lordship':'Selmarc Malfan Tendelo Bostre Caldrun Tagnova Ulonda','Council of the oldest women':'Lumera Madrel Porzate','Elected council and mayor':'Bandur Zommar Galzot Girest Ruvalda Mezzau Bevvig','Council of the office families':'Benarve Campouvre Vauquet Luscet Maigel Solvano Durrive Labrig','One noble family':'Permol Cadorle Bangald Gadolz','A few families':'Centelay Cantermon Vorbort','All houses together':'Tabui Attenport Ridouce Quires Vannot','No real leader':'Fierpel'}))for(const n of list.split(' '))GOV[n]=g;
// on the coast, the nearest lord protects each town, and the town keeps its own lord (wiki living-memory)
const PROTECTOR={Selmarc:'Foscar',Malfan:'Foscar',Tendelo:'Ferrun',Bostre:'Narmay',Ulonda:'Bonripos',Caldrun:'Boccalt',Tagnova:'Boccalt'};
const HEADED=['Duchy','County','Lordship','Elected council and mayor','One noble family','Kingdom'];
const pid=i=>P[i]?`<button class="a" data-person="${i}">${esc(P[i].name)}</button>`:'';
// ---- places
let A,PL,arms={};const place=n=>PL[n]||PL[{Ripel:'Maigel'}[n]];
const done=(e,t)=>t>=e.t+(e.battle?e.dur||1:0);
const head=e=>e.res&&done(e,T())?e.res[0]:e.s,body=e=>e.res&&done(e,T())?e.text+' '+e.res[1]:e.text;
const nameOf=n=>{let v=n;for(const e of past())if(e.name&&e.name[n]&&done(e,T()))v=e.name[n];return v};
const nameNow=n=>{let v=n;for(const e of E.filter(e=>done(e,now())).sort((a,b)=>a.t-b.t))if(e.name&&e.name[n])v=e.name[n];return v};
const label=n=>nameOf(n)+(view!=null&&nameOf(n)!=nameNow(n)?` (now ${nameNow(n)})`:'');
const owner=()=>{const o={Rialta:'Foscar'};for(const e of past())if(done(e,T()))Object.assign(o,e.own);return o};
// ---- roads as a graph, for armies and caravans
let G=null;const key=q=>q[0].toFixed(3)+','+q[1].toFixed(3),routes={};
function graph(){G=new Map();for(const r of A.ROADS)for(let i=1;i<r.q.length;i++){const a=r.q[i-1],b=r.q[i],ka=key(a),kb=key(b),d=A.km(a,b);for(const[k,p,o]of[[ka,a,kb],[kb,b,ka]]){if(!G.has(k))G.set(k,{p,n:[]});G.get(k).n.push([o,d])}}}
const near=q=>{let b,bd=1e9;for(const[k,v]of G){const d=A.km(q,v.p);if(d<bd)bd=d,b=k}return b};
function route(a,b){const id=a+'>'+b;if(routes[id])return routes[id];const pa=place(a),pb=place(b),s=near([pa.X,pa.Y]),t=near([pb.X,pb.Y]),d=new Map([[s,0]]),pre=new Map(),Q=[[0,s]];while(Q.length){Q.sort((x,y)=>y[0]-x[0]);const[c,u]=Q.pop();if(u==t)break;if(c>d.get(u))continue;for(const[v,w]of G.get(u).n)if(c+w<(d.get(v)??1e9)){d.set(v,c+w);pre.set(v,u);Q.push([c+w,v])}}
 const q=[];for(let u=t;u;u=pre.get(u))q.unshift(G.get(u).p);if(q.length<2)q.splice(0,q.length,[pa.X,pa.Y],[pb.X,pb.Y]);const at_=[0];for(let i=1;i<q.length;i++)at_.push(at_[i-1]+A.km(q[i-1],q[i]));return routes[id]={q,at:at_,len:at_[q.length-1]}}
function along(r,km){km=cl(km,0,r.len);let i=1;while(i<r.q.length-1&&r.at[i]<km)i++;const a=r.q[i-1],b=r.q[i],u=(km-r.at[i-1])/(r.at[i]-r.at[i-1]||1);return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]}
const armies=()=>{const t=T();return ARMIES.filter(a=>t>=a.t0&&t<a.t1)};
const armyKm=a=>{const r=route(a.from,a.to);return Math.min((T()-a.t0)*ARMY,a.max??r.len-(a.stop||0))};
function caravan(i){const[a,b]=CARAVANS[i],r=route(a,b),f=((T()*WALK/r.len+i*.37)%2+2)%2,back=f>1,km=(back?2-f:f)*r.len;return{i,r,km,from:back?b:a,to:back?a:b,cargo:CARAVANS[i][2],left:(back?km:r.len-km),pos:along(r,km),ahead:along(r,km+(back?-15:15))}}
// ---- map
const on={held:1,caravans:1,armies:1,beasts:1,night:1,hunger:1};
const LAYERS={held:['Held land','#c99bd8'],caravans:['Caravans','#f2e2b0'],armies:['Armies','#ff8f8a'],beasts:['Huge beasts','#9be8ff'],night:['Night','#31476b'],hunger:['Hunger','#e8a33d']};
let seats=null,land=null,nc=null;
const REACH=200,GW=2000,GH=1000;let grid=null,names_=[],hc=null,heldKey='';const rgbs={};
function fillGrid(){grid=new Int16Array(GW*GH).fill(-1);const best=new Float32Array(GW*GH).fill(Math.cos(REACH/3183)),a=REACH/3183,id={};
 for(const[v,n]of land){const i=id[n]??=names_.push(n)-1,[lo,la]=v,sv=Math.sin(la),cv=Math.cos(la);
  for(let r=Math.max(0,Math.floor((la-a+PI/2)/PI*GH));r<Math.min(GH,(la+a+PI/2)/PI*GH);r++){const l=(r+.5)/GH*PI-PI/2,sl=Math.sin(l),cl_=Math.cos(l),w=Math.min(PI,a/Math.max(.02,cl_));
   for(let c=Math.floor((lo-w+PI)/(2*PI)*GW);c<=(lo+w+PI)/(2*PI)*GW;c++){const k=r*GW+(c%GW+GW)%GW,d=sv*sl+cv*cl_*Math.cos((c+.5)/GW*2*PI-PI-lo);if(d>best[k])best[k]=d,grid[k]=i}}}}
const rgb=n=>rgbs[n]??=(()=>{const g=document.createElement('canvas').getContext('2d');g.fillStyle=arms[n];g.fillRect(0,0,1,1);return g.getImageData(0,0,1,1).data})();
function held_(cx){const own=owner(),step=3,W=Math.ceil($('lab').clientWidth/step),H=Math.ceil($('lab').clientHeight/step),key=[W,H,A.s,...A.proj(0,0),...A.proj(1.5,.5),JSON.stringify(own)].join();
 if(key!=heldKey){heldKey=key;hc=hc||document.createElement('canvas');hc.width=W;hc.height=H;const g=hc.getContext('2d'),im=g.createImageData(W,H),col=names_.map(n=>rgb(own[n]||n)),who=names_.map(n=>names_.indexOf(own[n]||n)),at_=new Int16Array(W*H).fill(-1);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const p=A.un((i+.5)*step,(j+.5)*step);if(!p)continue;const o=grid[Math.min(GH-1,(p[1]+PI/2)/PI*GH|0)*GW+Math.min(GW-1,(p[0]+PI)/(2*PI)*GW|0)];if(o<0)continue;at_[j*W+i]=who[o];const k=(j*W+i)*4,c=col[o];im.data[k]=c[0];im.data[k+1]=c[1];im.data[k+2]=c[2];im.data[k+3]=ALPHA}
  // the line is faint between a protector and the towns that it protects
  const grp=i=>PROTECTOR[names_[i]]||names_[i];
  for(let j=0;j<H-1;j++)for(let i=0;i<W-1;i++){const q=j*W+i,a=at_[q];if(a<0)continue;const other=[at_[q+1],at_[q+W]].filter(b=>b>=0&&b!=a);if(other.length)im.data.set([12,16,18,other.every(b=>grp(b)==grp(a))?100:220],q*4)}
  g.putImageData(im,0,0)}
 cx.imageSmoothingEnabled=true;cx.drawImage(hc,0,0,W*step,H*step)}
const PALETTE=['#e6194b','#4363d8','#ffe119','#f58231','#911eb4','#42d4f4','#f032e6','#ffffff','#fabed4','#7a3b10','#00807a','#6d0019'],ALPHA=170;
// how a color looks over green ground, in OKLab, where equal distances look equally different
function seen_(h){const[r,g,b]=[1,3,5].map((k,i)=>{const x=(parseInt(h.slice(k,k+2),16)*ALPHA+[95,105,70][i]*(255-ALPHA))/65025;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}),l=Math.cbrt(.4122*r+.5363*g+.0514*b),m=Math.cbrt(.2119*r+.6807*g+.1074*b),t=Math.cbrt(.0883*r+.2817*g+.6299*b);return[.2105*l+.7936*m-.0041*t,1.978*l-2.4286*m+.4506*t,.0259*l+.7828*m-.8087*t]}
// each town takes the color that is least like the colors around it: the closer a town, the more it counts.
// Towns that only stand near count too, not only towns whose lands touch.
// A protected town takes a shade of its protector's color: paler, or darker when the color is pale already
const shade=h=>{const n=[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)),pale=.3*n[0]+.59*n[1]+.11*n[2]>158;return'#'+n.map(v=>Math.round(pale?v*.55:v+(255-v)*.55).toString(16).padStart(2,'0')).join('')};
function colorLands(){const all=[...PALETTE,...PALETTE.map(shade)],lab=all.map(seen_),like=lab.map(a=>lab.map(b=>Math.exp(-Math.hypot(...a.map((v,k)=>v-b[k]))/.05))),at_=names_.map(n=>[PL[n].X,PL[n].Y]),pull=at_.map(a=>at_.map(b=>(500/Math.max(300,A.km(a,b)))**4)),
  head=names_.map((n,i)=>{const h=names_.indexOf(PROTECTOR[n]);return h<0?i:h}),col=names_.map(()=>null),shown=(c,i)=>head[i]==i?c:c+PALETTE.length;
 for(const a of ARMIES)for(const b of ARMIES){const i=names_.indexOf(a.town),j=names_.indexOf(b.town);if(i>=0&&j>=0)pull[i][j]=Math.max(pull[i][j],1)}
 for(let pass=0;pass<12;pass++)for(const h of new Set(head)){let best=0,low=1e9;PALETTE.forEach((x,c)=>{let v=0;head.forEach((g,i)=>{if(g==h)head.forEach((f,j)=>{if(f!=h&&col[f]!=null)v+=like[shown(c,i)][shown(col[f],j)]*pull[i][j]})});if(v<low)low=v,best=c});col[h]=best}
 names_.forEach((n,i)=>arms[n]=all[shown(col[head[i]],i)])}
function under(cx){const t=T(),z=A.s;
 if(on.held)held_(cx);
 if(on.night){const sun=(.25-t%1)*2*PI,step=14,W=Math.ceil($('lab').clientWidth/step),H=Math.ceil($('lab').clientHeight/step);nc=nc||document.createElement('canvas');nc.width=W;nc.height=H;const g=nc.getContext('2d'),im=g.createImageData(W,H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const p=A.un(i*step+7,j*step+7);if(!p)continue;const c=Math.cos(p[1])*Math.cos(p[0]-sun),k=(j*W+i)*4;im.data[k]=5;im.data[k+1]=10;im.data[k+2]=30;im.data[k+3]=cl(.5-c*2.5,0,1)*150}g.putImageData(im,0,0);cx.imageSmoothingEnabled=true;cx.drawImage(nc,0,0,W*step,H*step)}}
const line=(cx,q)=>{let pen=false;cx.beginPath();for(const a of q){const p=A.proj(a[0],a[1]);if(p[2]<=0){pen=false;continue}cx[pen?'lineTo':'moveTo'](p[0],p[1]);pen=true}};
const tag=(cx,s,x,y,c)=>{cx.font='700 13px "Alegreya Sans",system-ui';cx.textAlign='center';cx.lineWidth=3.5;cx.strokeStyle='rgba(10,14,16,.85)';cx.strokeText(s,x,y);cx.fillStyle=c;cx.fillText(s,x,y)};
// the names of armies that stand together share one dark box, one below the other, so that no name covers another
function armyTags(cx,list){cx.font='700 13px "Alegreya Sans",system-ui';cx.textAlign='center';
 const boxes=list.map(a=>({x:a.x,b:a.y-a.lift,list:[a],w:Math.max(...a.rows.map(r=>cx.measureText(r[0]).width))+18})),top=o=>o.b-o.list.length*36-4;
 for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const p=boxes[i],q=boxes[j];if(Math.abs(p.x-q.x)<(p.w+q.w)/2+4&&p.b>top(q)-4&&q.b>top(p)-4){p.list.push(...q.list);p.w=Math.max(p.w,q.w);p.b=Math.min(p.b,q.b);boxes.splice(j,1);i=-1;break}}
 for(const o of boxes){let y=top(o);cx.fillStyle='rgba(12,18,20,.9)';cx.beginPath();cx.roundRect(o.x-o.w/2,y,o.w,o.b-y,6);cx.fill();
  o.list.forEach((a,i)=>{if(i){cx.fillStyle='rgba(255,246,223,.2)';cx.fillRect(o.x-o.w/2+8,y+1,o.w-16,1)}a.rows.forEach(([text,c],k)=>{cx.fillStyle=c;cx.fillText(text,o.x,y+17+k*15)});y+=36})}}
const cross=(cx,x,y,r,c,w=3.5)=>{cx.strokeStyle=c;cx.lineWidth=w;cx.beginPath();cx.moveTo(x-r,y-r);cx.lineTo(x+r,y+r);cx.moveTo(x+r,y-r);cx.lineTo(x-r,y+r);cx.stroke()};
// a great helm of a knight, about 2*s high
function helmet(cx,x,y,s,c){cx.lineJoin='round';cx.fillStyle=c;cx.strokeStyle='#10161a';cx.lineWidth=2;cx.beginPath();cx.moveTo(x-s*.8,y+s);cx.lineTo(x-s*.8,y-s*.35);cx.quadraticCurveTo(x-s*.75,y-s,x,y-s);cx.quadraticCurveTo(x+s*.75,y-s,x+s*.8,y-s*.35);cx.lineTo(x+s*.8,y+s);cx.quadraticCurveTo(x,y+s*.65,x-s*.8,y+s);cx.closePath();cx.fill();cx.stroke();
 cx.fillStyle='#10161a';cx.fillRect(x-s*.66,y-s*.2,s*1.32,s*.26);cx.fillRect(x-s*.09,y-s*.2,s*.18,s*.9);
 cx.strokeStyle=c;cx.lineWidth=s*.28;cx.beginPath();cx.moveTo(x,y-s);cx.quadraticCurveTo(x+s*.5,y-s*1.75,x+s*1.15,y-s*1.2);cx.stroke()}
// a small cart that looks the way that it goes, with a point in front
function wagon(cx,x,y,g){const left=Math.abs(g)>PI/2;cx.save();cx.translate(x,y);cx.rotate(left?g-PI:g);if(left)cx.scale(-1,1);cx.lineJoin=cx.lineCap='round';cx.lineWidth=1.3;cx.strokeStyle='#10161a';
 cx.fillStyle='#f2e2b0';cx.beginPath();cx.moveTo(-9,-1);cx.bezierCurveTo(-9,-12,5,-12,5,-1);cx.closePath();cx.fill();cx.stroke();cx.beginPath();cx.moveTo(-4.5,-1.5);cx.lineTo(-4.5,-8.5);cx.moveTo(.5,-1.5);cx.lineTo(.5,-8.5);cx.stroke();
 cx.fillStyle='#b98a52';cx.beginPath();cx.rect(-10,-1,16,4);cx.fill();cx.stroke();
 for(const w of[-6,2]){cx.beginPath();cx.arc(w,4.5,3.2,0,7);cx.fillStyle='#10161a';cx.fill();cx.strokeStyle='#f2e2b0';cx.stroke();cx.beginPath();cx.arc(w,4.5,.9,0,7);cx.fillStyle='#f2e2b0';cx.fill()}
 cx.strokeStyle='#10161a';cx.fillStyle='#fff';cx.beginPath();cx.moveTo(9,-4);cx.lineTo(17,1);cx.lineTo(9,6);cx.closePath();cx.fill();cx.stroke();cx.restore()}
function sacred(cx,a,small){const[x,y]=a;cx.lineJoin='round';
 // a monastery: one standing stone on a step
 if(small){cx.moveTo(x-2.8,y+3.5);cx.lineTo(x-2.2,y-6);cx.quadraticCurveTo(x,y-9,x+2.2,y-6);cx.lineTo(x+2.8,y+3.5);cx.closePath();cx.rect(x-6.5,y+3.5,13,3)}
 // a temple: a court without a roof, three pillars on a step
 else{for(const d of[-6,0,6])cx.rect(x+d-1.8,y-8+Math.abs(d)*.35,3.6,12-Math.abs(d)*.35);cx.rect(x-9,y+4,18,3.5)}}
let sel=null,seg=null,whole=null,carId=null,hover=null,blink=[];
function over(cx,hits){const t=T(),acts=past().filter(run);
 const seen=(q,f)=>{const a=A.proj(q[0],q[1]);if(a[2]>.12)f(a[0],a[1])},hit=(x,y,o,r=14)=>hits.push([[x-r,y-r,x+r,y+r],o]);
 for(const q of whole?A.ROADS.filter(r=>r.n&&r.n==whole.n||r==whole).map(r=>r.q):seg?[seg.q]:[]){line(cx,q);cx.strokeStyle='rgba(255,246,223,.3)';cx.lineWidth=4;cx.stroke();cx.strokeStyle=A.COL[(seg||{r:whole}).r.o]||'#e8dcc0';cx.lineWidth=1.8;cx.stroke()}
 for(const e of acts)if(e.closed){cx.setLineDash([6,5]);for(const r of A.ROADS)if(r.n==e.closed){line(cx,r.q);cx.strokeStyle='#d9534f';cx.lineWidth=4;cx.stroke();seen(r.q[r.q.length>>1],(x,y)=>{cross(cx,x,y,6,'#ff6b5e');tag(cx,e.closed+' closed',x,y-12,'#ffb1a8');hit(x,y,{ev:e})})}cx.setLineDash([])}
 if(on.hunger)for(const e of acts)for(const n of e.hunger||[]){const p=place(n);seen([p.X,p.Y],(x,y)=>{cx.strokeStyle='#ffb648';cx.lineWidth=2;cx.beginPath();cx.arc(x,y+1,9,.15*PI,.85*PI);cx.stroke();tag(cx,'hunger',x,y+22,'#ffcf82')})}
 const sieged=acts.some(e=>e.battle&&e.at=='Campouvre');
 if(on.caravans)CARAVANS.forEach((c,i)=>{if(sieged&&c[1]=='Campouvre')return;const v=caravan(i),a=A.proj(...v.pos),b=A.proj(...v.ahead);if(a[2]<=.12)return;if(carId==i){line(cx,v.r.q);cx.setLineDash([4,4]);cx.strokeStyle='#f2e2b0';cx.lineWidth=2.5;cx.stroke();cx.setLineDash([])}wagon(cx,a[0],a[1],Math.atan2(b[1]-a[1],b[0]-a[0]));hit(a[0],a[1]-2,{caravan:i},11)});
 const met=[],names=[];if(on.armies)for(const m of armies()){const r=route(m.from,m.to),km=armyKm(m),c=arms[m.side];if(km<(m.max??r.len-(m.stop||0))){line(cx,r.q.filter((_,i)=>r.at[i]>=km));cx.setLineDash([3,5]);cx.strokeStyle=c;cx.lineWidth=2;cx.stroke();cx.setLineDash([])}
  seen(along(r,km),(x0,y0)=>{const s=8+Math.sqrt(m.size)/10,near_=met.filter(q=>Math.hypot(q[0]-x0,q[1]-y0)<50),k=near_.length,x=x0+(k%2?1:-1)*Math.ceil(k/2)*s*2.1,y=y0;met.push([x0,y0]);helmet(cx,x,y,s,c);names.push({x:x0,y:y0,lift:[m.from,m.to].some(n=>{const p=place(n),q=A.proj(p.X,p.Y);return Math.hypot(q[0]-x0,q[1]-y0)<60})?68:30,rows:[[`Army of ${m.town}, ${num(m.size)}`,`color-mix(in srgb,${c} 55%,#fff)`],[m.goal,'#fff0e6']]});hit(x,y,{army:ARMIES.indexOf(m)},s+4)})}
 if(A.s>A.smin()*2)armyTags(cx,names);
 for(const e of acts)if(e.battle){const p=place(e.at);seen([p.X,p.Y],(x,y)=>{const r=11+3*Math.sin(performance.now()/200);cross(cx,x,y+24,r,'#10161a',5);cross(cx,x,y+24,r-1,'#ff5a4a');tag(cx,'Battle of '+label(e.at),x,y+52,'#ff9c92');hit(x,y+24,{ev:e})})}
 if(on.beasts){const v=issurit();seen(v.q,(x,y)=>{cx.strokeStyle='#9be8ff';cx.lineWidth=2.5;cx.beginPath();for(let k=0;k<12;k++){const a=k*PI/6,l=k%2?9:19;cx.moveTo(x,y);cx.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l)}cx.stroke();tag(cx,'Issurit',x,y-24,'#c9f2ff');hit(x,y,{beast:1})})}
 // a new event blinks
 for(const b of blink)if(performance.now()<b.until){const p=A.proj(...where(b.e));if(p[2]>.1){cx.strokeStyle='#ffd98a';cx.lineWidth=3;cx.beginPath();cx.arc(p[0],p[1],12+(performance.now()/40)%26,0,7);cx.stroke()}}}
function issurit(){const t=T(),w=byId.issurit.t,b=byId.broken.t,u=t<w?0:t<b?cl((t-w)/(b-w),0,1):cl(1-(t-b-1)/2.25,0,1),p=place('Torlamp');
 return{u,q:[p.X-.028*(1-u*.8),p.Y+.02*(1-u*.8)],now:!u?'at home in the crevices, about 90 km from Torlamp':t<b?'walking to Torlamp':u==1?'at Torlamp':'walking back into the crevices'}}
function beastCard(){seg=whole=carId=null;sel=null;open(()=>`<h2>Issurit</h2><p class="kind">Huge beast</p>`+dl([['Now',issurit().now]])+past().filter(e=>e.k=='beast').reverse().map(e=>evRow(e)).join(''))}
const where=e=>{const p=place(e.at);return[p.X,p.Y]};
const goTo=e=>{const w=where(e);A.fly(w[0],w[1],Math.max(1500,A.smin()*4))};
// ---- the key behind the "?" button: each sign is drawn with the code that draws it on the map
const shape=(cx,c,f)=>{cx.fillStyle=c;cx.strokeStyle='#10161a';cx.lineWidth=1.6;cx.lineJoin='round';cx.beginPath();f(cx);cx.fill();cx.stroke()};
const dot=(c,r)=>cx=>shape(cx,c,p=>p.arc(20,14,r,0,7));
const KEY=[['Signs',[
  [cx=>helmet(cx,19,16,9,'#4363d8'),'An army, in the color of its town. The dotted line is its way'],
  [cx=>wagon(cx,17,13,0),'A caravan. The point shows where it goes'],
  [cx=>{cross(cx,20,14,9,'#10161a',5);cross(cx,20,14,8,'#ff5a4a')},'A battle'],
  [cx=>{cx.setLineDash([6,5]);line2(cx,'#d9534f',4);cx.setLineDash([]);cross(cx,20,14,6,'#ff6b5e')},'A closed road'],
  [cx=>{cx.strokeStyle='#ffb648';cx.lineWidth=2;cx.beginPath();cx.arc(20,9,9,.15*PI,.85*PI);cx.stroke()},'Hunger'],
  [cx=>{cx.strokeStyle='#9be8ff';cx.lineWidth=2;cx.beginPath();for(let k=0;k<12;k++){const a=k*PI/6,l=k%2?6:13;cx.moveTo(20,14);cx.lineTo(20+Math.cos(a)*l,14+Math.sin(a)*l)}cx.stroke()},'A huge beast'],
  [cx=>{cx.strokeStyle='#ffd98a';cx.lineWidth=3;cx.beginPath();cx.arc(20,14,10,0,7);cx.stroke()},'A new event']]],
 ['Places',[
  [dot('#fff3d6',5),'A town or a city'],
  [dot('#fff0cd',2.6),'A village'],
  [cx=>shape(cx,'#ff9d5c',p=>p.rect(17,11,6,6)),'An inn'],
  [cx=>shape(cx,'#f7dc6f',p=>sacred(p,[20,16])),'A temple'],
  [cx=>shape(cx,'#f7dc6f',p=>sacred(p,[20,16],true)),'A monastery'],
  [cx=>shape(cx,'#9db8ff',p=>p.rect(16,10,8.4,8.4)),'A stronghold of knights, in the color of their order'],
  [cx=>shape(cx,'#c9bda8',p=>{p.moveTo(16,18);p.lineTo(16,9);p.lineTo(19,13);p.lineTo(21.5,11);p.lineTo(24,15);p.lineTo(24,18);p.closePath()}),'A fallen city'],
  [cx=>{shape(cx,'#fff',p=>p.rect(18.6,13,2.8,10));shape(cx,'#7fe6d6',p=>{p.moveTo(12,16);p.arc(15,13,4,2.4,4.9);p.arc(20,9,4.6,3.5,5.9);p.arc(25,13,4,4.5,7);p.closePath()})},'A grove of the Olmiri'],
  [cx=>shape(cx,'#ffc4b4',p=>{p.moveTo(17,22);p.lineTo(17,8);p.lineTo(28,12);p.lineTo(18.6,16);p.lineTo(18.6,22);p.closePath()}),'A clan of the Sorenai']]],
 ['Colors of the held land',[
  [cx=>{band(cx,'#4363d8',0,40)},'One color: the land that one town holds'],
  [cx=>{band(cx,'#4363d8',0,20);band(cx,'#aab9ed',20,20);band(cx,'rgba(12,16,18,.4)',19,2)},'A shade and a faint line: a town protects its neighbor'],
  [cx=>{band(cx,'#4363d8',0,20);band(cx,'#f58231',20,20);band(cx,'#0c1012',19,3)},'A dark line: two different holders'],
  [cx=>{band(cx,'#6b7352',0,20);band(cx,'#2b3044',20,20)},'The darker side of the world: night']]]];
const band=(cx,c,x,w)=>{cx.fillStyle=c;cx.fillRect(x,3,w,22)};
const line2=(cx,c,w)=>{cx.strokeStyle=c;cx.lineWidth=w;cx.beginPath();cx.moveTo(2,14);cx.lineTo(38,14);cx.stroke()};
function helpBox_(){const b=$('helpbox'),d=devicePixelRatio||1;b.innerHTML=KEY.map(([h,rows])=>`<h3>${h}</h3>`+rows.map(([,t])=>`<p><canvas width="${40*d}" height="${28*d}"></canvas><span>${t}</span></p>`).join('')).join('');
 const draws=KEY.flatMap(k=>k[1]);b.querySelectorAll('canvas').forEach((c,i)=>{const cx=c.getContext('2d');cx.scale(d,d);draws[i][0](cx)})}
// ---- the road under the pointer, and the part of a road between two stops
let px=0,py=0;
function roadAt(x,y){const z=A.s/A.smin();for(const r of A.ROADS){if(r.k!='r'&&z<1.7)continue;let l=null;for(const a of r.q){const p=A.proj(...a);if(l&&p[2]>0&&l[2]>0){const dx=p[0]-l[0],dy=p[1]-l[1],t=cl(((x-l[0])*dx+(y-l[1])*dy)/(dx*dx+dy*dy||1),0,1);if(Math.hypot(x-l[0]-dx*t,y-l[1]-dy*t)<8)return r}l=p}}return null}
function parts(r){const stops=[r.a,...r.v,r.b],ix=stops.map((n,i)=>{if(!i)return 0;if(i==stops.length-1)return r.q.length-1;const p=place(n);if(!p)return null;let b=0,bd=1e9;r.q.forEach((q,j)=>{const d=A.km(q,[p.X,p.Y]);if(d<bd)bd=d,b=j});return b});
 return stops.slice(1).map((to,i)=>({r,from:stops[i],to,km:r.s[i],q:r.q.slice(Math.min(ix[i]??0,ix[i+1]??0),Math.max(ix[i]??0,ix[i+1]??r.q.length-1)+1)}))}
function partAt(r){let best,bd=1e9;for(const s of parts(r))for(const q of s.q){const p=A.proj(...q),d=Math.hypot(p[0]-px,p[1]-py);if(p[2]>0&&d<bd)bd=d,best=s}return best||parts(r)[0]}
// ---- cards
let card_=null,cardToday=false,cardHtml='';
const pips=v=>`<span class="pips" role="img" aria-label="${v} of 10">${Array.from({length:10},(_,i)=>`<i${i<v?' class="on"':''}></i>`).join('')}</span>`;
const dl=a=>'<dl>'+a.filter(r=>r[1]).map(r=>`<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('')+'</dl>';
const long=km=>{const v=km/WALK;return(v<10?v.toFixed(1):num(v))+' long days'};
// draws the open card. It shows the time that you view, or today with the switch on top
function draw(fresh){if(!card_)return;const v=view,sw=v!=null&&card_.timed;if(sw&&cardToday)view=null;
 const h=(sw?`<div class="when" role="group" aria-label="Time of this card"><button data-when="0" aria-pressed="${!cardToday}">Year ${num(year(v))}</button><button data-when="1" aria-pressed="${cardToday}">Today</button></div>`:'')+card_.f();
 if(fresh||h!=cardHtml||$('card').hidden){const st=$('card').scrollTop;A.card(h);cardHtml=h;if(!fresh)$('card').scrollTop=st;document.body.classList.add('card');$('card').querySelector('.x').addEventListener('click',clear);wire($('card'))}
 view=v}
function open(f,timed=true){card_={f,timed};cardToday=false;draw(true)}
function clear(x,y){if(x!=null&&x.clientX==null){px=x;py=y}seg=whole=carId=null;sel=null;card_=null;A.redraw()}
const FAITHS=['molpane','rommola','pelmora'];
const pics=p=>p.g?FAITHS.filter(f=>/all three/.test(p.k)||p.k.toLowerCase().includes(f)).map(f=>`sign-${f}.webp`):p.t=='enclave'||p.t=='clan'&&!p.i?[`sign-${p.n.toLowerCase()}.webp`]:p.n=='Rialta'?['foscar.webp']:p.c?.length?p.c.map(c=>c.toLowerCase()+'.webp'):p.i?[p.i.split('/').pop().replace('-symbol.svg','-arms.webp')]:[];
// the coat of arms of a city, the symbol of an order, or the black signs of the clans that live there
const coat=n=>{const p=place(n);return p?pics(p).map(u=>ARMS[u]?`<img class="coat${/shi\.webp$/.test(u)?' ink':''}" src="${ARMS[u]}" alt="">`:'').join(''):''};
const opened=new Set(),isOpen=e=>F.long!=opened.has(e.id);// opened holds the rows that differ from the checkbox
// each place name in the book and in a card gets its arms in front. The short lines of events get none.
// In a card, a name in plain text also becomes a button that goes to the place
function addCoats(root,names){const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,t=>t.parentElement.closest('.c,select,.ev:not(.long),.person,[data-ev]')||!names.test(t.data)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT),found=[];while(walk.nextNode())found.push(walk.currentNode);
 const wrap=(node,name)=>{const s=document.createElement('span');s.className='nb c';s.innerHTML=coat(name);node.replaceWith(s);s.append(node)};
 for(const t of found){const b=t.parentElement;if(b.matches('button')&&b.textContent==t.data){wrap(b,t.data.match(names)[0]);continue}
  const link=root.id=='card'&&!b.closest('h2,button,summary,a'),bits=t.data.split(names).map((x,i)=>{if(!(i%2))return document.createTextNode(x);if(!link)return document.createTextNode(x);const a=document.createElement('button');a.className='a';a.dataset.link=a.textContent=x;return a});
  t.replaceWith(...bits);bits.forEach((x,i)=>i%2&&wrap(x,x.textContent))}}
const flyTo=n=>{const p=place(n);if(p)A.fly(p.X,p.Y,Math.max(1800,A.smin()*4))};
function watchCoats(){const names=new RegExp('\\b('+[...A.PLACES.map(p=>p.n),'Ripel'].sort((a,b)=>b.length-a.length).join('|')+')\\b');
 for(const id of['side','card']){const el=$(id);new MutationObserver(()=>addCoats(el,names)).observe(el,{childList:true,subtree:true});addCoats(el,names)}
 $('card').addEventListener('click',e=>{const b=e.target.closest('[data-link]');if(b){placeCard(b.dataset.link);flyTo(b.dataset.link)}})}
function named_(text,e){const who={};for(const i of e.who)who[P[i].name]=i;const names=[...new Set([...A.PLACES.map(p=>p.n),'Ripel','Issurit',...Object.keys(who)])].sort((a,b)=>b.length-a.length);
 return esc(text).replace(new RegExp('\\b('+names.join('|')+')\\b','g'),n=>`<span class="nb"><button class="a" ${n=='Issurit'?'data-beast="1"':n in who?`data-person="${who[n]}"`:`data-place="${n}"`}>${n}</button></span>`)}
const evRow=e=>{const o=isOpen(e);return`<div class="ev${e.g?' big':''}${o?' long':''}${e.t>LAST&&view==null?' new':''}${e.id==sel?' on':''}"><time title="${fmt(e.t,false)}">${num(year(e.t))}</time><span>${named_(o?body(e):head(e),e)}</span><button data-more="${e.id}" aria-expanded="${o}" aria-label="Long line" title="Long line">${o?'▴':'▾'}</button><button data-ev="${e.id}" aria-label="Go to the event" title="Go to the event">→</button></div>`};
const link=e=>`<button class="a" data-ev="${e.id}">${esc(head(e))}</button>`;
function showEv(id,go){const e=byId[id];if(go){view=now()-e.t<(e.dur||1)?null:e.t+.05;goTo(e)}seg=whole=carId=null;sel=id;
 open(()=>`<h2>${esc(head(e))}</h2><p class="kind">${fmt(e.t,false)} · ${esc(label(e.at))} · ${KINDS[e.k]}</p><p>${named_(body(e),e)}</p>`+dl([['Because of',e.c.map(c=>byId[c]?link(byId[c]):esc(c)).join('<br>')],['Led to',E.filter(x=>x.t<=now()&&x.c.includes(id)).map(link).join('<br>')],['People',e.who.map(pid).join(', ')],['Armies',ARMIES.filter(a=>a.evs.includes(id)).map(a=>`${a.town}, ${num(a.size)}`).join('<br>')]]));if(go)refresh()}
const stat=(n,i)=>{let h=i*7+3;for(const c of n)h=(h*31+c.charCodeAt())%97;return 2+h%8};
let statsOpen=false;
function placeCard(n){const p=place(n);if(!p)return;seg=whole=carId=null;sel=null;open(()=>{const s=nameOf(p.n),o=owner()[p.n],y=year(T());let gov=GOV[p.n];for(const e of past())if(e.gov?.[p.n])gov=e.gov[p.n];
 const ruler=HEADED.includes(gov)&&Object.values(P).filter(q=>q.lives_in==p.n&&/^(duke|count|lord|mayor|rules|king)/i.test(q.role||'')&&q.born<=y&&y-q.born<90&&(q.from||0)<=y).sort((a,b)=>b.born-a.born)[0];
 return`<h2>${esc(label(p.n))}</h2><p class="kind">${esc(p.k)}</p><p>${esc(p.l[2])}</p>`+dl([['Government',gov?gov+(ruler?'<br>'+pid(ruler.id):''):''],['Protected by',PROTECTOR[p.n]||''],['Held by',o&&o!=p.n?esc(o):'']])
 +`<details${statsOpen?' open':''}><summary>Stats</summary>`+dl(['Trust in neighbors','Welcome to strangers','Defense','War training','Fame','Loyalty to the ruler','Hope'].map((k,i)=>[k,pips(stat(p.n,i))]))+'</details>'
 +(p.n=='Valmor'?`<h3>In the street (close view)</h3><p>You see a brick maker, a carter, a child with a goat.</p><p><button data-follow-street>Follow the carter</button></p><div id="pw"></div>`:'')
 +`<h3>Here</h3>`+(past().filter(e=>e.at==p.n||e.at==s).reverse().map(e=>evRow(e)).join('')||'<p>Nothing yet.</p>')+`<p><a href="https://chypriote.github.io/ordaren/wiki/pages/${p.n.toLowerCase()}.html" target="_blank" rel="noopener">Open in the wiki</a></p>`})}
function personCard(i){const p=P[i];if(!p)return;seg=whole=carId=null;sel=null;open(()=>{const f=follow.includes(i),y=year(T()),mine=past().filter(e=>e.who.map(String).includes(String(i))).reverse();
 return`<div class="who">${coat(p.lives_in)}<div><h2>${esc(p.name)}</h2><p class="kind">${esc(p.role||'')} · ${p.people}${p.born<=y?', '+(y-p.born)+' years old':''}</p></div></div><p><button data-toggle="${i}" aria-pressed="${f}">${f?'✓ Followed':'Follow'}</button> <button data-goto="${esc(p.lives_in)}">Show on the map</button></p>`+dl([['Lives in',`<button class="a" data-place="${esc(p.lives_in)}">${esc(label(p.lives_in))}</button>`],['From',esc(p.comes_from||'')],['Faith',esc(p.faith||'None')],['Sword',esc(p.sword||'')],['Ambition',pips(+p.ambition)],['Courage',pips(+p.courage)],['Loyalty',pips(+p.loyalty)],['Cleverness',pips(+p.cleverness)],['Strength',pips(+p.strength)],['Hates',esc(P[p.hates]?.name||(isNaN(parseInt(p.hates))?p.hates:'')||'')],['Promised',esc(p.promised||'')],['Secret',esc(p.secret||'')]])+'<h3>Life</h3>'+(mine.map(e=>evRow(e)).join('')||'<p>Nothing that history remembers yet.</p>')})}
function roadCard(r){const s=partAt(r);seg=s;whole=null;carId=null;sel=null;open(()=>{const shut=past().find(e=>e.closed&&e.closed==r.n&&run(e)),all=whole?A.ROADS.filter(q=>q.n&&q.n==r.n||q==r):[];
 return`<h2>${esc(r.n||'Path')}</h2><p class="kind">${whole?'The whole road':esc(s.from)+' to '+esc(s.to)}</p>`+(shut?`<p style="color:#ff9c92"><b>Closed.</b> ${link(shut)}</p>`:'')
 +(whole?dl(all.flatMap(q=>parts(q).map(x=>[esc(x.from+' to '+x.to),num(x.km)+' km, '+long(x.km)]))):dl([['Length',num(s.km)+' km'],['On foot',long(s.km)],['Guarded by',r.o||'nobody']]))
 +`<p><button class="a" data-whole="${whole?0:1}">${whole?'Only this part':'See the whole road'}</button></p><p class="kind">A long day is 96 hours. A walker comes 120 km in one.</p>`})}
function armyCard(i){const m=ARMIES[i];seg=whole=carId=null;sel=null;open(()=>{const r=route(m.from,m.to),km=armyKm(m),to=(m.max??r.len-(m.stop||0))-km,there=T()>=m.t0&&T()<m.t1;
 return`<h2>Army of ${esc(m.town)}</h2><p class="kind">${there?esc(m.goal):'not in the field at this time'}</p>`+dl([['Fights for',esc(m.side)],['Fighters',num(m.size)],['Left',fmt(m.t0,false)],['Way to go',there&&to>1?num(to)+' km, '+(to/ARMY).toFixed(1)+' long days':there?'arrived':'']])+`<p>${link(byId[m.evs[0]])}</p>`})}
function carCard(i){seg=whole=null;sel=null;carId=i;open(()=>{const v=caravan(i);return`<h2>Caravan</h2><p class="kind">${esc(v.from)} to ${esc(v.to)}</p>`+dl([['Carries',v.cargo],['Carts','12'],['Way to go',num(v.left)+' km, '+long(v.left)]])})}
function show(o){if(o.ev)showEv(o.ev.id);else if(o.p)placeCard(o.p.n);else if(o.road)roadCard(o.road);else if(o.beast)beastCard();else if(o.army!=null)armyCard(o.army);else if(o.caravan!=null)carCard(o.caravan);else{card_=null;return false}A.redraw();return true}
// ---- the book
const F={place:'',who:'',kind:'',small:false,long:false};let tab='chronicle',bookOpen=true,width=380,sideHtml='';
function chronicle(){const list=past().filter(e=>(F.small||e.g||F.place||F.who)&&(!F.place||e.at==F.place)&&(!F.who||e.who.map(String).includes(F.who))&&(!F.kind||e.k==F.kind)).reverse();
 const opt=(v,l,c)=>`<option value="${v}"${v==c?' selected':''}>${esc(l)}</option>`,who=[...new Set(E.filter(e=>e.t<=now()).flatMap(e=>e.who.map(String)))];
 return`<div class="filters"><select data-f="place" aria-label="Place">${opt('','All places',F.place)}${[...new Set(E.filter(e=>e.t<=now()).map(e=>e.at))].sort().map(p=>opt(p,p,F.place)).join('')}</select><select data-f="who" aria-label="Person">${opt('','All people',F.who)}${who.map(i=>opt(i,P[i].name,F.who)).join('')}</select><select data-f="kind" aria-label="Kind">${opt('','All kinds',F.kind)}${Object.entries(KINDS).map(([k,l])=>opt(k,l,F.kind)).join('')}</select></div><div class="checks"><label><input type="checkbox" data-check="small" ${F.small?'checked':''}> Small events</label><label><input type="checkbox" data-check="long" ${F.long?'checked':''}> Long lines</label></div>`+(list.map(e=>evRow(e)).join('')||'<p>No event.</p>')}
function since(){const n=E.filter(e=>e.t>LAST&&e.t<=now()),big=n.filter(e=>e.g),mine=n.filter(e=>e.who.some(w=>follow.includes(String(w))));
 return`<div class="since"><b>Since your last visit</b>, ${Math.round((now()-LAST)/100)} years ago there<br>${big.length} great events, ${n.length-big.length} small, ${mine.length} about people you follow.</div>`}
const following=()=>`<p class="kind">People on your list.</p>`+follow.map(i=>{const p=P[i],last=past().filter(e=>e.who.map(String).includes(i)).pop();return`<button class="person" data-person="${i}"><span><b>${esc(p.name)}</b><small>${esc(p.role)} · in ${esc(label(p.lives_in))}</small><small>${last?esc(head(last)):'A quiet life so far.'}</small></span>${coat(p.lives_in)}</button>`}).join('');
const STORIES=[['How Rialta fell','rialta'],['The store of Durrive','store'],['Glass before the walls','issurit']];
const stories=()=>`<p class="kind">Claude writes these when you ask, from the events only.</p>`+STORIES.map(([t,e])=>`<button class="person" data-story="${e}"><b>${t}</b><small>${fmt(byId[e].t,false)}</small></button>`).join('');
const vol={'Main':60,'Music':50,'World sounds':70};let sound=false;
const speaker=()=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${sound?'<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>':'<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`;
function soundBox_(){const b=$('soundbox');b.innerHTML=soundBox();wire(b);$('sound').innerHTML=speaker()}
const soundBox=()=>`<div class="vol"><p><button data-sound aria-pressed="${sound}" aria-label="Sound" title="${sound?'Sound on':'Sound off'}">${speaker()}</button> <span class="kind">No sound in this test.</span></p>`+Object.entries(vol).map(([k,v])=>`<label>${k}<input type="range" value="${v}" data-vol="${k}"></label>`).join('')+'</div>';
const TABS={chronicle:['Chronicle',chronicle],following:['Following',following],stories:['Stories',stories]};
function book(){const h=`<div class="tabs">${Object.entries(TABS).map(([k,[l]])=>`<button data-tab="${k}" aria-pressed="${tab==k}">${l}</button>`).join('')}</div>`+(tab=='chronicle'&&view==null?since():'')+TABS[tab][1]();
 if(h==sideHtml||$('side').contains(document.activeElement)&&document.activeElement.matches('select,input[type=range]'))return;const s=$('side'),st=s.scrollTop;s.innerHTML=sideHtml=h;s.scrollTop=st;wire(s)}
// the width of the book, and open or closed
function layout(){width=cl(width,300,Math.max(300,innerWidth-420));document.documentElement.style.setProperty('--right',(bookOpen?width:0)+'px');$('side').hidden=$('grip').hidden=!bookOpen;const b=$('book');b.textContent=bookOpen?'›':'‹';b.setAttribute('aria-label',bookOpen?'Close the book':'Open the book');b.setAttribute('aria-expanded',bookOpen);A.size();drawLine();try{localStorage.ordarenBook=JSON.stringify([bookOpen,width])}catch(e){}}
// ---- notices at the side
let notes=[];
function note(e,stay){notes=notes.filter(n=>n.e!=e);notes.unshift({e,until:stay?Infinity:performance.now()+20000});notes=notes.slice(0,5);drawNotes()}
function drawNotes(){$('notes').innerHTML=notes.map((n,i)=>`<div class="note" style="--c:${n.e.battle?'#ff5a4a':n.e.closed?'#d9534f':n.e.g?'#ffd98a':'#8cc3c9'}"><button class="go" data-note="${i}">${n.e.closed?'Road closed. ':''}${esc(n.e.s)}</button><button data-drop="${i}" aria-label="Dismiss">×</button></div>`).join('');
 for(const b of $('notes').querySelectorAll('[data-note]'))b.onclick=()=>{const n=notes.splice(+b.dataset.note,1)[0];drawNotes();showEv(n.e.id,true)};
 for(const b of $('notes').querySelectorAll('[data-drop]'))b.onclick=()=>{notes.splice(+b.dataset.drop,1);drawNotes()}}
// ---- the timeline. The chosen day has the most room, and the scale gets tighter the further you go from it
const K=8;let focus=null/* null = the chosen time */,held=null,anim=0;
const center=()=>held??focus??T();
function scale(){const c=$('line'),f=center(),W=c.clientWidth-16,u=t=>Math.asinh((t-f)/K),u0=u(START),span=u(now())-u0;return{x:t=>8+(u(t)-u0)/span*W,t:x=>cl(f+K*Math.sinh((x-8)/W*span+u0),START,now()),W}}
function drawLine(){const c=$('line'),w=c.clientWidth,h=c.clientHeight,d=devicePixelRatio||1;if(!w)return;if(c.width!=w*d){c.width=w*d;c.height=h*d}const g=c.getContext('2d'),s=scale(),end=now(),t=T();g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
 g.fillStyle='#3b474c';g.fillRect(8,22,s.W,4);g.fillStyle='#ffd98a';g.fillRect(8,22,s.x(t)-8,4);
 // ticks: days near the chosen day, then halves and years further away
 const used=[];g.textAlign='center';g.font='13px "Alegreya Sans",system-ui';
 for(const[step,text,tall]of[[500,v=>num(year(v)),11],[100,v=>num(year(v)),9],[50,v=>'2nd half',7],[10,v=>'day '+(v%50+1),6],[1,v=>'day '+(v%50+1),4]])for(let v=Math.ceil((START-(step==500?400:0))/step)*step+(step==500?400:0);v<=end;v+=step){if(v<START)continue;const x=s.x(v);if(Math.abs(s.x(v+step)-x)<7&&Math.abs(x-s.x(v-step))<7)continue;g.fillStyle='#a9aea6';g.fillRect(x,28,1,tall);if(!used.some(u=>Math.abs(u-x)<52)&&x>20&&x<w-20){g.fillText(text(v),x,52);used.push(x)}}
 for(const e of E)if(e.g&&e.t<=end){const big=e==over_;g.fillStyle=big?'#fff6df':'#ffd98a';g.fillRect(s.x(e.t)-(big?3:1.5),big?4:8,big?6:3,big?17:11)}
 g.beginPath();g.arc(s.x(t),24,8,0,7);g.fillStyle='#fff6df';g.fill();g.strokeStyle='#10161a';g.lineWidth=2;g.stroke();
 c.setAttribute('aria-valuetext',fmt(t))}
function setView(t){view=t==null||t>=now()-.05?null:Math.max(START,t);if(view==null)playing=0;refresh()}
// after a move the scale slides so that the new day gets the room
function settle(from){cancelAnimationFrame(anim);held=null;const t0=performance.now(),step=n=>{const u=cl((n-t0)/350,0,1);focus=u<1?from+(T()-from)*u*u*(3-2*u):null;drawLine();if(u<1)anim=requestAnimationFrame(step)};anim=requestAnimationFrame(step)}
let over_=null;
function timeControls(){const c=$('line'),menu=$('parts');
 // the four parts of the shown long day; a part that did not come yet cannot be chosen
 menu.onbeforetoggle=e=>{if(e.newState!='open')return;const day=Math.floor(T()),at_=Math.floor(T()%1*4),r=$('part').getBoundingClientRect();menu.style.left=cl(r.left+r.width/2-80,6,innerWidth-166)+'px';menu.style.bottom=innerHeight-r.top+6+'px';
  menu.innerHTML=['Morning','Afternoon','Evening','Deep night'].map((n,i)=>`<button data-part="${i}" aria-pressed="${i==at_}"${day+i/4>now()?' disabled':''}>${PARTS[i]} ${n}</button>`).join('');
  for(const b of menu.children)b.onclick=()=>{const from=center();menu.hidePopover();setView(day+(+b.dataset.part+.5)/4);settle(from)}};let drag=false,wheel=null,timer=0;
 const markAt=e=>{const r=c.getBoundingClientRect(),x=e.clientX-r.left,s=scale();if(e.clientY-r.top>=21)return null;let m=null,d=7;for(const v of E)if(v.g&&v.t<=now()&&Math.abs(s.x(v.t)-x)<d)d=Math.abs(s.x(v.t)-x),m=v;return m};
 const point=m=>{if(m==over_)return;over_=m;c.style.cursor=m?'pointer':'';const t=$('tip');t.hidden=!m;if(m){const r=c.getBoundingClientRect();t.textContent=num(year(m.t))+' · '+head(m);t.style.left=cl(r.left+scale().x(m.t),t.offsetWidth/2+6,innerWidth-t.offsetWidth/2-6)+'px';t.style.top=r.top-t.offsetHeight-4+'px'}drawLine()};
 c.addEventListener('pointerleave',()=>point(null));
 const pick=e=>{const s=scale();setView(s.t(e.clientX-c.getBoundingClientRect().left))};
 c.addEventListener('pointerdown',e=>{cancelAnimationFrame(anim);const m=markAt(e);if(m){const from=center();focus=null;point(null);showEv(m.id,true);settle(from);return}held=center();drag=true;c.setPointerCapture(e.pointerId);pick(e)});
 c.addEventListener('pointermove',e=>{if(drag)pick(e);else point(markAt(e))});
 const up=()=>{if(!drag)return;drag=false;settle(held)};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
 // the wheel starts with one day for each notch, and the steps grow as you go away
 c.addEventListener('wheel',e=>{e.preventDefault();cancelAnimationFrame(anim);if(!wheel){wheel={from:T()};held=center()}const dir=Math.sign(e.deltaY||e.deltaX);setView(T()+dir*Math.max(1,Math.abs(T()-wheel.from)/6));clearTimeout(timer);timer=setTimeout(()=>{const h=held;wheel=null;settle(h)},500)},{passive:false});
 const day=d=>{const from=center();setView(T()+d);focus=null;settle(from)};
 c.addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();day(d*(e.shiftKey?10:1))}});
 $('back').onclick=()=>day(-1);$('fwd').onclick=()=>day(1);$('today').onclick=()=>{const from=center();setView(null);settle(from)};
 $('play').onclick=()=>{playing^=1;refresh()};$('speed').onchange=e=>speed=+e.target.value}
let dateHtml,shown;
function refresh(){const past_=view!=null;$('label').textContent=`Alternate timeline, year ${num(year(T()))}. Not a fact of the wiki.`;const d=fmt(T(),false)+`<button id="part" popovertarget="parts" title="Time of day">${PARTS[Math.floor(T()%1*4)]}</button>`;if(d!=dateHtml)$('date').innerHTML=dateHtml=d;$('play').style.visibility=$('speed').style.visibility=past_?'':'hidden';$('today').setAttribute('aria-pressed',!past_);if(playing!=shown){shown=playing;$('play').innerHTML=playing?STOP:PLAY;$('play').title=$('play').ariaLabel=playing?'Stop':'Play'}drawLine();book();draw();A.redraw()}
function layers(){$('layers').innerHTML=Object.entries(LAYERS).map(([k,[l,c]])=>`<button data-layer="${k}" aria-pressed="${!!on[k]}"><i style="background:${c}"></i>${l}</button>`).join('');for(const b of $('layers').querySelectorAll('button'))b.onclick=()=>{on[b.dataset.layer]^=1;layers();A.redraw()}}
function wire(root){const q=(s,f,ev_='onclick')=>{for(const b of root.querySelectorAll(s))b[ev_]=e=>f(b,e)};
 q('[data-ev]',(b,e)=>{e.stopPropagation();const from=center();showEv(b.dataset.ev,true);settle(from)});
 q('[data-person]',b=>{personCard(b.dataset.person);flyTo(P[b.dataset.person].lives_in)});q('[data-place]',b=>{placeCard(b.dataset.place);flyTo(b.dataset.place)});
 q('[data-beast]',()=>{beastCard();const v=issurit();A.fly(v.q[0],v.q[1],Math.max(1800,A.smin()*4))});
 q('[data-more]',b=>{const i=b.dataset.more;opened.has(i)?opened.delete(i):opened.add(i);refresh()});
 q('[data-goto]',b=>{const p=place(b.dataset.goto);if(p)A.fly(p.X,p.Y,1800)});
 q('[data-toggle]',b=>{const i=b.dataset.toggle;follow=follow.includes(i)?follow.filter(f=>f!=i):[...follow,i];refresh()});
 q('[data-follow-street]',()=>{$('pw').innerHTML='<p><input type="password" placeholder="Password" aria-label="Password"> <button>OK</button></p><p class="kind">Asked one time. In this test, any word works.</p>';$('pw').querySelector('button').onclick=()=>{P.orsa=P.orsa||born('orsa','Derisi','man',1040,'Valmor','carter',[5,4,6,7,6]);if(!follow.includes('orsa'))follow.push('orsa');personCard('orsa');book()}});
 for(const d of root.querySelectorAll('details'))d.ontoggle=()=>statsOpen=d.open;
 q('[data-when]',b=>{cardToday=b.dataset.when=='1';draw()});
 q('[data-whole]',b=>{whole=b.dataset.whole=='1'?seg.r:null;draw();A.redraw()});
 q('[data-tab]',b=>{tab=b.dataset.tab;book()});
 q('[data-story]',b=>{const e=byId[b.dataset.story],title=b.querySelector('b').textContent;seg=whole=carId=null;open(()=>`<h2>${title}</h2><p class="kind">A story, ${fmt(e.t,false)}</p><p>The story text stands here. It is a text file, and it invents nothing.</p><p>${link(e)}</p>`,false)});
 q('[data-sound]',()=>{sound=!sound;soundBox_()});q('[data-vol]',b=>vol[b.dataset.vol]=b.value,'oninput');
 q('[data-f]',b=>{F[b.dataset.f]=b.value;b.blur();book()},'onchange');q('[data-check]',b=>{F[b.dataset.check]=b.checked;if(b.dataset.check=='long')opened.clear();refresh()},'onchange')}
// ---- the clock of the page
let told=new Set(E.filter(e=>e.t<=NOW0).map(e=>e.id)),tick=0,was=null;
function beat(){tick++;
 if(view!=null&&playing){view+=.25*speed/DAY;if(view>=now()-.05){view=null;playing=0}}
 // a notice for each new event today, and for each event that the play passes
 const t=T();for(const e of E)if(e.t<=now()&&!told.has(e.id)){told.add(e.id);if(view==null){note(e);blink.push({e,until:performance.now()+12000})}}
 if(playing&&was!=null)for(const e of E)if(e.t>was&&e.t<=t){note(e);blink.push({e,until:performance.now()+6000})}was=t;
 const n=notes.length;notes=notes.filter(x=>performance.now()<x.until);if(n!=notes.length)drawNotes();
 if(tick%(playing?2:8)==0&&!$('pw')?.firstChild)refresh();
 blink=blink.filter(b=>performance.now()<b.until);A.redraw()}
function init(api){A=api;PL=Object.fromEntries(A.PLACES.map(p=>[p.n,p]));graph();
 seats=A.PLACES.filter(p=>['farm','stilt','shore','town','mine'].includes(p.t));
 land=A.VILLAGES.filter(v=>[1,2,4,5,8].includes(v[2])).map(v=>{let b,bd=450;for(const s of seats){const d=A.km(v,[s.X,s.Y]);if(d<bd)bd=d,b=s}return b&&[v,b.n]}).filter(Boolean);
 [...A.PLACES].sort((a,b)=>a.X-b.X).forEach((s,i)=>arms[s.n]=`hsl(${Math.round(i*137.5)%360},62%,55%)`);
 fillGrid();colorLands();
 try{[bookOpen,width]=JSON.parse(localStorage.ordarenBook)}catch(e){}
 layers();timeControls();soundBox_();watchCoats();
 helpBox_();
 for(const[id,other]of[['sound','help'],['help','sound']])$(id).onclick=()=>{const b=$(id+'box');b.hidden=!b.hidden;$(id).setAttribute('aria-expanded',!b.hidden);$(other+'box').hidden=true;$(other).setAttribute('aria-expanded',false)};
 $('book').onclick=()=>{bookOpen=!bookOpen;layout()};
 const grip=$('grip');grip.onpointerdown=e=>{grip.setPointerCapture(e.pointerId);grip.onpointermove=m=>{width=innerWidth-m.clientX;layout()};grip.onpointerup=()=>grip.onpointermove=null};
 addEventListener('resize',layout);
 $('lab').addEventListener('pointermove',e=>{const r=e.buttons?null:roadAt(e.clientX,e.clientY);if(r!=hover){hover=r;A.redraw()}});
 $('history').onchange=e=>{e.target.selectedIndex=0;const b=$('msg');b.hidden=false;b.textContent='An ended history opens in the same page. Not in this test.';setTimeout(()=>b.hidden=true,4000)};
 // globe.js is still starting here
 queueMicrotask(()=>{layout();refresh();for(const e of past().filter(run))if(e.battle||e.closed)note(e,true);setInterval(beat,250)})}
// only the road under the pointer and the chosen road have a name
const named=r=>r==hover||seg&&r==seg.r||whole&&r.n==whole.n;
return{init,under,over,show,clear,sacred,named}
})();
