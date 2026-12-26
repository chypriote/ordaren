// PROTOTYPE, throwaway. The one rule for all pictures: no perspective, ground turned by 45 degrees,
// camera 30 degrees above the ground, light from the left.
export const A=Math.SQRT1_2,B=A/2,C=Math.sqrt(3)/2;
export const px=(x,y)=>(x-y)*A, py=(x,y,z=0)=>(x+y)*B-z*C;
export const pt=(x,y,z=0)=>[px(x,y),py(x,y,z)];
export function faces(b,over=.55,eave=.7){
  const{x0,y0,x1,y1,h,pitch}=b,f={};
  f.left=[pt(x0,y1),pt(x1,y1),pt(x1,y1,h),pt(x0,y1,h)];
  f.right=[pt(x1,y1),pt(x1,y0),pt(x1,y0,h),pt(x1,y1,h)];
  if(b.along=='x'){const m=(y0+y1)/2,t=h+(y1-m)*pitch,l=h-eave*pitch;
    f.gable=[pt(x1,y1,h),pt(x1,y0,h),pt(x1,m,t)];f.gableSide='right';
    f.roof=[pt(x0-over,y1+eave,l),pt(x1+over,y1+eave,l),pt(x1+over,m,t),pt(x0-over,m,t)];f.roofLit=true;f.top=t;
    f.barge=[pt(x1+over,y1+eave,l),pt(x1+over,m,t),pt(x1+over,y0-eave,l)];
  }else{const m=(x0+x1)/2,t=h+(x1-m)*pitch,l=h-eave*pitch;
    f.gable=[pt(x0,y1,h),pt(x1,y1,h),pt(m,y1,t)];f.gableSide='left';
    f.roof=[pt(x1+eave,y1+over,l),pt(x1+eave,y0-over,l),pt(m,y0-over,t),pt(m,y1+over,t)];f.roofLit=false;f.top=t;
    f.barge=[pt(x0-eave,y1+over,l),pt(m,y1+over,t),pt(x1+eave,y1+over,l)];
  }
  return f}
// Shadow of a box on the ground: the sun is low on the left, so shadows go to the right.
export const SH=[.62,-.62];
export function shadow(b,top){const k=top*.78,dx=SH[0]*k,dy=SH[1]*k,{x0,y0,x1,y1}=b;
  return[pt(x0,y0),pt(x0+dx,y0+dy),pt(x1+dx,y0+dy),pt(x1+dx,y1+dy),pt(x1,y1)]}
// Back to front.
export function order(list){const n=list.length,done=[],left=new Set(list.map((_,i)=>i));
  const before=(a,b)=>a.x1<=b.x0+.01||a.y1<=b.y0+.01;
  while(left.size){let pick=-1;for(const i of left){let ok=true;for(const j of left)if(i!=j&&before(list[j],list[i])&&!before(list[i],list[j])){ok=false;break}if(ok){pick=i;break}}
    if(pick<0)pick=[...left].sort((a,b)=>list[a].x1+list[a].y1-list[b].x1-list[b].y1)[0];left.delete(pick);done.push(list[pick])}
  return done}
export function paint(statics,movers,drawStatic,drawMover){
  const slots=statics.map(()=>[]);slots.push([]);
  for(const m of movers){let s=0;for(let i=0;i<statics.length;i++){const b=statics[i];if(m.x>b.x1-.05||m.y>b.y1-.05){
      const X=px(m.x,m.y);if(X>px(b.x0,b.y1)-3&&X<px(b.x1,b.y0)+3)s=i+1}}slots[s].push(m)}
  slots.forEach((l,i)=>{l.sort((a,b)=>a.x+a.y-b.x-b.y).forEach(drawMover);if(i<statics.length)drawStatic(statics[i],i)})}
export const box=o=>o.x0!=null?o:{...o,x0:o.x-(o.w??.4),x1:o.x+(o.w??.4),y0:o.y-(o.d??o.w??.4),y1:o.y+(o.d??o.w??.4)};
// Which way a figure looks on the screen.
export function look(dir){const c=Math.cos(dir),s=Math.sin(dir);return{side:Math.sign(c-s)||1,turn:Math.abs(c-s)*A,front:(c+s)*A}}
