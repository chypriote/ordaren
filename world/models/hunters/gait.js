// How insects move: sudden runs, sudden stops, and legs that never rest for long.
const clamp=x=>Math.max(0,Math.min(1,x)),h=(a,b)=>{const x=Math.sin(a*127.1+b*311.7+5.3)*43758.5453;return x-Math.floor(x)};
// Keys [time, place]. It reaches full speed in a tenth of a second and stops as fast.
export const dash=(K,t)=>{for(let i=1;i<K.length;i++)if(t<=K[i][0]){const T=K[i][0]-K[i-1][0],f=clamp((t-K[i-1][0])/T),a=Math.min(.45,.1/T),v=1/(1-a),g=f<a?v*f*f/2/a:f>1-a?1-v*(1-f)**2/2/a:v*(f-a/2);return K[i-1][1]+(K[i][1]-K[i-1][1])*g}return K.at(-1)[1]};
// n short runs from a to b, with a short stop after each one
export const runs=(a,b,t0,t1,n)=>Array.from({length:n},(_,i)=>{const T=(t1-t0)/n;return[[t0+T*i,a+(b-a)*i/n],[t0+T*(i+.68),a+(b-a)*(i+1)/n]]}).flat();
// While it stands, a leg taps: it lifts, feels around and comes down on another place. id: which leg. Gives [up, forward, out], -1 to 1.
export const tap=(t,id,rate=3.4)=>{const c=t*rate+h(id,1)*7,n=Math.floor(c),e=clamp((c-n)/.55),on=n=>h(n,id)<.6,at=n=>{for(let k=0;k<6;k++)if(on(n-k))return[h(n-k,id+20)*2-1,h(n-k,id+40)*2-1];return[0,0]},a=at(n-1),b=at(n),m=e*e*(3-2*e),q=on(n)?Math.sin(Math.PI*e):0;return[q,a[0]+(b[0]-a[0])*m+.5*q*Math.sin(e*9),a[1]+(b[1]-a[1])*m]};
// The front turns with a jerk, to feel where the prey is.
export const jerk=(t,id=0)=>{const c=t*1.9+id,n=Math.floor(c),e=clamp((c-n)/.16),a=h(n-1,9)*2-1,b=h(n,9)*2-1;return a+(b-a)*e*e*(3-2*e)};
// 1 when it stands, 0 when it runs
export const still=(o,s,t)=>{const d=t-(o.lt??t),v=d>1e-4?Math.abs(s-o.ls)/d:0;if(d>.5||d<0||o.st==null)o.st=v>.3?0:1;else o.st+=((v>.3?0:1)-o.st)*Math.min(1,d*14);o.ls=s;o.lt=t;return o.st};
