// Small, original two-colour landscapes and process plates.
import {writeFileSync} from 'node:fs';
import {line,stream,rng} from '../src/lib/rivers.mjs';
const rand=rng(7732);
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const ink='#103d47',deep='#075669',water='#27858a',mist='#abc8bc',pale='#e9ebd9',rust='#b94f29',paper='#f8f7f1';
const circle=(x,y,r,fill,stroke='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'"/>';
const sun=(x,y,r)=>circle(x,y,r,rust)+ '<g opacity=".35" stroke-width=".65">'+many(10,i=>circle(x,y,r+5+i*4+.48*i*i,'none',rust))+'</g>';
const path=(d,fill='none',stroke='none',sw=1,extra='')=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" '+extra+'/>';
function plate(file,art){
 const defs=['rotate(36)','rotate(-44)','rotate(90)','rotate(-10)'].map((t,i)=>'<pattern id="h'+i+'" width="3.2" height="5" patternUnits="userSpaceOnUse" patternTransform="'+t+'"><path d="M1 0V5" stroke="'+(i===1?ink:paper)+'" stroke-width=".8"/></pattern>').join('');
 writeFileSync('public/'+file+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 348"><defs>'+defs+'<path id="pine" d="M0 -24L-3 -16L-1 -17L-5 -10L-2 -11L-6 -4L-1 -5V0H1V-5L6 -4L2 -11L5 -10L1 -17L3 -16Z"/></defs><path fill="'+pale+'" d="M0 0H600V348H0Z"/>'+art+'</svg>');
}
function ridge(points,c,hatch,trees=0) {
 const edge=points.slice(1).flatMap((pt,i)=>Math.abs(points[i][0]-pt[0])>180?[points[i]]:stream([points[i],pt],Math.round(rand()*1000),.195).slice(0,-1)).concat([points.at(-1)]);
 const d=line(edge)+'L600 355H0Z';
 return path(d,c,ink,.65)+(trees?'<g fill="'+c+'">'+edge.filter((_,i)=>i%2===0).map(([x,y])=>'<use href="#pine" transform="translate('+x.toFixed(1)+' '+(y+5).toFixed(1)+') scale('+(trees*(.3+rand())).toFixed(2)+')"/>').join('')+'</g>':'')+path(d,'url(#h'+hatch+')','none',1,'opacity=".46"');
}
function ripples(y,n,width,c=paper){
 return path(many(n,()=>{const x=~~(rand()*610),v=~~(rand()*width)+y;return 'M'+x+' '+v+'h'+~~(4+rand()**2*71)}),'none',c,.9,'opacity=".59"')
}
const sky=sun(192,83,37)+path('M0 44H118M70 53H166M100 56H143M270 59H467M256 62H401M385 29H560M450 32H570M0 90H69M15 93H93','none',paper,2);
const mountains=ridge([[0,78],[38,100],[84,77],[141,120],[187,113],[202,131],[250,95],[272,105],[327,58],[373,94],[429,71],[475,104],[533,81],[600,106]],mist,0)
 +path('M278 103L327 58L373 94L350 86L333 73L337 90L324 79L316 92L318 76Z',paper)
 +ridge([[0,133],[56,105],[155,148],[200,137],[260,157],[321,110],[335,119],[397,99],[492,142],[555,89],[600,119]],'#78a699',1)
 +ridge([[0,92],[68,131],[122,148],[162,152],[228,174],[295,162],[353,173],[420,139],[466,128],[506,124],[600,66]],'#457878',0,.52);
const lake=path('M0 165H600V348H0Z',water)+ripples(166,380,86);
const banks=ridge([[0,120],[56,136],[100,164],[144,169],[247,182],[213,186],[84,188],[156,204],[216,218],[600,260]],'#245c60',1,.6)
 +ridge([[0,258],[410,226],[442,202],[510,186],[358,176],[450,169],[495,145],[560,140],[600,126]],'#245c60',0,.7);
const wall='M111 202Q300 258 493 202L422 305Q298 331 183 305Z';
const dam=path(wall,'#d8dac6',ink,1.5)+path(wall,'url(#h3)')+
 path('M120 194Q300 251 485 194L493 202Q300 258 111 202Z',paper,ink,1)+
 many(17,i=>{
  const x=146+i*19,y=230-.00076*(x-300)**2;
  return path('M'+x+' '+~~y+'l'+~~((300-x)*.38)+' 96','none',ink,1.05);
 })+many(6,i=>{
 const x=245+i*19;
 return path('M'+x+' 236v35h13v-35z',ink)+path('M'+x+' 250l-5 56h23l-5 -56Z','#83bdbb',paper,1)+path('M'+x+' 250l-5 56h23l-5 -56Z','url(#h3)');
 })+path('M210 298Q300 282 396 297L548 350H110Z',water)+ripples(299,150,50);
const foreground=ridge([[0,158],[39,178],[90,174],[123,200],[172,212],[216,268],[258,303],[188,319],[178,339],[600,360]],ink,0,1.3)+
 ridge([[0,360],[416,345],[453,325],[359,301],[399,269],[433,212],[479,217],[517,185],[571,176],[600,163]],ink,1,1.5);
plate('dam',sky+mountains+lake+banks+dam+foreground);
const arrow=(x,y,c)=>path('M'+x+' '+y+'h57m-12 -10l12 10l-12 10','none',c,2);
// A low shoreline for the Great Lakes, with a navigational light and islands.
const distantShore=ridge([[0,130],[85,152],[190,141],[290,167],[380,176],[454,159],[508,152],[600,126]],mist,0,.32)
 +ridge([[0,148],[110,147],[211,184],[305,180],[361,192],[447,181],[540,162],[600,166]],'#608b83',1,.32);
const light=path('M135 198L144 92H168L179 198Z',paper,ink,2)+
 path('M168 93L179 198H162L161 93Z','url(#h3)')+
 path('M140 131H172L174 151H139Z',rust,ink)+
 path('M139 95H173V88H139ZM145 88V70H167V88ZM139 70L156 56L173 70ZM156 56V49',ink,ink)+
 path('M149 87V74H155V87ZM158 87V74H163V87Z',pale)+
 path('M108 191V165H143V191Z',paper,ink)+path('M101 165L124 151L146 165Z',rust,ink);
plate('flood-forecasting',sun(415,122,44)+distantShore+light+
 path('M280 68q6 0 9 6q4 -6 10 -5M312 57q5 0 7 4q2 -4 7 -4M304 86q3 0 5 3q2 -3 6 -3','none',ink,1.8)+
 ridge([[0,130],[47,159],[104,189],[183,188],[284,211],[353,216],[406,223],[496,189],[600,173]],ink,0,.65)+
 path('M0 214H600V348H0Z',deep)+ripples(215,450,140)+
 path('M0 293L50 276L115 286L158 260L213 275L255 265','none',paper,3)+
 many(5,i=>path('M255 265q75 '+(-71+i*17)+' 129 '+(-20+i*12)+'t99 '+(-12+i*6)+'t120 '+(-20+i*7),'none',i===0?'#ffb99b':paper,2.3,'stroke-dasharray="'+[0,7,0,4,10][i]+'"'))+circle(255,265,6,rust,paper));
plate('water-demand',sky+mountains+lake+path('M0 192L318 176L600 200V348H0Z',mist)+
 many(12,i=>path('M0 '+(199+i*16)+'L600 '+(140+i*9)+'v'+(6+i/4)+'L0 '+(210+i*16)+'Z',[deep,'#a2b39a','#c6844d','#518580'][i%4],paper,1))+
 path('M171 183L424 239L155 348H235L469 240L192 181Z',water,paper,4)+
 path('M171 183L424 239L155 348H235L469 240L192 181Z','url(#h2)')+
 path('M367 196L600 270V283L350 198ZM0 224L600 343V355L0 232Z',paper,ink,.7));
const tank='M158 88V267Q300 315 442 267V88';
plate('water-quality',sun(90,70,26)+path('M0 295H600M0 306H600M0 319H600','none',mist,1)+
 path('M0 120H196V156','none',ink,21)+path('M0 120H196V156','none',water,17)+arrow(40,120,paper)+
 path(tank,'#ceded2',ink,4)+path('M160 145Q182 136 201 145T250 145T300 145T350 145T400 145T440 145V265Q300 310 160 265Z',water)+
 path(tank,'url(#h2)')+many(74,()=>circle(171+~~(rand()*142),160+~~(rand()*101),~~(rand()*4)+1,'none',paper))+
 path('M373 202V74H600','none',ink,17)+path('M373 202V74H600','none',mist,13)+arrow(488,74,ink)+
 path('M333 118H411V238H333Z',pale,ink,2)+many(10,i=>path('M'+(338+i*7)+' 122v112','none',deep,3))+
 many(5,i=>path('M25 '+(225+i*6)+'q12 8 24 0t24 0t24 0M488 '+(225+i*6)+'q12 8 24 0t24 0t24 0','none',water,1.2)));
