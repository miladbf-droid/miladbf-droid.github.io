// Contours and washes for the atlas, generated locally. No geographic data.
import {contours} from 'd3-contour';
import simplify from 'simplify-js';
import {writeFileSync} from 'node:fs';
import {rng,channels,stream,compact} from '../src/lib/rivers.mjs';
const rand=rng(8022);
const {sin,cos,exp,hypot,round,max,min}=Math;
const W=530,H=274;
const points = channels.flat();
let twigs='';
function branch(x,y,angle,length,width,level) {
  const p=[[x,y]];
  const n=Math.ceil(length/10);
  for(let i=0;i<n;i++) {
    angle+=.89*(rand()-.5);
    x+=cos(angle)*length/n; y+=sin(angle)*length/n;
    if(points.some(([a,b])=>(a-x)**2+(b-y)**2<29))break;
    p.push([x,y]);
  }
  if(p.length<2)return;
  const q=stream(p,round(rand()*1e5),.25);
  points.push(...q.filter((_,i)=>i%2===0));
  twigs+='<path stroke-width="'+width.toFixed(2)+'" d="'+compact(q)+'"/>';
  if(level>0)for(let i=1;i<p.length-1;i+=2) {
    const [a,b]=p[i], [u,v]=p[i+1];
    branch(a,b,Math.atan2(v-b,u-a)+(rand()>.5?1:-1)*(.4+rand()),(15+rand()*length*.58),width*.68,level-1);
  }
}
for(const path of channels) {
  let sign=1;
  for(let i=6;i<path.length-4;i+=6+Math.floor(rand()*11)) {
    const [x,y]=path[i], [a,b]=path[i-5];sign*=-1;
    branch(x,y,Math.atan2(b-y,a-x)+sign*(.68+rand()*.78),40+rand()*125,1.00+rand()*.55,2);
  }
}
const field=new Float32Array(W*H);
const cells=new Float32Array(W*H).fill(1e6);
for(const [x,y] of points) {
  const X=(x+160)/2,Y=(y+40)/2;
  for(let i=max(0,round(X)-41);i<min(W,round(X)+42);i++)
    for(let j=max(0,round(Y)-41);j<min(H,round(Y)+42);j++) {
      const k=i+j*W;
      cells[k]=min(cells[k],(i-X)**2+(j-Y)**2);
    }
}
for(let j=0;j<H;j++)for(let i=0;i<W;i++) {
  const a=i*2-160,b=j*2-40;
  let x=a+9*sin(b/19)+12*sin((a+b)/33)+2*cos(b/6)+.8*sin((a-b)/3.2);
  let y=b+11*cos(a/26)+5*sin((b-a)/13)+2*sin(a/6.5)+.75*sin((a+b)/3);
  const z=2.8*sin((x+y*.4)/63)+2*cos((y-x*.3)/50)+1.2*cos((x+y)/29)+.6*sin((x-y)/23);
  field[i+j*W]=z-3*exp(-cells[i+j*W]/520)-1.65*exp(-cells[i+j*W]/40);
}
let result='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-150 -32 1040 530" fill="none">';
const layers=contours().size([W,H]).thresholds(Array.from({length:37},(_,i)=>(i-21)*.5))(field);
for(const {coordinates,value} of layers){
  let d='';
  for(const polygon of coordinates)for(const ring of polygon) {
    const p=simplify(ring.map(([a,b])=>({x:a*2-160,y:b*2-40})),.95,true);
    if(p.length>5)d+=compact(p.map(({x,y})=>[x,y])).replace(/^m(-?\d+ ?-?\d+) ?/,'M$1l')+'Z';
  }
  if(d)result+='<path d="'+d+'" fill="#65957c" fill-opacity=".008" stroke="#75988a" stroke-width="'+(value%2===0?1:.72)+'" stroke-opacity="'+(value%2===0?.47:.32)+'"/>';
}
result+='<g stroke="#387b85" stroke-opacity=".83" stroke-linejoin="round" stroke-linecap="round">'+twigs+'</g></svg>';
writeFileSync('public/terrain.svg',result);
