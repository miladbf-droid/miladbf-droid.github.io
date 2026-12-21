// A conceptual drainage network. Each line runs from its source to a junction.
export const rivers = [
  [[188,-24],[207,9],[202,25],[223,36],[225,56],[252,70],[241,84],[268,98],[276,119],[304,140],[302,158],[322,169],[321,185],[342,192],[348,209],[370,226]],
  [[702,-20],[664,10],[639,9],[613,28],[588,35],[596,48],[568,58],[545,80],[520,84],[511,104],[484,113],[479,133],[449,141],[437,166],[414,182],[403,202],[370,226]],
  [[-18,257],[67,270],[98,261],[127,291],[152,288],[171,305],[196,305],[227,325],[255,314],[271,329],[301,321],[315,304],[340,309],[365,295],[389,295],[419,273]],
  [[798,188],[735,200],[718,219],[684,225],[666,242],[644,243],[625,264],[598,270],[587,289],[563,289],[554,309],[526,313],[512,328],[488,339]],
];
export const neck = [[370,226],[390,232],[402,247],[419,273]];
export const stem = [[419,273],[439,293],[454,305],[449,322],[467,334],[488,339]];
export const outlet = [[488,339],[501,359],[537,363],[548,386],[586,376],[607,395],[602,421],[642,436],[656,454],[691,460],[714,482],[748,486],[775,516]];
export const lake = [[367,221],[391,227],[405,222],[411,206],[416,209],[413,228],[422,237],[435,236],[452,211],[451,226],[440,237],[443,252],[465,248],[474,252],[454,262],[444,275],[460,290],[487,296],[478,301],[456,297],[451,305],[436,309],[432,296],[421,292],[412,291],[399,280],[376,278],[357,259],[375,266],[386,265],[384,249],[367,239],[352,241],[361,230]];
export function rng(seed) {
  return () => ((seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296);
}
export function stream(points,seed=10,rough=.15) {
  const random = rng(seed);
  function segment(a,b) {
    const dx=b[0]-a[0],dy=b[1]-a[1];
    if(dx*dx+dy*dy<10) return [a];
    const d=rough*(random()*2-1);
    const c=[a[0]+dx/2+d*dy,a[1]+dy/2-d*dx];
    return [...segment(a,c),...segment(c,b)];
  }
  return [...points.slice(1).flatMap((p,i)=>segment(points[i],p)),points.at(-1)];
}
export function line(p) {
  const point=a=>a.map(v=>+v.toFixed(1)).join(',');
  if(p.length<3)return 'M'+p.map(point).join(' ');
  const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  return 'M'+point(p[0])+'Q'+p.slice(1,-1).map((v,i)=>point(v)+' '+point(i===p.length-3?p.at(-1):mid(v,p[i+2]))).join(' ');
}
// Integer, relative steps keep the transparent hit paths small.
export function compact(points) {
  let a=0,b=0;
  return 'm'+points.map(([x,y])=>{
    const i=Math.round(x), j=Math.round(y);
    const step=(i-a)+' '+(j-b);
    a=i;b=j;
    return step;
  }).join(' ').replaceAll(' -','-');
}
export const lakePath=line(stream([...lake,lake[0]],41,.245))+'Z';
export const channels = [...rivers,neck,stem,outlet].map((p,i)=>stream(p,16+i,i===6?.063:.107));
export const routes = [[0,4,5,6],[1,4,5,6],[2,5,6],[3,6]];
