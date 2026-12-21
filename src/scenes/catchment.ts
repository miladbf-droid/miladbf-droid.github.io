import { BufferGeometry, Float32BufferAttribute } from 'three';

/** A conceptual basin in local drawing coordinates, with no georeferencing. */
export const W = 6.45, D = 5.1, crest = 1.26, foot = 1.82, pool = 1.29, base = -.63;
const { sin, cos, abs, max, min, exp, floor } = Math;
export function smooth(x: number, a: number, b: number) {
  const t = max(0,min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
}
const mix = (a: number,b: number,t: number) => a+(b-a)*t;
const hill = (x: number,z: number,w: number,d: number) => exp(-(x*x/(w*w)+z*z/(d*d)));
const hash = (x: number,z: number) => {
  const a = sin(x*315.17 + z*43.197)*14741.236;
  return a-floor(a);
};
function noise(x: number,z: number) {
  const a=floor(x),b=floor(z), u=smooth(x,a,a+1), v=smooth(z,b,b+1);
  return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v);
}

// Both banks and the water share these longitudinal samples. The shallow bed
// underneath is only exposed when the illustration separates into layers.
export function channel(z: number) {
  const t = z-crest;
  const upstream = -1.4 + .34*sin(3.55*z+.1)+.13*sin(7*z+1.2);
  const valley = .09 + .45*sin(1.82*z+.86) - .13*cos(3.4*z);
  const open = smooth(z,-3.62,-1.42);
  const pinch = smooth(z,.38,crest);
  const drop = smooth(z,crest,foot);
  const bend = smooth(z,foot,2.86);
  const downstream = .31 + bend*(.45*(z-foot)+.824*sin(2.75*z-.26)+.176*cos(4.4*z));
  const x = mix(mix(mix(upstream,valley,open),.31,pinch),downstream,drop);
  let r = .164+.016*cos(z*7.2)+.025*sin(z*3.6);
  const reservoir = 1.92 + .31*cos(z*2.65) + .23*sin(z*4.96);
  r = mix(r,reservoir,open);
  r = mix(r,1.59,pinch);
  r = mix(r,.52-.24*bend+.055*sin(4.65*z),drop);
  const irregular = (.022 + .087*open)*(1-.92*pinch)+.026*bend;
  const left = x-r-irregular*(sin(8.4*z)+.75*cos(14*z)+.43*sin(26*z)+.35*cos(42*z));
  const right = x+r+irregular*(cos(11*z)+.71*sin(17*z)+.32*sin(34*z)+.22*cos(59*z));
  const y = pool + .977*smooth(z,-3.48,-D-.12) - 1.185*drop - .081*smooth(t,1,4);
  return {x,y,left,right};
}

// Two short headwater streams meet the main stem above the reservoir.
const fork = -3.74;
export const mouth = channel(fork);
function brook(x:number) {
  const d=abs(x-mouth.x), sign=x<mouth.x?1:-1;
  return fork - d*.374 + sign*(.116*sin(5.96*d)+.039*sin(13*d));
}

export function elevation(x:number,z:number,c=channel(z)) {
  const dx = max(c.left-x,x-c.right);
  if (dx <= 0) return c.y + max(-.462,dx*.79);
  const ridge = 2.62*hill(x-3.69,z+3.28,2.53,2.28)
              + 1.36*hill(x-.24,z+4.17,2.37,1.62)
              + 1.96*hill(x+4.43,z+3.52,2.41,1.97)
              + 1.23*hill(x-5.23,z+.47,2.27,2.38);
  const u = x+.41*cos(z*1.38)+.19*sin(z*3),v=z+.48*sin(x*.87);
  let rough = 0;
  for (let scale=.64;scale<14;scale*=2.16) {
    rough += (.55-abs(2*noise(u*scale,v*scale)-1))*.45/scale;
  }
  const relief = 1.57 - .139*(z+2.1) + ridge*(.785 + .44*rough) + rough*.67
    - .28*sin(x*1.9+z*1.27) + .3*hill(x+2.58,z-2.3,2.68,1.57);
  const slope = .42+max(0,relief-c.y)*.41+.32*noise(x,z);
  const bank = c.y + dx * slope;
  const smoothShore = min(relief,bank) - .13*max(0,1-abs(relief-bank)/.52)**2;
  // A broad, shallow floodplain leaves the channel visible even in oblique
  // views. The upland valley narrows as it approaches the high divide.
  const downstream = smooth(z,crest,foot+.43);
  const inlet = smooth(z,-1.92,-3.34);
  const low = c.y + dx * (.085+.098*noise(x,z));
  const floodplain = mix(low,max(low,smoothShore),smooth(dx,.832,3.2));
  const headwater = mix(c.y+dx*.231,max(c.y+.067*dx,smoothShore),smooth(dx,.47,2.1));
  const y=mix(mix(max(c.y+.04*dx,smoothShore),headwater,inlet),floodplain,downstream);
  if (z>fork+.6) return y;
  const d=abs(x-mouth.x);
  const creek=mouth.y+.375*d+1.54*abs(z-brook(x));
  return mix(y,min(y,creek),smooth(d,.18,.59)*smooth(d,3.55,2.77));
}

class Patch {
  points: number[] = [];
  index: number[] = [];
  vertex(x:number,y:number,z:number) { this.points.push(x,y,z); }
  row(n:number) {
    const start = this.points.length/3 - n;
    if (start < n) return;
    for(let i=start;i<start+n-1;i++) this.index.push(i-n,i,i+1,i-n,i+1,i-n+1);
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(this.points,3));
    g.setIndex(this.index);
    g.computeVertexNormals();
    return g;
  }
}

export function basin(mobile:boolean) {
  const n=mobile?54:104, sections=mobile?126:230;
  const terrain=new Patch(), rock=new Patch(), lake=new Patch(), river=new Patch(), lower=new Patch();
  const edge = [new Patch(), new Patch(), new Patch(), new Patch()];
  const cross = (patch:Patch,x:number,y:number,z:number) => {
    patch.vertex(x,base,z); patch.vertex(x,y,z); patch.row(2);
  };
  const breaks=[-D,-3.45,crest,foot,D];
  const samples=[-D];
  for(let k=1;k<breaks.length;k++) {
    const a=breaks[k-1],b=breaks[k],count=Math.ceil((b-a)/(D*2)*sections);
    for(let i=1;i<=count;i++) samples.push(mix(a,b,i/count));
  }
  for (const [row,z] of samples.entries()) {
    const c=channel(z);
    const w=n*2+9;
    for (let j=0;j<w;j++) {
      const x=j<n ? mix(-W,c.left,j/n) : j>n+8 ? mix(c.right,W,(j-n-8)/n) : mix(c.left,c.right,(j-n)/8);
      const y=elevation(x,z,c);
      terrain.vertex(x,y,z);
      if (j===0 || j===w-1) cross(edge[j===0?0:1],x,y,z);
      if (row===0 || row===samples.length-1) cross(edge[row===0?2:3],x,y,z);
    }
    terrain.row(w);
    const sheet=(patch:Patch)=>{
      patch.vertex(c.left,c.y+.006,z); patch.vertex(c.right,c.y+.006,z); patch.row(2);
    };
    if (z<=-3.44999) sheet(river);
    if (z>=-3.45001 && z<=crest+.0001) sheet(lake);
    if (z>=foot-.0001) sheet(lower);
  }
  for (const strip of edge) {
    const offset=rock.points.length/3;
    rock.points.push(...strip.points); rock.index.push(...strip.index.map(i=>i+offset));
  }
  for(const z of [-D,D]) {
    rock.vertex(-W,base,z);rock.vertex(W,base,z);
  }
  const last=rock.points.length/3;
  rock.index.push(last-4,last-3,last-1,last-1,last-2,last-4);
  const ground=terrain.geometry(), side=rock.geometry();
  // A signed-distance channel follows the actual triangles right to the ridge.
  // This avoids a thin floating ribbon or gaps on steep slopes.
  ground.setAttribute('creek',new Float32BufferAttribute(terrain.points.filter((_,i)=>i%3===0)
    .map((x,j)=>terrain.points[3*j+2]-brook(x)),1));
  side.setAttribute('creek',new Float32BufferAttribute(new Float32Array(rock.points.length/3),1));
  return { terrain:ground, sides:side, lake:lake.geometry(),
    upper:river.geometry(), lower:lower.geometry() };
}
