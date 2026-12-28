// PROTOTYPE, throwaway (issue 177). Every event, number and story below is invented.
const LIVE=(()=>{
const $=i=>document.getElementById(i),D=Math.PI/180,PI=Math.PI,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),esc=s=>String(s).replace(/[&<>"]/g,m=>'&#'+m.charCodeAt()+';'),num=n=>Math.round(n).toLocaleString('en-US');
// ---- time. T counts long days; 0 is the first day of the year 1,041. One long day is 302 s, so one year is 8.4 hours.
const DAY=302,at=(y,h,d)=>(y-1041)*100+(h-1)*50+d,START=at(1041,2,0),NOW0=at(1068,1,12)+.4,T0=performance.now(),LAST=NOW0-572;
const now=()=>NOW0+(performance.now()-T0)/1000/DAY;
let view=null/* null = today */,playing=0,speed=1,tick=0;
const T=()=>view==null?now():view;
const year=t=>1041+Math.floor(t/100),fmt=(t,part=true)=>{const y=Math.floor(t/100),r=t-y*100;return`year ${num(1041+y)}, ${r<50?'first':'second'} half, long day ${Math.floor(r%50)+1}`+(part?', '+['morning','afternoon','evening','deep night'][Math.floor(t%1*4)]:'')};
// ---- events. k: kind, g: great, at: place or route, c: causes (events or a pressure), who: people
const KINDS={ruler:'Rulers',war:'War',rise:'People rise',order:'Orders',faith:'Faith',magic:'Magic',land:'Land and hunger',road:'Roads and news',people:'Clans and groves',beast:'Huge beasts'};
const E=[];const ev=(id,t,k,g,at_,text,o={})=>E.push({id,t,k,g,at:at_,text,c:[],who:[],...o});
ev('mill',at(1042,1,8),'rise',0,'Campouvre','The farmers of Campouvre burn a mill, because the miller takes too much, and nobody builds it again.',{c:['an old quarrel']});
ev('fields',at(1043,2,20),'war',1,'Narmay','Lariona of Coflens attacks Narmay for the river fields, and her army goes home before the harvest without them.',{c:['soldiers without pay'],who:[3,4],route:['Coflens','Narmay'],size:1100,dur:30});
ev('harvest',at(1045,1,45),'land',1,'Bandur','Two bad harvests empty the stores around Bandur, and grain costs three times more until the third harvest.',{c:['tired soil'],hunger:['Bandur','Zommar','Mezzau','Galzot','Durrive','Vauquet'],dur:220});
ev('store',at(1046,1,30),'rise',0,'Durrive','The farmers of Durrive stand before the full store without weapons, the guards put down their spears, and the council opens it.',{c:['harvest']});
ev('rock',at(1047,2,5),'road',0,'Donselva','A rock fall closes the Rancasson road, and caravans go round for 40 long days.',{c:['the ground shakes'],closed:'Rancasson',dur:40});
ev('pay',at(1048,1,3),'order',0,'Nocant','The orders in the west cannot pay their road guards, and two inns on the road to Nocant close.',{c:['less money from the toll']});
ev('walk',at(1050,2,1),'faith',0,'Valmor','People from the far face walk to the front face to pray to the giant, and many stay in Valmor.',{c:['harvest']});
ev('rialta',at(1051,1,22),'war',1,'Rialta','Vidisa of Ferrun takes Rialta and its ore in a surprise attack, and the duke of Foscar swears to take it back.',{c:['an old quarrel'],who:[1,2],route:['Ferrun','Rialta'],size:900,dur:14,own:{Rialta:'Ferrun'}});
ev('guard',at(1052,2,11),'order',0,'Foscar','Foscar pays Severast to guard the road to Rialta, so Ferrun sends its ore by a longer way.',{c:['rialta'],who:[2]});
ev('count',at(1054,1,40),'ruler',1,'Valmor','Livero of Valmor dies, and the second child, Orsante, takes the seat, because the traders want it.',{c:['the death of a ruler'],who:[5,'orsante']});
ev('wed',at(1055,2,30),'ruler',0,'Campouvre','Odline of Campouvre marries into Valmor, so two seats share one heir.',{c:['count'],who:['odline','orsante']});
ev('maigel',at(1056,1,17),'war',1,'Maigel','Odline of Campouvre takes Maigel for its fields, and calls the town Ripel.',{c:['harvest','an old quarrel'],who:['odline'],route:['Campouvre','Maigel'],size:2000,dur:25,own:{Maigel:'Campouvre'},name:{Maigel:'Ripel'}});
ev('school',at(1058,2,44),'magic',0,'Bevvig','An open school of magic starts at Bevvig, and two students go through all five flows.',{c:['old books of the wizards']});
ev('wedding',at(1060,1,9),'ruler',0,'Coflens','Bedora of Coflens and Aldegonda of Narmay marry their children, and the war for the fields ends.',{c:['fields'],who:['bedora','aldegonda']});
ev('oldsong',at(1061,2,2),'people',0,'Tornasel','A grass fire reaches Tornasel, and the Olmiri cut a new burnt strip around the grove.',{c:['a dry season']});
ev('issurit',at(1062,1,36),'beast',1,'Torlamp','Issurit walks toward Torlamp, because the stack of the order grew too large, and it stops 30 km from the walls.',{c:['too many stones in one place'],beast:['Issurit','Torlamp'],closed:'Secorshon',dur:160});
ev('toll',at(1062,2,14),'road',0,'Foscar','The caravans go round Secorshon, and Foscar loses half of its toll.',{c:['issurit']});
ev('hunt',at(1064,1,25),'people',0,'Nunosemi','Slave hunters find a water tank of the Sorenai near Nunosemi, and the clan leaves in one night.',{c:['fewer stones, so more miners are needed']});
ev('letter',at(1065,2,7),'road',0,'Selmarc','A letter of peace from Selmarc arrives after the battle, and 300 people die for nothing.',{c:['rialta']});
ev('salt',at(1066,1,33),'faith',0,'Zommar','A sickness comes with western pilgrims, and the traders of Zommar close their doors to them.',{c:['walk']});
ev('king',at(1066,2,20),'ruler',1,'Campouvre','Estvar of Campouvre calls himself king of the east fields, and Vauquet and Durrive refuse.',{c:['maigel','wed'],who:['estvar']});
ev('gather',at(1067,2,35),'war',0,'Vauquet','Vauquet calls its villages to arms against the new king, and waits for the harvest to end.',{c:['king']});
ev('rafts',at(1067,2,48),'road',0,'Bostre','The raft crews of Bostre ask a double price, because the war takes their sons.',{c:['gather']});
ev('siege',at(1068,1,4),'war',1,'Campouvre','The army of Vauquet marches on Campouvre to end the new kingdom.',{c:['king','gather'],who:['estvar'],route:['Vauquet','Campouvre'],size:3000,dur:30});
ev('out',at(1068,1,9),'war',0,'Maigel','The army of Maigel leaves to fight the army of Vauquet, because its lord owes Campouvre.',{c:['siege','maigel'],route:['Maigel','Campouvre'],size:800,dur:6});
// written ahead: the page hides these until their time comes
const soon=s=>NOW0+s/DAY;
ev('camp',soon(12),'war',0,'Campouvre','The army of Vauquet sets camp one day from Campouvre.',{c:['siege']});
ev('fire',soon(50),'land',0,'Luscet','A store burns at Luscet, and the town buys grain from its neighbors.',{c:['a dry season']});
ev('battle',soon(100),'war',1,'Campouvre','Estvar of Campouvre meets the army of Vauquet at dawn, loses, and goes back behind the walls.',{c:['camp','siege'],who:['estvar'],battle:1,dur:1.5});
ev('flee',soon(170),'ruler',0,'Campouvre','Estvar flees to Catrovie, and the council of Campouvre opens the gates.',{c:['battle'],who:['estvar'],own:{Maigel:'Maigel'}});
ev('old',soon(240),'road',0,'Ripel','The people of Ripel take the old name Maigel again.',{c:['flee'],name:{Maigel:'Maigel'}});
const byId=Object.fromEntries(E.map(e=>[e.id,e]));
const past=()=>{const t=T();return E.filter(e=>e.t<=t)},run=e=>{const t=T();return t>=e.t&&t<e.t+(e.dur||1)};
// ---- people: the rulers of today from the wiki, and a few invented heirs
const born=(id,name,w,b,seat,role,stats,extra={})=>({id,name,woman_or_man:w,born:b,people:'Ondavan',lives_in:seat,comes_from:seat,role,ambition:stats[0],courage:stats[1],loyalty:stats[2],cleverness:stats[3],strength:stats[4],faith:'None',...extra});
const P={};for(const p of PEOPLE)P[p.id]={...p,born:+p.born};
P.orsante=born('orsante','Orsante','man',1026,'Valmor','count of Valmor',[7,5,4,6,5],{hates:'the duke of Ferrun'});
P.odline=born('odline','Odline','woman',1027,'Campouvre','lady of Campouvre',[9,6,3,7,4],{promised:'To give her child the seat of Valmor',secret:'She bought two votes of the council of Vauquet.'});
P.estvar=born('estvar','Estvar','man',1035,'Campouvre','king of the east fields (says he)',[9,8,4,3,6],{sword:'yes, living',hates:'the council of Bevvig'});
P.bedora=born('bedora','Bedora','woman',1019,'Coflens','duke of Coflens',[3,4,7,6,4]);
P.aldegonda=born('aldegonda','Aldegonda','woman',1021,'Narmay','duke of Narmay',[4,5,6,7,4]);
P.lavina=born('lavina','Lavina','woman',1041,'Valmor','brick maker',[4,6,7,5,5],{faith:'Rommola'});
let follow=['estvar','lavina'],open=null/* id of the followed ordinary person */;
const pid=i=>P[i]?`<button class="a" data-person="${i}">${esc(P[i].name)}</button>`:'';
// ---- places
let A,PL,arms={};const place=n=>PL[n]||PL[{Ripel:'Maigel'}[n]];
const nameOf=n=>{let v=n;for(const e of past())if(e.name&&e.name[n])v=e.name[n];return v};
const nameNow=n=>{let v=n;for(const e of E.filter(e=>e.t<=now()))if(e.name&&e.name[n])v=e.name[n];return v};
const label=n=>nameOf(n)+(view!=null&&nameOf(n)!=nameNow(n)?` (now ${nameNow(n)})`:'');
const owner=()=>{const o={};for(const e of past())Object.assign(o,e.own);return o};
// ---- roads as a graph, for armies and caravans
let G=null;const key=q=>q[0].toFixed(3)+','+q[1].toFixed(3),routes={};
function graph(){G=new Map();for(const r of A.ROADS)for(let i=1;i<r.q.length;i++){const a=r.q[i-1],b=r.q[i],ka=key(a),kb=key(b),d=A.km(a,b);for(const[k,p,o]of[[ka,a,kb],[kb,b,ka]]){if(!G.has(k))G.set(k,{p,n:[]});G.get(k).n.push([o,d])}}}
const near=q=>{let b,bd=1e9;for(const[k,v]of G){const d=A.km(q,v.p);if(d<bd)bd=d,b=k}return b};
function route(a,b){const id=a+'>'+b;if(routes[id])return routes[id];const pa=place(a),pb=place(b),s=near([pa.X,pa.Y]),t=near([pb.X,pb.Y]),d=new Map([[s,0]]),pre=new Map(),Q=[[0,s]];while(Q.length){Q.sort((x,y)=>y[0]-x[0]);const[c,u]=Q.pop();if(u==t)break;if(c>d.get(u))continue;for(const[v,w]of G.get(u).n)if(c+w<(d.get(v)??1e9)){d.set(v,c+w);pre.set(v,u);Q.push([c+w,v])}}const q=[];for(let u=t;u;u=pre.get(u))q.unshift(G.get(u).p);if(q.length<2)q.splice(0,q.length,[pa.X,pa.Y],[pb.X,pb.Y]);return routes[id]=q}
const along=(q,f)=>{const n=cl(f,0,1)*(q.length-1),i=Math.min(q.length-2,n|0),u=n-i;return[q[i][0]+(q[i+1][0]-q[i][0])*u,q[i][1]+(q[i+1][1]-q[i][1])*u]};
const where=e=>{if(e.route&&run(e)&&!e.battle)return along(route(...e.route),.25+.7*(T()-e.t)/e.dur);const p=place(e.at);return[p.X,p.Y]};
const goTo=e=>{const w=where(e);A.fly(w[0],w[1],Math.max(1500,A.smin()*4))};
const CARAVANS=[['Foscar','Valmor'],['Valmor','Passavent'],['Coflens','Lacaten'],['Lacaten','Colsass'],['Bandur','Zommar'],['Galzot','Ruvalda'],['Campouvre','Durrive'],['Foscar','Selmarc'],['Narmay','Ovarim'],['Mondorm','Bandur'],['Vosperse','Foscar'],['Cadorle','Bevvig']];
// ---- layers of the map
const on={held:1,caravans:1,armies:1,battles:1,beasts:1,night:1,hunger:1,closed:1};
const LAYERS={held:['Held land','#c99bd8'],caravans:['Caravans','#f2e2b0'],armies:['Armies','#ff8f8a'],battles:['Battles','#ff5a4a'],beasts:['Huge beasts','#9be8ff'],night:['Night','#31476b'],hunger:['Hunger','#e8a33d'],closed:['Closed roads','#d9534f']};
let seats=null,land=null,nc=null;
function init(api){A=api;PL=Object.fromEntries(A.PLACES.map(p=>[p.n,p]));graph();
 seats=A.PLACES.filter(p=>['farm','stilt','shore','town','mine'].includes(p.t));let h=0;const hue=s=>{h=0;for(const c of s)h=(h*31+c.charCodeAt())%360;return h};
 land=A.VILLAGES.filter(v=>[1,2,4,5,8].includes(v[2])).map(v=>{let b,bd=450;for(const s of seats){const d=A.km(v,[s.X,s.Y]);if(d<bd)bd=d,b=s}return b&&[v,b.n]}).filter(Boolean);
 for(const s of seats)arms[s.n]=`hsl(${hue(s.n)},62%,62%)`;
 render();setInterval(beat,250);addEventListener('hashchange',hashVariant);hashVariant()}
function under(cx){const t=T(),z=A.s;
 if(on.held){const own=owner(),r=Math.max(2,z*55/3183);cx.globalAlpha=.16;for(const[v,s]of land){const a=A.proj(v[0],v[1]);if(a[2]<.1||a[0]<-r||a[0]>innerWidth+r||a[1]<-r||a[1]>innerHeight+r)continue;cx.fillStyle=arms[own[s]||s];cx.beginPath();cx.arc(a[0],a[1],r,0,7);cx.fill()}cx.globalAlpha=1}
 if(on.night){const sun=(.25-t%1)*2*PI,w=gridW(),step=14,W=Math.ceil(w[0]/step),H=Math.ceil(w[1]/step);nc=nc||document.createElement('canvas');nc.width=W;nc.height=H;const g=nc.getContext('2d'),im=g.createImageData(W,H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const p=A.un(i*step+7,j*step+7);if(!p)continue;const c=Math.cos(p[1])*Math.cos(p[0]-sun),k=(j*W+i)*4;im.data[k]=5;im.data[k+1]=10;im.data[k+2]=30;im.data[k+3]=cl(.5-c*2.5,0,1)*150}g.putImageData(im,0,0);cx.imageSmoothingEnabled=true;cx.drawImage(nc,0,0,W*step,H*step)}}
const gridW=()=>[$('lab').clientWidth,$('lab').clientHeight];
const line=(cx,q)=>{let on_=false;cx.beginPath();for(const a of q){const p=A.proj(a[0],a[1]);if(p[2]<=0){on_=false;continue}cx[on_?'lineTo':'moveTo'](p[0],p[1]);on_=true}};
const tag=(cx,s,x,y,c)=>{cx.font='700 13px "Alegreya Sans",system-ui';cx.textAlign='center';cx.lineWidth=3.5;cx.strokeStyle='rgba(10,14,16,.85)';cx.strokeText(s,x,y);cx.fillStyle=c;cx.fillText(s,x,y)};
const cross=(cx,x,y,r,c)=>{cx.strokeStyle=c;cx.lineWidth=3.5;cx.beginPath();cx.moveTo(x-r,y-r);cx.lineTo(x+r,y+r);cx.moveTo(x+r,y-r);cx.lineTo(x-r,y+r);cx.stroke()};
function over(cx,hits){const t=T(),acts=past().filter(run);
 const seen=(q,f)=>{const a=A.proj(q[0],q[1]);if(a[2]>.12)f(a[0],a[1])},hit=(x,y,o)=>hits.push([[x-16,y-16,x+16,y+16],o]);
 if(on.closed)for(const e of acts)if(e.closed){cx.setLineDash([6,5]);for(const r of A.ROADS)if(r.n==e.closed){line(cx,r.q);cx.strokeStyle='#d9534f';cx.lineWidth=4;cx.stroke();seen(r.q[r.q.length>>1],(x,y)=>{cross(cx,x,y,6,'#ff6b5e');tag(cx,e.closed+' closed',x,y-12,'#ffb1a8');hit(x,y,{ev:e})})}cx.setLineDash([])}
 if(on.hunger)for(const e of acts)for(const n of e.hunger||[]){const p=place(n);seen([p.X,p.Y],(x,y)=>{cx.strokeStyle='#ffb648';cx.lineWidth=2;cx.beginPath();cx.arc(x,y+1,9,.15*PI,.85*PI);cx.stroke();tag(cx,'hunger',x,y+22,'#ffcf82')})}
 if(on.caravans){const blocked=acts.some(e=>e.battle);CARAVANS.forEach(([a,b],i)=>{if(blocked&&b=='Campouvre')return;const q=route(a,b),f=(t/(6+i%5)+i*.37)%2,p=along(q,f>1?2-f:f);seen(p,(x,y)=>{cx.fillStyle='#f2e2b0';cx.strokeStyle='#10161a';cx.lineWidth=1.5;for(const d of[-7,0,7]){cx.beginPath();cx.arc(x+d,y,2.6,0,7);cx.fill();cx.stroke()}})})}
 if(on.armies)for(const e of acts)if(e.route&&!acts.some(b=>b.battle&&b.c.includes(e.id))){const q=route(...e.route),p=where(e);cx.setLineDash([3,5]);line(cx,q);cx.strokeStyle='rgba(255,143,138,.6)';cx.lineWidth=2;cx.stroke();cx.setLineDash([]);seen(p,(x,y)=>{const s=6+Math.sqrt(e.size)/9;cx.fillStyle=arms[e.route[0]]||'#ff8f8a';cx.strokeStyle='#10161a';cx.lineWidth=2;cx.beginPath();cx.moveTo(x-s,y-s);cx.lineTo(x+s,y-s);cx.lineTo(x+s,y);cx.lineTo(x,y+s);cx.lineTo(x-s,y);cx.closePath();cx.fill();cx.stroke();tag(cx,`Army of ${e.route[0]}, ${num(e.size)}`,x,y-s-18,'#ffd6d3');tag(cx,(e.id=='out'?'going to fight the army of Vauquet':'going to '+e.route[1]),x,y-s-4,'#ffd6d3');hit(x,y,{ev:e})})}
 if(on.battles)for(const e of acts)if(e.battle){const p=place(e.at);seen([p.X,p.Y],(x,y)=>{const r=11+3*Math.sin(performance.now()/200);cross(cx,x,y-18,r,'#10161a');cross(cx,x,y-18,r-2,'#ff5a4a');tag(cx,'Battle of '+e.at,x,y-36,'#ff9c92');hit(x,y-18,{ev:e})})}
 if(on.beasts)for(const e of acts)if(e.beast){const p=place(e.beast[1]),f=cl((t-e.t)/e.dur,0,1),q=[p.X-.05*(1-f)-.012,p.Y+.035*(1-f)+.008];seen(q,(x,y)=>{cx.strokeStyle='#9be8ff';cx.lineWidth=2.5;cx.beginPath();for(let k=0;k<12;k++){const a=k*PI/6,l=k%2?9:19;cx.moveTo(x,y);cx.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l)}cx.stroke();tag(cx,e.beast[0],x,y-24,'#c9f2ff');hit(x,y,{ev:e})})}
 // a new event blinks
 for(const e of blink)if(performance.now()<e.until){const p=A.proj(...where(e.e));if(p[2]>.1){cx.strokeStyle='#ffd98a';cx.lineWidth=3;cx.beginPath();cx.arc(p[0],p[1],12+(performance.now()/40)%26,0,7);cx.stroke()}}}
// ---- cards
const pips=v=>`<span class="pips">${'●'.repeat(v)}${'○'.repeat(10-v)}</span>`;
const dl=a=>'<dl>'+a.filter(r=>r[1]).map(r=>`<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('')+'</dl>';
const evRow=e=>`<button class="ev${e.g?' big':''}${e.t>LAST&&view==null?' new':''}${e.id==sel?' on':''}" data-ev="${e.id}"><b>${e.g?'★ ':''}${esc(e.text)}</b><small>${fmt(e.t,false)} · ${esc(label(e.at))} · ${KINDS[e.k]}</small></button>`;
const causes=e=>e.c.map(c=>byId[c]?`<button class="a" data-ev="${c}">${esc(byId[c].text.split(/,| and /)[0])}</button>`:esc(c)).join('<br>');
let sel=null,card_=null;
function card(h){A.card(h);document.body.classList.add('card');wire($('card'))}
function showEv(id,go){const e=byId[id];sel=id;card_=()=>showEv(id);card(`<h2>${KINDS[e.k]}</h2><p class="kind">${fmt(e.t,false)} · ${esc(label(e.at))}</p><p>${esc(e.text)}</p>`+dl([['Because of',causes(e)],['People',e.who.map(pid).join(', ')],['Fighters',e.size&&'about '+num(e.size)],['Led to',E.filter(x=>x.t<=T()&&x.c.includes(id)).map(x=>`<button class="a" data-ev="${x.id}">${esc(x.text.split(/,| and /)[0])}</button>`).join('<br>')]]));
 if(go){view=now()-e.t<(e.dur||1)?null:e.t+.01;goTo(e);refresh()}}
const stat=(n,i)=>{let h=i*7+3;for(const c of n)h=(h*31+c.charCodeAt())%97;return 2+h%8};
function placeCard(n){const p=place(n);if(!p)return;card_=()=>placeCard(n);const s=nameOf(p.n),rulers=Object.values(P).filter(q=>q.lives_in==p.n&&/^(duke|count|lord|lady|mayor|king)/.test(q.role||'')&&q.born<=year(T())&&year(T())-q.born<75).sort((a,b)=>b.born-a.born),o=owner()[p.n];
 card(`<h2>${esc(label(p.n))}</h2><p class="kind">${esc(p.k)}</p><p>${esc(p.l[2])}</p>`+dl([['Rules here',rulers[0]?pid(rulers[0].id):'a council'],['Held by',o&&o!=p.n?esc(o):'itself'],...['Trust in neighbors','Welcome to strangers','Defense','War training','Fame','Loyalty to the ruler','Hope'].map((k,i)=>[k,pips(stat(p.n,i))])])
 +(p.n=='Valmor'?`<h3>In the street (close view)</h3><p>${P.lavina?'You see a brick maker, a carter, a child with a goat.':''}</p><p><button data-follow-street>Follow the carter</button></p><div id="pw"></div>`:'')
 +`<h3>Here</h3>`+(past().filter(e=>e.at==p.n||e.at==s).reverse().map(evRow).join('')||'<p>Nothing yet.</p>')+`<p><a href="https://chypriote.github.io/ordaren/wiki/pages/${p.n.toLowerCase()}.html" target="_blank" rel="noopener">Open in the wiki</a></p>`)}
function personCard(i){const p=P[i];if(!p)return;card_=()=>personCard(i);const f=follow.includes(i),y=year(T()),mine=past().filter(e=>e.who.map(String).includes(String(i))).reverse();
 card(`<h2>${esc(p.name)}</h2><p class="kind">${esc(p.role||'')} · ${p.people}${p.born<=y?', '+(y-p.born)+' years old':''}</p><p><button data-toggle="${i}" aria-pressed="${f}">${f?'✓ Followed':'Follow'}</button> <button data-goto="${esc(p.lives_in)}">Show on the map</button></p>`+dl([['Lives in',`<button class="a" data-place="${esc(p.lives_in)}">${esc(label(p.lives_in))}</button>`],['From',esc(p.comes_from||'')],['Faith',esc(p.faith||'None')],['Sword',esc(p.sword||'')],['Ambition',pips(+p.ambition)],['Courage',pips(+p.courage)],['Loyalty',pips(+p.loyalty)],['Cleverness',pips(+p.cleverness)],['Strength',pips(+p.strength)],['Hates',esc(P[p.hates]?.name||(isNaN(parseInt(p.hates))?p.hates:'')||'')],['Promised',esc(p.promised||'')],['Secret',esc(p.secret||'')]])+'<h3>Life</h3>'+(mine.map(evRow).join('')||'<p>Nothing that history remembers yet.</p>'))}
function show(o){if(o.ev){showEv(o.ev.id);return true}if(o.p){sel=null;placeCard(o.p.n);return true}card_=null;return false}
// ---- chronicle, following, stories, switches, sound
const F={place:'',who:'',kind:'',small:false};
function chronicle(){const list=past().filter(e=>(F.small||e.g||F.place||F.who)&&(!F.place||e.at==F.place)&&(!F.who||e.who.map(String).includes(F.who))&&(!F.kind||e.k==F.kind)).reverse();
 const opt=(v,l,c)=>`<option value="${v}"${v==c?' selected':''}>${esc(l)}</option>`,who=[...new Set(E.filter(e=>e.t<=now()).flatMap(e=>e.who.map(String)))];
 return`<div class="filters"><select data-f="place" aria-label="Place">${opt('','All places',F.place)}${[...new Set(E.filter(e=>e.t<=now()).map(e=>e.at))].sort().map(p=>opt(p,p,F.place)).join('')}</select><select data-f="who" aria-label="Person">${opt('','All people',F.who)}${who.map(i=>opt(i,P[i].name,F.who)).join('')}</select><select data-f="kind" aria-label="Kind">${opt('','All kinds',F.kind)}${Object.entries(KINDS).map(([k,l])=>opt(k,l,F.kind)).join('')}</select></div><label><input type="checkbox" data-small ${F.small?'checked':''}> Show small events</label>`+(list.map(evRow).join('')||'<p>No event.</p>')}
const news=()=>E.filter(e=>e.t>LAST&&e.t<=now());
function since(full){const n=news(),big=n.filter(e=>e.g),mine=n.filter(e=>e.who.some(w=>follow.includes(String(w))));
 return`<div class="since"><b>Since your last visit</b> (2 days ago for you, ${Math.round((T()-LAST)/100)} years there)<br>${big.length} great events, ${n.length-big.length} small ones, ${mine.length} about people you follow.`+(full?big.slice(-3).reverse().map(evRow).join(''):'')+'</div>'}
function following(){return`<p class="kind">People on your list. The world follows about 500 people; these are yours.</p>`+follow.map(i=>{const p=P[i],last=past().filter(e=>e.who.map(String).includes(i)).pop();return`<button class="ev" data-person="${i}"><b>${esc(p.name)}</b><small>${esc(p.role)} · in ${esc(label(p.lives_in))}</small><small>${last?esc(last.text):'A quiet life so far.'}</small></button>`}).join('')}
const STORIES=[['How Rialta fell','rialta'],['The store of Durrive','store'],['Glass before the walls','issurit']];
const stories=()=>`<p class="kind">Claude writes these when you ask, from the events only.</p>`+STORIES.map(([t,e])=>`<button class="ev" data-story="${e}"><b>${t}</b><small>${fmt(byId[e].t,false)}</small></button>`).join('');
const vol={'Main':60,'Music':50,'World sounds':70};let sound=false;
const soundBox=()=>`<div class="vol"><p><button data-sound aria-pressed="${sound}">${sound?'Sound on':'Start sound'}</button> <span class="kind">No sound in this test.</span></p>`+Object.entries(vol).map(([k,v])=>`<label>${k}<input type="range" value="${v}" data-vol="${k}"></label>`).join('')+'</div>';
const layers=()=>`<div class="layers">`+Object.entries(LAYERS).map(([k,[l,c]])=>`<button data-layer="${k}" aria-pressed="${!!on[k]}"><i style="background:${c}"></i>${l}</button>`).join('')+'</div>';
// ---- time controls
const x=t=>(t-START)/(now()-START)*100;
function timeBar(){const t=T(),today=view==null;return`<div class="time"><span class="date">${today?'<b>Today:</b> ':''}${fmt(t)}</span>${today?'':`<button data-play>${playing?'Stop':'Play'}</button><select data-speed aria-label="Speed">${[1,10,100,1000].map(s=>`<option value="${s}"${s==speed?' selected':''}>${s}×</option>`).join('')}</select><button data-today><b>Back to today</b></button>`}<div class="track">${E.filter(e=>e.g&&e.t<=now()).map(e=>`<button class="m" style="left:${x(e.t)}%" data-ev="${e.id}" title="${esc(e.text)}"></button>`).join('')}<input type="range" data-time min="${START}" max="${now()}" step="0.25" value="${t}" aria-label="Timeline">${[1041,1045,1050,1055,1060,1065].map(y=>`<span class="y" style="left:${x(at(y,1,0)<START?START:at(y,1,0))}%">${num(y)}</span>`).join('')}</div></div>`}
let span=Infinity;
function lanes(){const end=now(),start=span==Infinity?START:end-span,px=t=>(t-start)/(end-start)*100,t=T();
 return`<div id="lanes">`+Object.entries(KINDS).map(([k,l])=>`<div class="lane"><button data-kind="${k}" aria-pressed="${F.kind==k}">${l}</button><div data-scrub="${start},${end}">${px(LAST)<100?`<span class="shade" style="left:${Math.max(0,px(LAST))}%"></span>`:''}${past().concat(E.filter(e=>e.t>t&&e.t<=end)).filter(e=>e.k==k&&e.t>=start).map(e=>`<button class="mk${e.g?' big':''}${e.id==sel?' on':''}" style="left:${cl(px(e.t),1,99)}%" data-ev="${e.id}" title="${esc(e.text)}" aria-label="${esc(e.text)}"></button>`).join('')}<span class="cur" style="left:${cl(px(t),0,99.8)}%"></span></div></div>`).join('')+'</div>'}
// ---- the three layouts
const VARIANTS={a:'A · The book at the side',b:'B · The clean moon',c:'C · Time first'};
let variant='a',tab='chronicle',drawer=null,wide=false;
const TABS={chronicle:['Chronicle',chronicle],following:['Following',following],stories:['Stories',stories],sound:['Sound',soundBox]};
function hashVariant(){const v=location.hash.slice(1);setVariant(VARIANTS[v]?v:variant)}
let greeted=false;
function setVariant(v){variant=v;document.body.className='v-'+v+($('card').hidden?'':' card');drawer=null;$('welcome').hidden=true;render();A.size();if(v=='b'&&!greeted){greeted=true;welcome()}}
function render(){const v=variant,keys=Object.keys(VARIANTS),i=keys.indexOf(v);
 $('variant').innerHTML=`<button data-variant="${keys[(i+2)%3]}" aria-label="Previous layout">‹</button><b>${VARIANTS[v]}</b><button data-variant="${keys[(i+1)%3]}" aria-label="Next layout">›</button>`;
 $('label').textContent=`Alternate timeline, year ${num(year(T()))}. Not a fact of the wiki.`;
 const side=$('side'),rail=$('rail'),bottom=$('bottom'),st=side.scrollTop;
 if(v=='a'){rail.innerHTML='';side.hidden=false;side.innerHTML=`<div class="tabs">${Object.entries(TABS).map(([k,[l]])=>`<button data-tab="${k}" aria-pressed="${tab==k}">${l}</button>`).join('')}</div>`+(tab=='chronicle'&&view==null?since(false):'')+TABS[tab][1]();bottom.innerHTML=layers()+timeBar()}
 else{const items=v=='b'?{chronicle:'Chronicle',following:'Following',stories:'Stories',layers:'Layers',sound:'Sound'}:{chronicle:'List',following:'Following',stories:'Stories',layers:'Layers',sound:'Sound'};
  rail.innerHTML=Object.entries(items).map(([k,l])=>`<button data-drawer="${k}" aria-pressed="${drawer==k}">${l}${k=='chronicle'&&v=='b'&&news().length?' ('+news().length+')':''}</button>`).join('');
  side.hidden=!drawer;if(drawer)side.innerHTML=`<h2>${items[drawer]}</h2>`+(drawer=='layers'?layers():TABS[drawer][1]());
  if(v=='b'){bottom.className='box'+(wide||view!=null?' open':'');bottom.innerHTML=wide||view!=null?timeBar()+'<button class="a" data-wide>Close the timeline</button>':`<button class="a pick" data-wide>${fmt(T())} · open the timeline</button>`}
  else{const t=T();bottom.innerHTML=`<div class="time"><span class="date">${view==null?'<b>Today:</b> ':''}${fmt(t)}</span>${view==null?'':`<button data-play>${playing?'Stop':'Play'}</button><select data-speed aria-label="Speed">${[1,10,100,1000].map(s=>`<option value="${s}"${s==speed?' selected':''}>${s}×</option>`).join('')}</select><button data-today><b>Back to today</b></button>`}<span style="margin-left:auto"></span><label><input type="checkbox" data-small ${F.small?'checked':''}> small events</label>${[['All years',0],['Last 10 years',1000],['Last year',100]].map(([l,s])=>`<button data-span="${s}" aria-pressed="${(s||Infinity)==span}">${l}</button>`).join('')}</div>`+lanes()+`<div class="kind" style="margin:0">${news().filter(e=>e.g).length} great events since your last visit (the shaded part). Click a mark, or click in a row to go to that time.</div>`}}
 side.scrollTop=st;for(const n of[side,bottom,rail,$('variant')])wire(n)}
function refresh(){render();if(card_&&!$('card').hidden){const st=$('card').scrollTop,f=card_;card_=null;f();card_=f;$('card').scrollTop=st}A.redraw()}
function welcome(){const w=$('welcome');w.hidden=false;w.innerHTML=`<button class="x" data-closew aria-label="Close">×</button><h2>While you were away</h2>`+since(true)+`<button data-closew>Look at the moon</button>`;wire(w)}
function setView(t){view=t==null||t>=now()-.3?null:Math.max(START,t);if(view==null)playing=0;refresh()}
function wire(root){for(const b of root.querySelectorAll('[data-ev]'))b.onclick=e=>{e.stopPropagation();$('welcome').hidden=true;showEv(b.dataset.ev,true)};
 const q=(s,f,ev='onclick')=>{for(const b of root.querySelectorAll(s))b[ev]=e=>f(b,e)};
 q('[data-person]',b=>personCard(b.dataset.person));q('[data-place]',b=>placeCard(b.dataset.place));
 q('[data-goto]',b=>{const p=place(b.dataset.goto);if(p)A.fly(p.X,p.Y,1800)});
 q('[data-toggle]',b=>{const i=b.dataset.toggle;follow=follow.includes(i)?follow.filter(f=>f!=i):[...follow,i];refresh()});
 q('[data-follow-street]',()=>{$('pw').innerHTML='<p><input type="password" placeholder="Password" aria-label="Password"> <button>OK</button></p><p class="kind">Asked one time. In this test, any word works.</p>';$('pw').querySelector('button').onclick=()=>{P.orsa=P.orsa||born('orsa','Derisi','man',1040,'Valmor','carter',[5,4,6,7,6]);if(!follow.includes('orsa'))follow.push('orsa');personCard('orsa');render()}});
 q('[data-layer]',b=>{on[b.dataset.layer]^=1;refresh()});
 q('[data-tab]',b=>{tab=b.dataset.tab;render()});
 q('[data-drawer]',b=>{drawer=drawer==b.dataset.drawer?null:b.dataset.drawer;render()});
 q('[data-variant]',b=>{location.hash=b.dataset.variant;setVariant(b.dataset.variant)});
 q('[data-story]',b=>{const e=byId[b.dataset.story];card_=null;card(`<h2>${b.querySelector('b').textContent}</h2><p class="kind">A story, ${fmt(e.t,false)}</p><p>The story text stands here. It is a text file, and it invents nothing.</p><p><button data-ev="${e.id}">Go to the event</button></p>`)});
 q('[data-sound]',()=>{sound=!sound;refresh()});q('[data-vol]',b=>vol[b.dataset.vol]=b.value,'oninput');
 q('[data-f]',b=>{F[b.dataset.f]=b.value;render()},'onchange');q('[data-small]',b=>{F.small=b.checked;render()},'onchange');
 q('[data-wide]',()=>{wide=!wide;if(!wide)view=null,playing=0;refresh()});
 q('[data-time]',b=>{view=+b.value>=now()-.3?null:+b.value;const d=root.querySelector('.date');if(d)d.textContent=fmt(T());A.redraw()},'oninput');q('[data-time]',b=>setView(+b.value),'onchange');
 q('[data-today]',()=>setView(null));q('[data-play]',()=>{playing^=1;refresh()});q('[data-speed]',b=>speed=+b.value,'onchange');
 q('[data-span]',b=>{span=+b.dataset.span||Infinity;render()});
 q('[data-scrub]',(b,e)=>{const[s,n]=b.dataset.scrub.split(',').map(Number),r=b.getBoundingClientRect();setView(s+(n-s)*(e.clientX-r.left)/r.width)});
 q('[data-kind]',b=>{F.kind=F.kind==b.dataset.kind?'':b.dataset.kind;drawer=F.kind?'chronicle':null;F.small=!!F.kind||F.small;render()});
 q('[data-closew]',()=>$('welcome').hidden=true)}
// ---- the clock of the page
let blink=[],told=new Set(E.filter(e=>e.t<=NOW0).map(e=>e.id)),toastUntil=0;
function beat(){tick++;
 if(view!=null&&playing){view+=.25*speed/DAY;if(view>=now()-.3){view=null;playing=0}}
 for(const e of E)if(e.t<=now()&&!told.has(e.id)){told.add(e.id);if(view==null){const b=$('toast');b.hidden=false;b.innerHTML=`<b style="color:var(--gold)">New:</b> ${esc(e.text)}`;b.onclick=()=>{b.hidden=true;showEv(e.id,true)};blink.push({e,until:performance.now()+12000});toastUntil=performance.now()+12000}if(!document.activeElement?.matches('select,input'))refresh()}
 if(performance.now()>toastUntil)$('toast').hidden=true;
 const busy=document.activeElement?.matches('select,input[type=range],input[type=password]');
 if(!busy&&!$('pw')?.firstChild&&(tick%(playing?2:20)==0))refresh();
 blink=blink.filter(b=>performance.now()<b.until);if(on.armies||on.battles||blink.length||tick%4==0)A.redraw()}
$('history').onchange=e=>{e.target.selectedIndex=0;const b=$('toast');b.hidden=false;b.textContent='An ended history opens in the same page. Not in this test.';toastUntil=performance.now()+4000};
return{init,under,over,show}
})();
