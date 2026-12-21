import { BackSide, DataTexture, LinearFilter, LinearMipMapLinearFilter, RepeatWrapping, ShaderMaterial, Vector4 } from 'three';
import {generator} from './catchment';

export function parameters(){
 const rnd=generator(6708);
 const pixels=Uint8Array.from({length:256*256*4},()=>rnd()*256);
 const grain=new DataTexture(pixels,256,256);
 grain.wrapS=grain.wrapT=RepeatWrapping;
 grain.generateMipmaps=true;
 grain.magFilter=LinearFilter;grain.minFilter=LinearMipMapLinearFilter;grain.needsUpdate=true;
 // Time, camera progress, peak attenuation, lag.
 return {grain:{value:grain},phase:{value:new Vector4(0,0,0,0)},day:{value:0}};
}

const shared=`
 uniform sampler2D grain;
 uniform vec4 phase;
 uniform float day;
 varying vec3 world;
 #define t phase.x
 #define chapter phase.y
 float fieldNoise(vec2 coord){return texture2D(grain,(coord+.5)/256.).r;}
 float ramp(float a,float b,float x){return smoothstep(a,b,x);}
 float stripe(float x,float width){
    float dx=max(.0001,fwidth(x));
    return (1.-smoothstep(.0,dx*width,abs(fract(x+.5)-.5)))*(1.-smoothstep(.31,1.2,dx));
 }
 float mapMode(){return ramp(2.44,2.88,chapter)*(1.-ramp(3.2,3.86,chapter));}
 float gridMode(){return ramp(.22,.86,chapter)*(1.-ramp(1.27,1.85,chapter));}
 vec3 haze(vec3 c,vec3 pos){
   float d=distance(cameraPosition,pos);
   float surveyMap=mapMode();
   float depth=d*(1.-.76*surveyMap);
   float fog=1.-exp(-max(0.,depth-2.1)*(.059+day*.009));
   vec3 mist=mix(vec3(.115,.315,.44),vec3(.47,.71,.79),ramp(5.,32.,depth));
   mist+=day*vec3(.11,.128,.15);
   float low=exp(-max(0.,pos.y-1.6)*.86);
   float seam=fieldNoise(pos.xz*.58)*.18+.82;
   float veil=low*ramp(4.,15.,depth)*seam;
   c=mix(c,mist,fog);
   return mix(c,vec3(.59,.88,.94),veil*.44);
 }
`;
const vertexShader=`
 attribute vec2 field;
 varying vec3 world;
 varying vec3 N;
 varying vec2 data;
 void main(){
   world=position; N=normal; data=field;
   gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
 }
`;

type State=ReturnType<typeof parameters>;
export function sky(uniforms:State){
 return new ShaderMaterial({uniforms,side:BackSide,depthWrite:false,vertexShader:`
 varying vec3 world;
 void main(){world=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:shared+`
 void main(){
   vec3 v=normalize(world);
   float y=max(v.y,0.);
   vec2 uv=v.xz/(y+.16);
   float band=exp(-y*6.2);
   vec3 c=mix(vec3(.015,.045,.098),vec3(.145,.356,.52),exp(-y*3.9));
   c=mix(c,vec3(.57,.795,.864),band*band);
   c+=day*vec3(.075,.14,.18);
   float n=0.;
   vec2 u=uv*vec2(3.,13.);
   n+=fieldNoise(u)*.54;
   n+=fieldNoise(u*2.3)*.26;
   n+=fieldNoise(u*4.47)*.13;
   n+=fieldNoise(u*9.6)*.07;
   c+=ramp(.32,.83,n)*exp(-y*9.)*vec3(.32,.375,.38);
   vec2 star=v.xy*154.+v.z*73.;
   vec2 rand=texture2D(grain,(floor(star)+.5)/256.).gb;
   vec2 p=fract(star)-.5;
   float speck=exp(-dot(p,p)*177.)*step(.91,rand.x)*rand.y;
   c+=speck*.64*ramp(.12,.4,y)*(1.-day*.72);
   c+=.006*(texture2D(grain,gl_FragCoord.xy/256.).r-.5);
   gl_FragColor=vec4(c,1.);
 }`});
}
export function land(uniforms:State){
 return new ShaderMaterial({uniforms,vertexShader,fragmentShader:shared+`
 varying vec3 N;
 varying vec2 data;
 void main(){
  vec3 n=normalize(N);
  vec2 uv=world.xz+world.y*vec2(.45,.32);
  float rock=fieldNoise(uv*14.)*.46+fieldNoise(uv*42.)*.32+fieldNoise(uv*120.)*.22;
  float lit=max(0.,dot(n,normalize(vec3(-.83,.46,-.73))));
  float relief=world.y-data.y;
  float slope=1.-n.y;
  float summit=ramp(1.28,3.95,relief+rock*.77-slope*.9);
  vec3 dark=mix(vec3(.009,.052,.086),vec3(.035,.106,.15),rock);
  vec3 bright=mix(vec3(.047,.204,.237),vec3(.38,.58,.67),summit);
  vec3 c=mix(dark,bright,(.12+.88*lit)*(.47+.89*rock));
  c+=vec3(.15,.24,.26)*pow(max(0.,rock-.12),2.)*(.22+lit);
  c*=.76+.24*ramp(.0,.3,data.x);
  c+=day*vec3(.035,.065,.078);
  float cart=mapMode(),wire=gridMode();
  vec2 grid=world.xz*4.;
  float iso=stripe(world.y*11.,.87);
  float bold=stripe(world.y*2.2,1.);
  float mesh=max(stripe(grid.x,1.),stripe(grid.y,1.));
  float dots=step(.34,mesh)*min(stripe(grid.x,2.),stripe(grid.y,2.));
  vec3 ink=vec3(.204,.769,.75);
  c=mix(c,vec3(.014,.077,.105),.85*max(cart,wire*.82));
  c+=ink*(iso*(.064+wire*.106+cart*.14)+bold*(.087+.18*wire));
  c+=ink*(mesh*.24*wire+dots*(.45*wire+cart*.73));
  // A pair of small tributaries follows the actual triangulated surface.
  float bank=data.x;
  float brook=world.z+bank*.62+.113*sin(5.2*bank)+.063*sin(10.31*bank);
  float channel=min(abs(brook+.89),abs(brook+4.22));
  float feeder=abs(brook+.89-max(0.,bank-.8)*.65);
  channel=min(channel,feeder);
  float tributary=(1.-ramp(.012,.03+fwidth(brook),channel))*(1.-ramp(1.6,3.2,bank));
  c+=ink*tributary*(.48+.29*wire);
  c+=ink*.24*(1.-ramp(.0,.036,bank));
  gl_FragColor=vec4(haze(c,world),1.);
 }`});
}

export function water(uniforms:State){
 return new ShaderMaterial({uniforms,vertexShader,fragmentShader:shared+`
 varying vec2 data;
 void main(){
   float edge=min(data.x,1.-data.x)*data.y;
   vec2 q=world.xz;
   vec2 a=q*vec2(2.,14.)+vec2(.11,-.74)*t;
   float waves=fieldNoise(a)*.48+fieldNoise(a*2.27+vec2(.26*t,t*.82))*.28
              +fieldNoise(a*5.48-vec2(.43*t,t*.3))*.16+fieldNoise(a*13.7)*.08;
   vec3 v=normalize(cameraPosition-world);
   float grazing=1.-max(v.y,0.);
   float gloss=clamp(grazing*grazing+.48*(waves-.5),.0,1.);
   float sheen=exp(-pow(abs(data.x-.55)*3.1,2.))*(.53+waves*.88);
   float lake=ramp(1.55,4.,data.y);
   float reflection=ramp(.0,.67,edge+waves*.35-.13);
   float ripple=fieldNoise(q*vec2(31.,142.)+t*.3);
   float streak=ramp(.41,.76,.8*waves+.2*ripple);
   vec3 c=mix(vec3(.022,.12,.192),vec3(.055,.51,.56),gloss*.88+.1);
   c=mix(c,vec3(.71,.965,.992),gloss*sheen*(.46+streak*.39));
   c+=vec3(.041,.165,.172)*waves+vec3(.65,.86,.91)*ramp(.56,.86,waves)*(.11+gloss*.62)*ripple;
   c*=mix(.25,1.,reflection); c*=1.-lake*.18;
   c+=vec3(.087,.29,.28)*(1.-ramp(0.,.044,edge))*(.55+waves);
   float line=(data.x+.009*sin(q.y*5.-t+data.x*5.)+.005*waves)*16.;
   float trace=stripe(line,.92)*ramp(.28,.75,fieldNoise(vec2(floor(line+.5),q.y*1.5-t*.68)));
   float streams=1.-ramp(1.8,3.2,data.y);
   float survey=max(gridMode(),mapMode());
   c=mix(c,vec3(.046,.43,.455),survey*.69);
   c+=vec3(.43,.91,.872)*trace*(.115+survey*.72)*streams;
   float outflow=step(1.82,q.y);
   float peak=2.+mod(t*.84-phase.w,7.);
   float pulse=exp(-pow(abs(q.y-peak)*2.8,2.))*(1.-phase.z);
   c+=vec3(.49,.81,.88)*pulse*outflow*(.47+.53*waves);
   // Fine, advected flecks follow the stream coordinate, even through bends.
   vec2 cell=vec2(34.*data.x,12.*q.y-3.65*t);
   vec2 jitter=texture2D(grain,(floor(cell)+.5)/256.).gb;
   vec2 d=(fract(cell)-.5)*vec2(1.,.68);
   float fleck=(1.-smoothstep(.01,.078+fwidth(cell.x)*.55,length(d)))*step(.86,jitter.g);
   c+=vec3(.66,.97,.92)*fleck*streams*(.55+.45*sin(t*2.+jitter.x*25.))*ramp(.03,.25,edge);
   c+=day*vec3(.078,.084,.085);
   gl_FragColor=vec4(haze(c,world),1.);
 }`});
}

export function needles(uniforms:State){
 return new ShaderMaterial({uniforms,vertexShader:`
 varying vec3 world;
 varying vec2 plane;
 varying float tint;
 void main(){
   vec3 root=instanceMatrix[3].xyz;
   float h=instanceMatrix[1].y;
   world=root+vec3(viewMatrix[0][0],0.,viewMatrix[2][0])*position.x*instanceMatrix[0].x+vec3(0.,h*position.y,0.);
   plane=uv;
   tint=fract(dot(root.xz,vec2(26.24,79.5)));
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,fragmentShader:shared+`
 varying vec2 plane;
 varying float tint;
 void main(){
   vec2 p=plane;
   float tail=1.-p.y;
   float fan=fract(tail*6.2+tint*.43);
   float edge=tail*(.25+.18*fan+fieldNoise(vec2(plane.y*57.,tint*115.))*.154);
   if(p.y<.11)edge=.034;
   if(abs(p.x-.5)>edge) discard;
   vec3 c=mix(vec3(.008,.038,.059),vec3(.075,.19,.202),(.8-p.x*.65)*(.32+tint*.4)*(.55+p.y*.45));
   c+=.064*day;
   gl_FragColor=vec4(haze(c,world),1.);
 }`});
}
