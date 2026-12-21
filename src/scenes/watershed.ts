import {
 CatmullRomCurve3, Color, DirectionalLight, Fog, HemisphereLight, InstancedMesh, Matrix4, Mesh,
 PerspectiveCamera, PlaneGeometry, Scene, SphereGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import {basin,channel,elevation,generator,mix,smooth} from './catchment';
import {land,needles,parameters,sky,water} from './surfaces';
import {simulate} from '../lib/reservoir';
import {createSpillway} from './spillway';
import {sunlight} from './daylight';

function forest(mobile:boolean,state:ReturnType<typeof parameters>){
 const random=generator(789);
 const count=mobile?4200:10800;
 const trees=new InstancedMesh(new PlaneGeometry(1,1).translate(0,.5,0),needles(state),count);
 const mat=new Matrix4();
 let i=0;
 for(let trial=0;trial<count*4 && i<count;trial++){
   const z=random()*29-17.8,c=channel(z),side=random()<.5?-1:1;
   const gap=.06+random()**1.63*4.6,x=side<0?c.left-gap:c.right+gap;
   if(Math.sin(z*3+x)+Math.cos(4*x-z)+Math.sin(x*7+z*5)<-.7||Math.abs(z-1.54)<.93)continue;
   const y=elevation(x,z,c);
   if(y>2.9||y<c.y+.048)continue;
   const h=(.07+random()**2*.205)*Math.min(1,.64+gap*.78);
   mat.makeScale(h*(.28+random()*.24),h,1);
   mat.setPosition(x,y-.044,z);
   trees.setMatrixAt(i++,mat);
 }
 trees.count=i;
 return trees;
}

// Intermediate control points keep the lens clear of mountains even on fast reversals.
function path(values:number[][]){
 return new CatmullRomCurve3(values.map(v=>new Vector3(...v)),false,'catmullrom',.36);
}
const eye=path([
 [0,2.83,-6.18], [1.4,4.2,-6.85], [3.05,7.9,-4.75],
 [4.55,4.48,2.62], [2.1,3.42,5.89], [-2.37,6.58,5.03],
 [-.38,12.45,.9], [2.16,7.6,3.55], [1.28,2.04,7.42],
 [-.11,1.82,10.45], [1.28,1.04,14.25]
]);
const aim=path([
 [.03,2.13,-14], [-.57,1.6,-10.37], [-.11,1.11,-1.49],
 [.4,1.38,1.15], [-.9,1.1,1.77], [.08,.87,1.03],
 [1.69,1.1,-1.14], [1.44,.45,1.12], [-.24,1.44,3.42],
 [1.55,1.46,5.1],[1.59,1.12,7.52]
]);
const features=[new Vector3(.31,1.54,1.53),new Vector3(-.44,1.32,-4.2),new Vector3(.27,1.33,-.51),new Vector3(-1.84,1.52,-1.97)];
// Let the first HTML paint and input events run between CPU-intensive setup steps.
const yieldFrame=()=>new Promise<void>(resolve=>setTimeout(resolve,0));
export async function createWatershed(host:HTMLElement){
 const handheld=matchMedia('(max-width:720px), (pointer:coarse)').matches;
 const canvas=document.createElement('canvas');
 const context=canvas.getContext('webgl2',{antialias:!handheld,alpha:false,powerPreference:handheld?'low-power':'default'});
 if(!context)throw Error('No WebGL 2');
 // A software WebGL context may be available even without a GPU. Keep the
 // same camera path and shader effects with a smaller mesh and pixel budget.
 const info=context.getExtension('WEBGL_debug_renderer_info');
 const software=!!info && /swiftshader|llvmpipe|softpipe|software rasterizer|basic render driver/i.test(
   context.getParameter(info.UNMASKED_RENDERER_WEBGL));
 const mobile=handheld||software;
 const pixels=software?290000:mobile?725000:1660000;
 const renderer=new WebGLRenderer({canvas,context});
 const scene=new Scene(),camera=new PerspectiveCamera(52,1,.035,130);
 await yieldFrame();
 const state=parameters(),mesh=basin(mobile);
 await yieldFrame();
 const terrain=new Mesh(mesh.land,land(state)),surface=new Mesh(mesh.river,water(state));
 const dome=new Mesh(new SphereGeometry(85,32,24),sky(state));
 dome.frustumCulled=false;dome.renderOrder=4;
 const pines=forest(mobile,state),dam=createSpillway(mobile);
 await yieldFrame();
 const key=new DirectionalLight(0xd8fbff,2);
 const fill=new HemisphereLight(0xd4eeff,0x62829a,1.4);
 const fog=new Fog(0x528897,3,23);
 scene.fog=fog;
 scene.add(dome,terrain,surface,pines,dam.group,key,fill);
 const sunColor=new Color(0xfff3d9),amber=new Color(0xffac67);
 const dayFog=new Color(0xb9ddec),duskFog=new Color(0xffb680);
 let lightTime=0;
 function illuminate(){
  const {day,warm,x,y,z}=sunlight(lightTime);
  state.day.value=day;state.warm.value=warm;
  state.sun.value.set(x,y,z).normalize();
  key.position.set(-5,9,3).normalize().lerp(state.sun.value,day).normalize();
  key.color.setHex(0xd8fbff).lerp(sunColor,day).lerp(amber,warm);
  key.intensity=2+day*1.55;
  fill.intensity=1.4+day*1.08;
  fog.color.setHex(0x528897).lerp(dayFog,day).lerp(duskFog,.7*warm);
 }
 const pointer=new Vector2(),tilt=new Vector2(),look=new Vector3(),point=new Vector3();
 let frame=0,prev=0,progress=0,paused=false,dirty=true,destroyed=false,unusable=false;
 let focus=-1,target=-1,width=1,height=1;
 let focusAmount=0,markers:HTMLElement[]=[];
 function queue(){
  if(!destroyed&&!frame&&!document.hidden)frame=requestAnimationFrame(render);
 }
 function invalidate(){dirty=true;queue()}
 function resize(){
   width=Math.max(1,host.clientWidth);height=Math.max(1,host.clientHeight);
   renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobile?1.4:1.5,Math.sqrt(pixels/(width*height))));
   renderer.setSize(width,height,false);
   camera.aspect=width/height;invalidate();
 }
 function render(time:number){
  frame=0;
  if(destroyed||document.hidden)return;
  const moving=tilt.distanceToSquared(pointer)>.00005||(target<0?focusAmount>.01:target!==focus||focusAmount<.99);
  if(!dirty&&!moving&&time-prev<(software?83:mobile?49:32)){if(!paused)queue();return}
  dirty=false;
  // Interpolate by elapsed time, so a slow frame cannot strand the controls
  // between camera targets. Discard long gaps after a backgrounded tab.
  const elapsed=prev?time-prev:0;
  const ticks=Math.max(.25,Math.min(15,elapsed/16.67));
  const delta=Math.max(0,Math.min(65,elapsed));prev=time;
  const p=progress;
  const u=state.phase.value;
  u.y=p;
  if(!paused){
    u.x+=delta*.001;
    lightTime+=Math.max(0,elapsed)*.001;
  }
  illuminate();
  const tall=1-smooth(camera.aspect,.67,1.41);
  eye.getPoint(p*.2,camera.position);aim.getPoint(p*.2,look);
  const research=smooth(p,.58,.95)*(1-smooth(p,1.1,1.4));
  const lab=smooth(p,1.6,1.92)*(1-smooth(p,2.16,2.48));
  camera.fov=51+9*tall+7*lab*tall+(13+16*tall)*research;
  const full=smooth(width,790,927);
  // Clear the two-column topic list when it widens at compact desktop widths.
  const horizontal=.219+.028*(1-smooth(width,1100,1170));
  camera.setViewOffset(width,height,width*horizontal*research*full,height*.183*research*(1-full),width,height);
  camera.position.y+=tall*(lab*.54+research*.44);
  look.x+=tall*(.86*lab+.94*research);
  look.y-=tall*(1.31*lab+.75*research+.51*smooth(p,3.72,4)*(1-smooth(p,4,4.75)));
  if(focus!==target&&focusAmount<.02)focus=target;
  const strength=target===focus&&focus>=0?1:0;
  focusAmount=mix(focusAmount,strength,1-Math.pow(.81,ticks));
  if(Math.abs(focusAmount-strength)<.003)focusAmount=strength;
  if(focus>=0){
   point.copy(features[focus]);
   look.lerp(point,focusAmount*research*.16);
   camera.position.lerp(point,focusAmount*research*.074);
  }
  tilt.lerp(pointer,1-Math.pow(.9,ticks));
  if(tilt.distanceToSquared(pointer)<.00005)tilt.copy(pointer);
  camera.position.x+=tilt.x*.054;
  camera.position.y+=tilt.y*.035;
  camera.lookAt(look);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  dome.position.copy(camera.position);
  pines.visible=p<2.75||p>3.26;
  dam.update(p,u.x,state.day.value,state.warm.value);
  if(research>0)markers.forEach((el,i)=>{
    point.copy(features[i]).project(camera);
    el.style.left=((point.x+1)*50).toFixed(2)+'%';
    el.style.top=((1-point.y)*50).toFixed(2)+'%';
  });
  renderer.render(scene,camera);
  if(!paused||moving)queue();
 }
 function move(e:PointerEvent){
  if(paused||mobile||e.pointerType!=='mouse')return;
  pointer.set(2*e.clientX/width-1,1-2*e.clientY/height);queue();
 }
 function leave(){pointer.set(0,0);queue()}
 function visibility(){
   cancelAnimationFrame(frame);frame=0;prev=0;
   if(!document.hidden)invalidate();
 }
 function design(hours:number){
  const result=simulate(hours),u=state.phase.value;
  u.z=result.reduction/100;u.w=result.lagMinutes/480;invalidate();
 }
 const observer=new ResizeObserver(resize);
 function dispose(){
   if(destroyed)return;
   destroyed=true;
   cancelAnimationFrame(frame);
   observer.disconnect();
   document.removeEventListener('pointermove',move);document.removeEventListener('pointerleave',leave);
   document.removeEventListener('visibilitychange',visibility);
   canvas.removeEventListener('webglcontextlost',lost);
   for(const o of [terrain,surface,dome,pines]){o.geometry.dispose();o.material.dispose()}
   dam.dispose();pines.dispose();state.grain.value.dispose();
   renderer.dispose();canvas.remove();
   if(!context?.isContextLost())renderer.forceContextLoss();
 }
 function lost(event:Event){
  event.preventDefault();dispose();
  host.dispatchEvent(new Event('watershed-unavailable'));
 }
 renderer.debug.onShaderError=(gl,program,vs,fs)=>{
   unusable=true;
   console.warn(gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs));
 };
 await renderer.compileAsync(scene,camera);
 resize();design(6);
 cancelAnimationFrame(frame);render(performance.now());
 if(unusable||context.isContextLost()){dispose();throw Error('Unable to draw watershed')}
 host.appendChild(canvas);
 canvas.addEventListener('webglcontextlost',lost);
 observer.observe(host);
 document.addEventListener('pointermove',move);document.addEventListener('pointerleave',leave);
 document.addEventListener('visibilitychange',visibility);
 return {
  progress(p:number){progress=Math.max(0,Math.min(5,p));invalidate()},
  highlight(i:number){target=i;invalidate()},
  anchors(list:HTMLElement[]){markers=list;invalidate()},
  pause(value:boolean){paused=value;prev=0;if(value)leave();invalidate()},
  design,dispose
 };
}
