// Small helpers that lens.js and surfaces.js need. From Mossmere, MIT License.
import*as T from'./three.min.js';
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
export const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
export const vec=(...a)=>new T.Vector3(...a);
export function rng(seed){let h=2166136261;for(const c of String(seed))h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{let x=h=(h+0x6D2B79F5)>>>0;x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);return((x^x>>>14)>>>0)/4294967296}}
