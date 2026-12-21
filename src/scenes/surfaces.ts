import { DoubleSide, ShaderMaterial, Vector4 } from 'three';
import { mouth } from './catchment';

export type SceneState = ReturnType<typeof parameters>;
export const parameters = () => ({
  phase: { value:new Vector4(0,0,0,0) }, // shading, dark palette, seconds, pulse strength
  routing: { value:new Vector4(0,0,0,0) }, // reduction, lag, selected component, water displacement
});
const vertex = `
  varying vec3 localPosition;
  varying vec3 normalAt;
  void main() {
    localPosition = position;
    normalAt = normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }`;
const prelude = `
  varying vec3 localPosition;
  varying vec3 normalAt;
  uniform vec4 phase;
  uniform vec4 routing;
  const vec3 accent = vec3(.643,.271,.145);
  float isoline(float v,float w){
    float delta = max(.00001,fwidth(v));
    return (1.-smoothstep(.0,w,abs(fract(v+.5)-.5)/delta)) * (1.-smoothstep(.35,1.,delta));
  }
  float hash21(vec2 p){ return fract(43758.54*sin(dot(p,vec2(127.1,311.7)))); }
`;

// Normals supply relief shading. Isolines are evaluated in the original model
// coordinates so the contour interval stays fixed as the topography lifts.
export function land(state:SceneState, section=false) {
  return new ShaderMaterial({
    side:DoubleSide, uniforms:state, vertexShader:
      'attribute float creek; varying float vCreek;\n'+vertex.replace('localPosition = position;', 'vCreek=creek; localPosition=position;'),
    fragmentShader:prelude+`
    varying float vCreek;
    void main() {
      vec3 p=localPosition;
      vec3 n=normalize(normalAt);
      float h=p.y;
      vec3 ink = vec3(.085,.21,.217);
      vec3 sheet = mix(vec3(.954,.94,.899),vec3(.205,.27,.27),phase.y);
      float sideLight = dot(n,normalize(vec3(-.77,.69,-.47)));
      vec3 meadow = mix(vec3(.737,.775,.647),vec3(.395,.534,.446),smoothstep(.35,2.75,h));
      vec3 rocks = mix(vec3(.538,.53,.465), vec3(.773,.769,.69), smoothstep(2.5,4.25,h));
      float scree = smoothstep(2.3,3.55,h+.84*(1.-n.y));
      vec3 pigment = mix(meadow,rocks,scree);
      float snow = smoothstep(3.27,3.73,h-.65*(1.-n.y)+.16*sin(5.*p.x+2.*p.z));
      pigment = mix(pigment,vec3(.99,.983,.94),snow);
      vec3 c=mix(sheet,mix(pigment,pigment*vec3(.58,.69,.72),phase.y),.26+.74*phase.x);
      c *= (.93+.204*sideLight) + phase.x*(.165*sideLight-.078);
      c = min(c,vec3(.939,.927,.891));
      float indexLine=isoline(h/.66,.99);
      float thinLine=isoline(h/.132,.754);
      float grid=max(isoline(p.x/.74,.61),isoline(p.z/.74,.61));
      vec3 contour = mix(ink,vec3(.875,.894,.796),phase.y*.85);
      c=mix(c,contour,(.53*indexLine+.335*thinLine+.115*grid)*(1.-phase.x*.71));
      if (${section ? 'true' : 'false'}) {
        float layer=h+.073*sin(1.6*p.x+.9*p.z)+.047*sin(1.84*p.z);
        c=mix(vec3(.795,.748,.639),vec3(.321,.365,.34),phase.y)*(.91+.11*abs(n.z));
        c*=.91+.045*sin(layer*17.)+.027*cos(layer*27.);
        c=mix(c,ink,.36*isoline(layer/.195,.84));
        c=mix(c,ink,.46*(1.-smoothstep(-.61,-.55,h)));
      }else{
        float lengthFromStem=abs(p.x-(${mouth.x.toFixed(5)}));
        float streamWidth=max(.016,.061-.014*lengthFromStem);
        float antialias=max(.006,fwidth(vCreek)*.45);
        float channel=(1.-smoothstep(streamWidth-antialias,streamWidth+antialias,abs(vCreek)))
          *(1.-smoothstep(2.37,2.87,lengthFromStem));
        c=mix(c,vec3(.018,.341,.428),channel);
      }
      c+=.011*(hash21(floor(gl_FragCoord.xy))-.5);
      c=mix(c,accent,.19*step(.5,routing.z)*(1.-step(1.5,routing.z)));
      gl_FragColor=vec4(c,1.);
    }`
  });
}

export function water(state:SceneState,pool=false) {
  return new ShaderMaterial({
    side:DoubleSide, uniforms:state, vertexShader:vertex,
    fragmentShader:prelude+`
    void main() {
      vec3 p=localPosition;
      float t=phase.z;
      float along=p.z+.087*sin(p.x*5.-t*.6)+.039*cos(p.x*11.+t);
      float ripple=sin(along*31.-t*1.63)*.5+.5;
      float fine=cos(along*72.-t*1.67+p.x*8.)*.5+.5;
      vec3 c=mix(vec3(.004,.329,.404),vec3(.08,.574,.603),.17+.19*ripple+.14*fine+.22*phase.y);
      c+=vec3(.065,.095,.087)*smoothstep(.81,.98,ripple)*fine;
      c+=vec3(.1,.12,.14)*smoothstep(.82,.97,fine)*smoothstep(.62,.93,ripple);
      float cycle=mod(t/4.7,1.)*7.5-1.5-1.84*routing.y;
      float dist=(p.z-1.82)-cycle;
      float crest=exp(-dist*dist/(.081+.21*routing.x));
      float wake=crest*phase.w*step(1.81,p.z)*(1.-routing.x);
      c=mix(c,vec3(.795,.967,.926),wake);
      float chosen=1.-step(.3,abs(routing.z-${pool?'2.0':'3.0'}));
      c=mix(c,vec3(.86,.465,.206),chosen*.6);
      gl_FragColor=vec4(c,1.);
    }`
  });
}
