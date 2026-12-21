import { BufferAttribute, BufferGeometry, Float32BufferAttribute } from 'three';

// Drawing coordinates only. The impoundment and downstream reach meet at the spillway.
export const crest=1.26, foot=1.82, pool=1.29;
const {sin,cos,min,max,abs,floor}=Math;
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export function smooth(x:number,a:number,b:number){
 const t=max(0,min(1,(x-a)/(b-a)));
 return t*t*(3-2*t);
}
export function generator(seed:number) {
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
const random=generator(49827);
const values=Float32Array.from({length:65536},random);
function noise(x:number,z:number){
 const a=floor(x),b=floor(z);
 const u=smooth(x,a,a+1),v=smooth(z,b,b+1);
 const k=((b&255)<<8)+(a&255),next=((b+1&255)<<8)+(a&255);
 return mix(mix(values[k],values[k+((a&255)===255?-255:1)&65535],u),mix(values[next],values[next+((a&255)===255?-255:1)],u),v);
}
function rough(x:number,z:number){
 let v=0,gain=.53,amplitude=1;
 for(let i=0;i<6;i++){
  const ridge=1-Math.abs(2*noise(x,z)-1);
  v+=ridge*ridge*gain*amplitude;
  amplitude=min(1,ridge*1.6);
  const a=x; x=1.82*x+1.13*z+35; z=-1.13*a+1.82*z+12;
  gain*=.5;
 }
 return v;
}

export function channel(z:number) {
 const rise=smooth(z,-6,-2.25),pinch=smooth(z,.35,crest);
 const bend=z+9.4;
 const upstream=.87*cos(bend*1.55)+.32*sin(bend*.64)+.21*cos(bend*2.18);
 const axis=mix(upstream,.12+.42*sin(1.93*z+.6),rise);
 const x0=mix(axis,.31,pinch);
 const lake=1.88+.35*cos(z*2.65)+.21*sin(z*4.96);
 const reservoir=mix(mix(.68+.13*sin(1.83*z)+.085*cos(z*4.6),lake,rise),1.59,pinch);
 const drop=smooth(z,crest,foot),bendOut=smooth(z,foot,3.45);
 const tail=.31+bendOut*(.135*(z-foot)+1.13*sin(1.76*z-.4)+.21*cos(3.8*z));
 const x=mix(x0,tail,drop);
 const r=mix(reservoir,.53+bendOut*(.19+.23*cos(z*3.4))+smooth(z,5,12)*7+max(0,z-10)*1.52,drop);
 const w=.052+.036*rise-.067*pinch+.041*bendOut;
 const left=x-r-w*(sin(8.4*z)+.75*cos(14*z)+.43*sin(26*z)+.35*cos(42*z));
 const right=x+r+w*(cos(11*z)+.71*sin(17*z)+.32*sin(34*z)+.22*cos(59*z));
 const y=mix(pool,.1,drop);
 return {x,y,left,right};
}

export function elevation(x:number,z:number,c=channel(z)){
 const dx=max(c.left-x,x-c.right);
 if(dx<0)return c.y+max(-.48,.75*dx);
 const u=x+.63*noise(.84*x,.7*z), v=z+.61*noise(.73*x,.58*z);
 const r=rough(u*.52,v*.52), high=rough(u*.134+9,v*.134+56);
 const floodplain=.34+.66*smooth(z,7,2);
 const steep=.5+.46*sin(z*1.31+.5*x)+.34*cos(z*.62-x*.12);
 const slope=.095+.22*steep+.55*r;
 const apron=dx*(.064+.33*r)+(.2*r+.084*noise(x*10,z*10))*smooth(dx,0,.24);
 const peaks=(.55+3.7*high+1.67*r)*min(1.4,dx*.31)+smooth(dx,3.7,13)*(.28+3.9*high);
 const hill=mix(apron,min(peaks,slope*dx+.65*r),smooth(dx,.18,2.1));
 const bank=mix(hill,min(peaks,.55*dx+1.88*r),smooth(dx,2,6));
 const back=smooth(z,-17,-27)*(2.2+6.9*high+.8*r);
 const shoulder=.28*smooth(dx,.02,.5)*smooth(abs(z-crest),.95,.05);
 return c.y+max(.001,bank*floodplain*mix(.54,1,smooth(z,-8,1)))+back*.36+shoulder;
}
function mesh(points:number[],fields:number[],index:number[]){
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(points,3));
 g.setAttribute('field',new Float32BufferAttribute(fields,2));
 g.setIndex(new BufferAttribute(new Uint32Array(index),1));g.computeVertexNormals();
 return g;
}
export function basin(mobile:boolean){
 const n=mobile?74:131, sections=mobile?276:440;
 const terrain:number[]=[],landData:number[]=[],landIndex:number[]=[];
 const water:number[]=[],riverData:number[]=[],riverIndex:number[]=[];
 const breaks=[-50,-18,-4,crest,foot,10,45],weights=[.14,.425,.155,.012,.18,.088];
 let previous=-1;
 for(let k=0;k<breaks.length-1;k++){
  const steps=Math.ceil(sections*weights[k]);
  for(let i=k?1:0;i<=steps;i++){
   const z=mix(breaks[k],breaks[k+1],i/steps),c=channel(z);
   const start=terrain.length/3;
   for(let j=-n;j<=n;j++){
    const f=abs(j)/n;
    const dist=f*2.2+f*f*5+Math.pow(f,5)*47;
    const x=j<0?c.left-dist:j>0?c.right+dist:c.x;
    terrain.push(x,elevation(x,z,c),z);
    landData.push(dist,c.y);
    if(j>-n&&start){
     const a=terrain.length/3-2,b=a-2*n-1;
     landIndex.push(b,a,a+1,b,a+1,b+1);
    }
   }
   // Only the spillway connects the two water levels.
   if(k===3&&i<steps)continue;
   const m=water.length/3;
   water.push(c.left-.009,c.y+.004,z,c.right+.009,c.y+.004,z);
   riverData.push(0,c.right-c.left,1,c.right-c.left);
   if(previous>=0&&k!==3)riverIndex.push(previous,m,m+1,previous,m+1,previous+1);
   previous=m;
  }
 }
 return {land:mesh(terrain,landData,landIndex),river:mesh(water,riverData,riverIndex)};
}
