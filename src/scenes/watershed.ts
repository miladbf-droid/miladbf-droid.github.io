import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, DirectionalLight, Float32BufferAttribute, Group, HemisphereLight,
  LineDashedMaterial, LineSegments,
  InstancedMesh, Mesh, MeshLambertMaterial, Object3D, OrthographicCamera,
  PlaneGeometry, Raycaster, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { base, basin, channel, crest, D, elevation, foot, pool, smooth, W } from './catchment';
import { land, parameters, water } from './surfaces';
import { simulate } from '../lib/reservoir';

function pineForest(mobile:boolean) {
  let seed=2705;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const count=mobile?104:268;
  const tree=new InstancedMesh(new ConeGeometry(.5,1,mobile?5:7),new MeshLambertMaterial(),count*3);
  const pose=new Object3D(), tint=new Color();
  let i=0;
  for (let n=0;n<count*16&&i<count;n++) {
    const x=(random()-.5)*(2*W-.46),z=(random()-.5)*(2*D-.46);
    const c=channel(z),h=elevation(x,z,c);
    if (h>2.67 || h<c.y+.107 || (z>1.03&&z<2.34&&Math.abs(x-.31)<1.92)) continue;
    if (Math.sin(x*2-z*.83)+Math.cos(z*2.2)+Math.sin(x*.98+z*1.76)<-.35) continue;
    const size=.19+random()*.42, tone=.73+random()*.46;
    for(let j=0;j<3;j++) {
      const r=size*(.51-.102*j);
      pose.position.set(x,h+size*(.18+j*.232)-.02,z);
      pose.scale.set(r,size*.64,r);
      pose.rotation.y = i*.36;
      pose.updateMatrix();
      tree.setMatrixAt(i*3+j,pose.matrix);
      tree.setColorAt(i*3+j,tint.setHex([0x233e34,0x32543f,0x41664b][j]).multiplyScalar(tone));
    }
    i++;
  }
  tree.count=i*3;
  tree.name='terrain';
  return tree;
}

function concreteDam() {
  const pose=new Object3D(), color=new Color();
  const dam=new InstancedMesh(new BoxGeometry(),new MeshLambertMaterial(),120);
  const ink=0x263b3c,stone=0xddd8cc,copper=0xb64d27;
  let count=0;
  function piece(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,r=0) {
    pose.position.set(x+.31,y,crest+z);
    pose.scale.set(w,h,d);
    pose.rotation.x=r;
    pose.updateMatrix();
    dam.setMatrixAt(count,pose.matrix);
    dam.setColorAt(count++,color.setHex(tint));
  }
  piece(0,.741,.233,3.86,1.45,.47,stone);
  piece(0,.762,.425,3.72,1.46,.24,0xc1bab0,-.158);
  for(const sign of [-1,1]) {
    piece(sign*1.23,.741,.535,1.2,1.46,.152,stone,-.211);
    for(let j=0;j<5;j++) piece(sign*(.68+j*.276),.734,.571,.062,1.48,.25,0xa09d93,-.211);
    piece(sign*.613,.799,.664,.118,1.87,.27,stone,-.521);
    piece(sign*1.58,1.71,.22,.418,.424,.41,0xd2cdc3);
    piece(sign*1.58,1.77,.438,.329,.11,.024,ink);
    piece(sign*1.58,1.935,.216,.47,.067,.47,copper);
  }
  piece(0,1.514,.19,4.07,.137,.598,stone);
  piece(0,1.584,.197,4.06,.022,.473,ink);
  for (const z of [-.026,.446]) {
    for (let i=0;i<17;i++) piece(-1.99+i*.249,1.67,z,.019,.17,.019,ink);
    piece(0,1.76,z,4.043,.031,.031,copper);
  }
  for(let i=-1;i<=1;i++) {
    piece(i*.366,1.272,.483,.312,.39,.086,ink);
    piece(i*.366,.68,.846,.295,1.484,.139,0x67bcc2,-.474);
    piece(i*.366,.689,.915,.142,1.456,.027,0xddf8ef,-.474);
    piece(i*.366,.148,1.151,.321,.11,.282,0xc5efed);
  }
  dam.count=count;
  dam.name='dam';
  return dam;
}

export function createWatershed(host:HTMLElement,onPick:(part:string)=>void) {
  const mobile=matchMedia('(max-width:720px), (pointer:coarse)').matches;
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  canvas.style.cssText='display:block;width:100%;height:100%;touch-action:pan-y pinch-zoom';
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:mobile?'low-power':'default'});
  if (!context) throw new Error('WebGL 2 unavailable');
  const renderer=new WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.setClearColor(0,0);
  const camera=new OrthographicCamera(-9,9,6,-6,.1,91);
  const scene=new Scene();
  const state=parameters(), geometry=basin(mobile);
  const mountain=new Mesh(geometry.terrain,land(state)), edges=new Mesh(geometry.sides,land(state,true));
  const reservoir=new Mesh(geometry.lake,water(state,true));
  const upper=new Mesh(geometry.upper,water(state)),lower=new Mesh(geometry.lower,upper.material);
  mountain.name=edges.name='terrain';
  upper.name=lower.name='river';
  reservoir.name='lake';
  const trees=pineForest(mobile),dam=concreteDam();
  const terrain=new Group(),surface=new Group();
  terrain.add(mountain,edges,trees);
  surface.add(upper,lower,reservoir);
  const key=new DirectionalLight(0xfff1d7,2.13);
  key.position.set(-5,9,3);
  scene.add(terrain,surface,dam,key,new HemisphereLight(0xffffff,0xa3b7b8,1.68));
  const rods:number[]=[];
  for(const x of [-1.6,2.22]) {
    const z=crest+.51;
    rods.push(x,elevation(x,z),z,x,2.57,z);
  }
  for(const z of [-3.24,-1.86,-.35,2.81,4.18]) {
    const {left,right,y}=channel(z);
    for(const x of [left,right]) rods.push(x,y,z,x,y+1.43,z);
  }
  const guides=new LineSegments(
    new BufferGeometry().setAttribute('position',new Float32BufferAttribute(rods,3)),
    new LineDashedMaterial({color:0xa44525,transparent:true,dashSize:.074,gapSize:.056,depthWrite:false})
  );
  guides.computeLineDistances();
  scene.add(guides);
  const shadow=new Mesh(new PlaneGeometry(W*2+3,D*2+3), new ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 xy; void main(){xy=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 xy;void main(){vec2 f=abs(xy-.5);float a=(1.-smoothstep(.33,.5,f.x))*(1.-smoothstep(.32,.5,f.y));gl_FragColor=vec4(.044,.081,.068,a*.27);}`,
  }));
  shadow.rotation.x=-Math.PI/2;
  shadow.position.set(.183,base-.053,.1);
  scene.add(shadow);
  const clock=state.phase.value;
  const route=state.routing.value;
  function design({storage}:{storage:number}) {
    // Encode the teaching model's peak reduction and lag into the pulse.
    // The landscape itself is schematic and has no elevation–volume curve.
    const result=simulate(Math.max(1,Math.min(24,storage)));
    route.x=result.reduction/100;
    route.y=result.lagMinutes/480;
  }
  design({storage:6});
  const ray=new Raycaster();
  const pointer=new Vector2(),tilt=new Vector2();
  let width=1,height=1,p=0,active='',hover='',frame=0,last=0;
  let pendingPick=false,disposed=false,visible=true,usable=true,paused=false;
  let previousTime=0;
  let px=0,py=0;
  const targets=[dam,reservoir,upper,lower,mountain,edges];
  // Broaden narrow stream targets in screen space on touch displays, while
  // keeping direct hits on the spillway or the reservoir unambiguous.
  const reaches = [[-D,-3.45],[foot,D]].flatMap(([start,end])=>
    Array.from({length:65},(_,i)=>{
      const z=start+(end-start)*i/64;
      const {left,right,y}=channel(z);
      return new Vector3((left+right)/2,y,z);
    }));
  const screen = new Vector3();
  function queue() {
    if (!disposed&&!frame&&visible&&!document.hidden) frame=requestAnimationFrame(draw);
  }
  function pick() {
    ray.setFromCamera(pointer,camera);
    const point=ray.intersectObjects(targets,false)[0];
    if(mobile&&(!point||point.object.name==='terrain')){
      for (const reach of reaches) {
        screen.copy(reach).applyMatrix4(surface.matrixWorld).project(camera);
        if (Math.hypot((screen.x-pointer.x)*width/2,(screen.y-pointer.y)*height/2)<10) return 'river';
      }
    }
    if (point?.object===mountain && point.face) {
      const {a,b,c}=point.face;
      const field=mountain.geometry.getAttribute('creek');
      if (Math.abs((field.getX(a)+field.getX(b)+field.getX(c))/3)<.07 && point.point.x>-4.42 && point.point.x<1.25) return 'river';
    }
    return point?.object.name || '';
  }
  function draw(time:number) {
    frame=0;
    if (disposed||document.hidden||!visible) return;
    const rate=mobile?1000/20:1000/30;
    if (!paused&&!pendingPick&&time-last<rate-1&&tilt.distanceToSquared(pointer)<.0001) {queue();return;}
    last=time;
    const shade=smooth(p,0,.5),lift=smooth(p,.51,.75)*(1-smooth(p,.75,.99));
    const relief=.713+.287*smooth(p,0,.29);
    terrain.scale.y=surface.scale.y=relief;
    surface.position.y=lift*1.425;
    guides.visible=lift>.31;
    guides.material.opacity=.81*smooth(lift,.31,.92);
    guides.scale.y=lift;
    guides.material.color.setHex(clock.y?0xe8946e:0xa44525);
    const emerge=.64+.36*smooth(p,0,.235);
    dam.scale.y=emerge*relief;
    dam.position.y=pool*(1-emerge)*relief+lift*2.47;
    trees.material.color.setScalar(1);
    trees.material.emissive.setScalar((1-shade)*(.118-.084*clock.y));
    clock.x=shade;
    // Integrate only visible playback time. Pausing preserves the current pulse
    // and viewpoint even when the user moves over the illustration.
    if (!paused && previousTime) clock.z+=Math.max(0,Math.min(.1,(time-previousTime)*.001));
    previousTime=paused?0:time;
    clock.w=smooth(p,.82,.986);
    if (!mobile&&!paused) tilt.lerp(pointer,.14);
    const a=-.513+.136*Math.sin(2*Math.PI*p)+tilt.x*.065;
    const b=.57-.091*Math.sin(1.5*Math.PI*p)-.142*lift+tilt.y*.036;
    const sy=.95+relief*.1+smooth(p,0,.25)*.41+lift*.18;
    const h=Math.max(5.72+lift*.1+1.97*(b-.57)+smooth(p,0,.25)*.68,8.78*height/width);
    camera.right=h*width/height;camera.left=-camera.right;camera.top=h;camera.bottom=-h;
    camera.position.set(39*Math.sin(a)*Math.cos(b),sy+39*Math.sin(b),39*Math.cos(a)*Math.cos(b));
    camera.lookAt(0,sy,0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (pendingPick) {
      scene.updateMatrixWorld();
      hover=pick();
      canvas.style.cursor=hover?'pointer':'';
      pendingPick=false;
    }
    const target=hover||active;
    route.z=['','terrain','lake','river','dam'].indexOf(target);
    dam.material.color.setHex(target==='dam'?0xff7b46:0xffffff);
    renderer.render(scene,camera);
    if(!paused)queue();
  }
  function resize() {
    width=Math.max(1,host.clientWidth);height=Math.max(1,host.clientHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobile?1.5:2,2048/Math.max(width,height)));
    renderer.setSize(width,height,false);
    last=0;queue();
  }
  function theme(){clock.y=Number(document.documentElement.dataset.theme==='dark');queue();}
  function moveTo(e:MouseEvent) {
    const bounds=canvas.getBoundingClientRect();
    pointer.set((e.clientX-bounds.left)/bounds.width*2-1,1-(e.clientY-bounds.top)/bounds.height*2);
  }
  function move(e:PointerEvent){if(e.pointerType==='mouse'){moveTo(e);pendingPick=true;queue();}}
  function leave(){pointer.set(0,0);pendingPick=false;hover='';canvas.style.cursor='';queue();}
  function down(e:PointerEvent){px=e.clientX;py=e.clientY;}
  function click(e:MouseEvent) {
    if (Math.hypot(e.clientX-px,e.clientY-py)>8) return;
    moveTo(e);
    const part=pick();
    if(part)onPick(part);
    if (mobile) pointer.set(0,0);
  }
  function lost(e:Event){e.preventDefault();usable=false;dispose();host.dispatchEvent(new Event('watershed-unavailable'));}
  const observer=new ResizeObserver(resize);
  const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;queue();});
  const colors=new MutationObserver(theme);
  function dispose() {
    if (disposed) return;
    disposed=true;
    cancelAnimationFrame(frame);
    observer.disconnect();intersection.disconnect();colors.disconnect();
    document.removeEventListener('visibilitychange',queue);
    canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerleave',leave);
    canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('click',click);
    canvas.removeEventListener('webglcontextlost',lost);
    for(const object of [...targets,trees,shadow,guides]){object.geometry.dispose();object.material.dispose();}
    dam.dispose();trees.dispose();renderer.dispose();
    if(usable)renderer.forceContextLoss();
    canvas.remove();
  }
  renderer.debug.onShaderError=()=>{usable=false;};
  resize();theme();
  cancelAnimationFrame(frame);draw(performance.now()+60);
  if(!usable||context.isContextLost()){dispose();throw new Error('Watershed rendering unavailable');}
  host.appendChild(canvas);
  observer.observe(host);intersection.observe(host);
  colors.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  document.addEventListener('visibilitychange',queue);
  canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerleave',leave);
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('click',click);
  canvas.addEventListener('webglcontextlost',lost);
  return {
    progress(value:number){p=Math.max(0,Math.min(1,value));last=0;queue();},
    highlight(part:string){active=part;last=0;queue();},
    design(d:{storage:number}){design(d);last=0;queue();},
    pause(value:boolean){
      if (paused===value) return;
      paused=value;
      previousTime=0;
      last=0;
      queue();
    },
    dispose,
  };
}
