import {
  AdditiveBlending, BoxGeometry, BufferGeometry, Color, DoubleSide, Float32BufferAttribute,
  Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, Points, PointsMaterial,
  Quaternion, Vector3,
} from 'three';

// Local origin is the centre of the dam at the upstream edge of the crest.
// The foundation disappears into the banks. Dimensions are illustrative.
const bow = (x: number) => .046 * x * x - .166;
const concrete = 0x94aabd, light = 0xc1ced8, dark = 0x526d81, steel = 0x294254;
const ink = 0x11283c, turquoise = 0x54d6d4, lamp = 0xffe2aa, deck = 0x304657;
const STONE = 0, METAL = 1, TRIM = 2, LAMP = 3, GLASS = 4;
type Clock = { value: number };

/** Merge the arch, abutments, bridge and equipment into one indexed buffer.
 * Subdivide only long members so handrails and concrete follow the same arc.
 */
function structure(mobile: boolean) {
  const positions: number[] = [], colors: number[] = [], uv: number[] = [];
  const finish: number[] = [], indices: number[] = [], halos: number[] = [];
  const solid = new BoxGeometry();
  const span = new BoxGeometry(1,1,1,mobile ? 14 : 28);
  const vertex = new Vector3(), tint = new Color(), join = new Quaternion();
  const axis = new Vector3(0,1,0), direction = new Vector3();
  function block(x:number,y:number,z:number,w:number,h:number,d:number,
    color:number, kind=METAL, slope=0, rotation?:Quaternion) {
    const part = w > .5 ? span : solid;
    const begin = positions.length / 3;
    const source = part.getAttribute('position'), tex = part.getAttribute('uv');
    tint.setHex(color);
    for (let i=0;i<source.count;i++) {
      vertex.fromBufferAttribute(source,i);
      vertex.set(vertex.x*w,vertex.y*h,vertex.z*d);
      if(rotation)vertex.applyQuaternion(rotation);
      const u=x+vertex.x;
      positions.push(u,y+vertex.y,z+vertex.z+bow(u)-slope*vertex.y);
      colors.push(tint.r,tint.g,tint.b);
      uv.push(tex.getX(i),tex.getY(i));
      finish.push(kind);
    }
    for(const v of part.index!.array)indices.push(begin+v);
  }
  function beam(a:number[],b:number[],width:number,color:number,kind=METAL) {
    direction.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const len=direction.length();
    join.setFromUnitVectors(axis,direction.normalize());
    block((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,width,len,width,color,kind,0,join);
  }
  // Vertical intake face behind an inclined downstream apron. Joints mark
  // the individual pours, with darker wet concrete near the tailwater.
  block(0,.668,.155,3.825,1.515,.341,dark,STONE);
  block(0,.687,.403,3.82,1.495,.377,concrete,STONE,.236);
  for (const s of [-1,1]) {
    for(let j=0;j<6;j++) {
      const x=s*(.518+j*.248);
      block(x,.705,.61,.041,1.431,.114,light,STONE,.236);
      block(x+s*.028,.694,.598,.017,1.406,.023,dark,METAL,.236);
      block(x,1.367,-.012,.051,.198,.061,light,STONE);
      block(x,1.333,.682,.057,.134,.091,steel);
      beam([x,1.18,.524],[x,1.385,.741],.028,dark);
    }
    block(s*1.77,.75,.232,.304,1.535,.511,concrete,STONE);
    block(s*1.77,1.48,.24,.353,.059,.57,light,STONE);
    // A service gallery and pipe run on the outer face.
    block(s*1.173,1.394,.625,1.468,.042,.249,steel);
    block(s*1.173,1.413,.74,1.47,.014,.018,turquoise,TRIM);
    block(s*1.18,1.183,.608,1.315,.026,.028,steel);
    block(s*1.18,1.157,.615,1.315,.012,.015,turquoise,TRIM);
    for(let j=0;j<10;j++)block(s*(.474+j*.153),1.444,.733,.012,.086,.012,steel);
    block(s*1.177,1.491,.736,1.472,.013,.014,light);
    for(let j=0;j<3;j++) {
      const x=s*(.675+j*.388);
      block(x,1.347,-.096,.241,.383,.247,concrete,STONE);
      block(x,1.531,-.096,.273,.032,.266,steel);
      block(x,1.343,-.225,.186,.242,.017,ink);
      for(let i=0;i<6;i++)block(x-.076+i*.03,1.343,-.241,.009,.242,.014,dark);
    }
    // Recessed access grooves, maintenance ladder and power conduit.
    for (const a of [-1,1]) block(s*1.384+.039*a,.883,.615,.011,.99,.015,steel,METAL,.236);
    for (let i=0;i<(mobile?9:17);i++) {
      const h=.423+i*(mobile?.111:.056);
      block(s*1.384,h,.625+(.883-h)*.236,.088,.009,.013,light);
    }
    for(const z of [.131,.486])block(s*1.545,1.55,z,.216,.217,.193,light,STONE);
  }
  // Gate bays, divided by four flared intermediate piers.
  for(let i=-1;i<=1;i++) {
    const x=i*.296;
    block(x,1.212,.507,.262,.395,.061,ink);
    block(x,1.314,.546,.23,.181,.022,steel);
    for(let j=0;j<4;j++)block(x,1.254+j*.038,.564,.225,.009,.018,dark);
    block(x,1.236,.56,.236,.018,.034,turquoise,TRIM);
    block(x,1.424,.55,.226,.037,.178,light,STONE);
    block(x,1.478,.523,.109,.073,.118,steel);
    block(x,1.516,.528,.135,.014,.137,light);
    block(x,1.477,.586,.068,.024,.012,lamp,LAMP);
    // Intake trash racks are also legible from over the lake.
    block(x,1.346,-.076,.254,.164,.164,ink);
    for(let j=0;j<9;j++)block(x-.108+j*.027,1.353,-.163,.009,.139,.014,dark);
  }
  for(let i=0;i<4;i++) {
    const x=(i-1.5)*.296;
    block(x,.767,.752,.048,1.351,.179,light,STONE,.368);
    block(x,.765,.842,.052,1.342,.011,dark,METAL,.368);
    block(x,1.45,.363,.091,.342,.428,concrete,STONE);
    block(x,1.435,-.036,.084,.299,.369,light,STONE);
  }
  // Sweeping, raised inspection bridge. The small luminaires and equipment
  // sit outside the clear lane, leaving the deck readable from overhead.
  block(0,1.577,.177,3.91,.065,.379,concrete,STONE);
  block(0,1.618,.177,3.92,.018,.329,deck);
  for(let i=0;i<30;i++)block(-1.878+i*.1295,1.629,.176,.065,.004,.009,light);
  for(const z of [-.015,.369]) {
    block(0,1.534,z,3.93,.055,.044,steel);
    block(0,1.608,z,3.949,.042,.056,light,STONE);
    block(0,1.58,z,3.945,.013,.059,turquoise,TRIM);
    for(let i=0;i<=28;i++)block((i-14)*.138,1.68,z,.011,.117,.012,steel);
    block(0,1.682,z,3.89,.008,.009,dark);
    block(0,1.739,z,3.89,.013,.015,light);
    for(let i=0;i<10;i++)block((i-4.5)*.367,1.489,z,.074,.145,.054,dark);
  }
  for(let i=0;i<8;i++) {
    const x=(i-3.5)*.453;
    const s=i%2?1:-1, z=.177+s*.187;
    block(x,1.762,z,.013,.271,.013,steel);
    beam([x,1.88,z],[x,1.919,z-s*.067],.012,steel);
    block(x,1.92,z-s*.082,.031,.014,.062,steel);
    block(x,1.911,z-s*.082,.029,.008,.055,lamp,LAMP);
    halos.push(x,1.903,z-s*.082+bow(x));
  }
  // Overhanging control rooms at the two abutments, with wraparound glazing.
  for(const s of [-1,1]) {
    const x=s*1.527,z=s===-1?.575:-.202;
    block(x,1.477,z,.308,.318,.253,dark,STONE);
    block(x,1.624,z,.419,.049,.348,light,STONE);
    block(x,1.745,z,.336,.23,.281,steel);
    block(x,1.773,z,.353,.106,.299,0x6d9daa,GLASS);
    for(const end of [-1,1]){
      for(let i=0;i<6;i++)block(x-.17+i*.068,1.775,z+end*.15,.012,.124,.012,ink);
      for(let i=0;i<3;i++)block(x+end*.177,1.775,z-.108+i*.108,.012,.124,.011,ink);
    }
    block(x,1.845,z,.406,.029,.346,turquoise,TRIM);
    block(x,1.868,z,.428,.027,.362,steel);
    block(x+.054,1.919,z,.123,.086,.121,dark);
    block(x+.054,1.96,z,.135,.013,.133,light);
    for(let i=0;i<5;i++)block(x+.054,1.894+i*.013,z+.064,.099,.006,.01,ink);
    block(x-.114,2.006,z,.009,.26,.009,steel);
    block(x-.114,2.142,z,.013,.021,.013,0xf8a45c,LAMP);
  }
  // Compact transformer and three insulated power jumpers on the reservoir side.
  for(const s of [-1,1]) {
    const x=s*.973;
    block(x,1.535,-.178,.229,.092,.172,dark);
    block(x,1.579,-.178,.403,.053,.246,dark);
    block(x,1.68,-.188,.267,.151,.167,steel);
    for(let i=0;i<10;i++)block(x-.116+i*.026,1.679,-.277,.01,.125,.045,dark);
    for(let i=0;i<3;i++) {
      const xt=x-.078+i*.078;
      block(xt,1.797,-.19,.012,.094,.014,ink);
      for(let j=0;j<4;j++)block(xt,1.772+j*.018,-.19,.031,.009,.029,light);
      beam([xt,1.839,-.19],[xt,1.816,-.092],.006,ink);
      beam([xt,1.816,-.092],[xt,1.75,-.037],.006,ink);
    }
  }
  solid.dispose(); span.dispose();
  const mesh=new BufferGeometry();
  mesh.setIndex(indices);
  mesh.setAttribute('position',new Float32BufferAttribute(positions,3));
  mesh.setAttribute('color',new Float32BufferAttribute(colors,3));
  mesh.setAttribute('uv',new Float32BufferAttribute(uv,2));
  mesh.setAttribute('finishType',new Float32BufferAttribute(finish,1));
  mesh.computeVertexNormals();
  return { mesh,halos };
}

// x = daylight, y = low-sun warmth, z = remaining artificial light.
type Lighting = { value: Vector3 };

function pierFinish(reveal:Clock, lighting:Lighting) {
  const material=new MeshLambertMaterial({vertexColors:true});
  material.onBeforeCompile=shader=>{
    shader.uniforms.reveal=reveal;
    shader.uniforms.spillLight=lighting;
    const io='varying vec3 vSite; varying vec2 vPanel; varying float vKind;\n';
    shader.vertexShader=io+'attribute float finishType;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vSite=position;
      vKind=finishType;
      vPanel=uv;`);
    shader.fragmentShader=io+'uniform float reveal;uniform vec3 spillLight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 margin=min(vPanel,1.-vPanel)/max(fwidth(vPanel),vec2(.0001));
      float wire=1.-smoothstep(.1,1.08,min(margin.x,margin.y));
      float scan=clamp(1.39*reveal-.08*vSite.x-.09*vSite.y-.02,0.,1.);
      if(vSite.y>2.34*(reveal+.25)*4.1) discard;
      if(vKind<.5){
        // Water staining, lift joints and slight aggregate variation.
        float streak=sin(vSite.x*163.)*.045+sin(vSite.x*73.82)*.028;
        float coarse=fract(sin(dot(floor(vSite.xy*628.),vec2(12.98,44.03)))*13426.);
        float seam=smoothstep(.91,.992,fract(vSite.y*7.66));
        outgoingLight*=.87+streak+coarse*.095-seam*.114;
        outgoingLight*=.51+.49*smoothstep(.02,.65,vSite.y);
        outgoingLight*=1.-.265*smoothstep(1.048,1.47,vSite.y)*(1.-smoothstep(1.43,1.5,vSite.y));
        vec3 reflected=mix(vec3(.002,.016,.023),vec3(.039,.022,.008),spillLight.y);
        outgoingLight+=reflected*exp(-6.*abs(vSite.y-.24));
      }
      if(vKind>1.5 && vKind<2.5) outgoingLight+=vec3(.005,.246,.232)*spillLight.z;
      if(vKind>2.5 && vKind<3.5) outgoingLight=mix(outgoingLight*.61,diffuseColor.rgb*1.94,spillLight.z);
      if(vKind>3.5) {
        float room=smoothstep(.07,.37,sin(57.*vSite.x+23.*vSite.z));
        vec3 litRoom=mix(vec3(.016,.098,.157),vec3(.74,.617,.357),room*.84+.14);
        vec3 reflection=mix(vec3(.041,.112,.183),vec3(.405,.211,.108),spillLight.y);
        vec3 glazing=outgoingLight*.41+reflection*(.36+.72*vPanel.y+.17*room);
        outgoingLight=mix(glazing,litRoom,spillLight.z);
      }
      vec3 cyan=mix(vec3(.009,.042,.078),vec3(.144,.708,.72),wire);
      outgoingLight=mix(cyan,outgoingLight,smoothstep(.0,1.,scan));
      #include <opaque_fragment>
    `);
  };
  return material;
}

function releases(time:Clock,reveal:Clock,mobile:boolean,lighting:Lighting) {
  const positions:number[]=[], uv:number[]=[],indices:number[]=[];
  const rows=mobile?24:52, columns=mobile?6:14;
  for (let j=-1;j<=1;j++) {
    const first=positions.length/3;
    for(let row=0;row<=rows;row++) {
      const t=row/rows*1.32;
      const f=Math.min(1,t),u=Math.max(t-1,0);
      for(let i=0;i<=columns;i++) {
        const v=i/columns;
        const x=j*.296+(v-.5)*(.224+.032*f+u*.26);
        const z=.385+.337*f+.034*f*f+u*1.24+bow(x)+.166;
        // Accelerating release sheets curve outwards into a short tailrace.
        const y=1.239-.218*f-.877*f*f-.115*u;
        positions.push(x,y,z);
        uv.push(v,t);
        if(row===rows||i===columns)continue;
        const a=first+row*(columns+1)+i,b=a+columns+1;
        indices.push(a,b,a+1,a+1,b,b+1);
      }
    }
  }
  const mesh=new BufferGeometry();
  mesh.setAttribute('position',new Float32BufferAttribute(positions,3));
  mesh.setAttribute('uv',new Float32BufferAttribute(uv,2));
  mesh.setIndex(indices);
  const m=new MeshBasicMaterial({side:DoubleSide,transparent:true,depthWrite:false});
  m.forceSinglePass=true;
  m.onBeforeCompile=shader=>{
    shader.uniforms.seconds=time;
    shader.uniforms.reveal=reveal;
    shader.uniforms.spillLight=lighting;
    const header='varying vec2 vRibbon; varying float bay; uniform float seconds; uniform float reveal;\n';
    shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vRibbon=uv;
      bay=sign(position.x)*step(.148,abs(position.x));
      float a=sin(uv.y*49.-seconds*8.+position.x*26.);
      float b=cos(uv.y*61.-seconds*12.-uv.x*8.);
      transformed.z+=.004*(a+b)*uv.y;
      transformed.y+=.012*(a+b)*smoothstep(.89,1.,uv.y)*(1.-smoothstep(1.,1.32,uv.y));
    `);
    shader.fragmentShader=header+`
      uniform vec3 spillLight;
      float hashFlow(vec2 q) {
        vec3 h=fract(q.xyx*.1031);
        h+=dot(h,h.yzx+33.33);
        return fract((h.x+h.y)*h.z);
      }
      float turbulent(vec2 p) {
        vec2 q=floor(p),f=smoothstep(vec2(.0),vec2(1.),fract(p));
        return mix(mix(hashFlow(q),hashFlow(q+vec2(1,0)),f.x),
          mix(hashFlow(q+vec2(0,1)),hashFlow(q+vec2(1,1)),f.x),f.y);
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float s=vRibbon.x,t=vRibbon.y;
      float stamp=seconds+7.91*bay;
      vec2 uv=vec2(s+13.*bay,t-stamp*1.46);
      float rolling=turbulent(uv*vec2(7.,9.));
      float strand=s+.029*sin(15.*t-stamp*7.+8.*s)+.035*rolling;
      float shine=turbulent(vec2(strand*35.,uv.y*6.));
      float impact=smoothstep(.59,1.05,t);
      float foam=turbulent(uv*vec2(23.,46.)+rolling*2.);
      float bubbles=smoothstep(.25,.86,foam)*impact;
      float lip=.52*(1.-smoothstep(.0,.14,min(s,1.-s)));
      float white=clamp(-.19+shine*.47+.24*rolling+impact*.282+bubbles*.61+lip+.113*t,0.,1.);
      vec3 water=mix(vec3(.004,.174,.28),vec3(.018,.194,.245),spillLight.x);
      vec3 froth=mix(vec3(.783,.96,1.),vec3(.966,.802,.611),.51*spillLight.y);
      outgoingLight=mix(water,froth,white);
      diffuseColor.a=smoothstep(.06,.69,reveal)*(1.-smoothstep(1.,1.26+.12*foam,t))
                    *smoothstep(.002,.051,min(s,1.-s));
      #include <opaque_fragment>
    `);
  };
  return new Mesh(mesh,m);
}

function particles(time:Clock,reveal:Clock,lights?:number[],mobile=false) {
  const dots=lights??[],seed:number[]=[];
  if(!lights) {
    for(let i=0;i<(mobile?104:323);i++) {
      const r=(i*17%43)/43;
      dots.push((i%3-1)*.296+(r-.5)*.256,.151,.735+.03*Math.sin(i));
      seed.push((i*101%311)/311,(i*27%131)/131,(i*41%163)/163);
    }
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(dots,3));
  const m=new PointsMaterial({color:lights?0xffdda4:0xcffaff,size:lights?.459:.046,
    transparent:true,depthWrite:false,blending:AdditiveBlending,opacity:lights?.57:.39});
  if(!lights)geometry.setAttribute('randomness',new Float32BufferAttribute(seed,3));
  m.onBeforeCompile=shader=>{
    shader.uniforms.seconds=time;
    shader.uniforms.reveal=reveal;
    if(!lights) {
      shader.vertexShader='uniform float seconds;attribute vec3 randomness;\n'+shader.vertexShader
        .replace('#include <begin_vertex>',`
          #include <begin_vertex>
          float f=fract(seconds*(.92+randomness.y*1.56)+randomness.x);
          transformed.x+=(randomness.z-.5)*.15*f;
          transformed.z+=f*(.107+.162*randomness.y);
          transformed.y+=f*(.27+.63*randomness.z)*(1.-f)-.04*f;
        `);
    }
    shader.fragmentShader='uniform float reveal;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        float r=length(gl_PointCoord-.5)*2.;
        diffuseColor.a*=smoothstep(.23,.78,reveal)*pow(max(0.,1.-r),${lights?'3.72':'1.09'});
        #include <opaque_fragment>
      `);
  };
  const result=new Points(geometry,m);
  result.renderOrder=3;
  result.raycast=()=>{};
  return result;
}

export function createSpillway(mobile:boolean) {
  const group=new Group();
  group.name='dam';
  group.position.set(.31,0,1.26);
  const time={value:0},reveal={value:-.25},lighting={value:new Vector3(0,0,1)};
  const {mesh,halos}=structure(mobile);
  const concrete=new Mesh(mesh,pierFinish(reveal,lighting));
  concrete.castShadow=concrete.receiveShadow=true;
  const gates=releases(time,reveal,mobile,lighting);
  gates.renderOrder=2;
  const lamps=particles(time,reveal,halos),spray=particles(time,reveal,undefined,mobile);
  const pieces=[concrete,gates,lamps,spray];
  for (const p of pieces) {p.name='dam'; group.add(p);}
  group.visible=false;
  return {
    group,
    update(progress:number,seconds:number,daylight=0,warm=0) {
      group.visible=progress>=1;
      reveal.value=Math.max(-.25,Math.min(1,(progress-1.25)/.75));
      time.value=seconds;
      const day=Math.max(0,Math.min(1,daylight)),gold=Math.max(0,Math.min(1,warm));
      // Photocell response across twilight. A darkening scene reverses smoothly.
      const dusk=Math.max(0,Math.min(1,(.72-day)/.64));
      const glow=dusk*dusk*(3-2*dusk);
      lighting.value.set(day,gold,glow);
      lamps.material.opacity=.57*glow;
      lamps.visible=glow>.001;
      spray.material.opacity=.39-.145*day;
    },
    dispose() {
      group.removeFromParent();
      for(const p of pieces) {p.geometry.dispose();p.material.dispose();}
      group.clear();
    },
  };
}
