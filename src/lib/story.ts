import {onPage,queryHistory} from './navigation';
import {curve,describeChange,simulate} from './reservoir';

type View=Awaited<ReturnType<typeof import('../scenes/watershed').createWatershed>>;
const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const all=<T extends HTMLElement=HTMLElement>(selector:string)=>Array.from(document.querySelectorAll<T>(selector));
const clamp=(x:number)=>Math.min(1,Math.max(0,x));
function smooth(x:number){const u=clamp(x);return u*u*(3-2*u)}

/** One persistent renderer. Page-specific controls attach only to the current HTML. */
export function initStory(){
 const host=get('basin-view');
 const reduce=matchMedia('(prefers-reduced-motion: reduce), print');
 let view:View|undefined,loading=false,paused=false,progress=0;
 let sync=()=>{};
 let anchors:HTMLElement[]=[],hours=6,selected=-1;
 function controls(){
  const btn=get<HTMLButtonElement>('pause-flow');
  btn.hidden=!view;
  btn.classList.toggle('paused',paused);
  btn.title=paused?'Resume water and daylight animation':'Pause water and daylight animation';
  btn.setAttribute('aria-label',btn.title);
  btn.onclick=()=>{paused=!paused;view?.pause(paused);controls()};
 }
 function fallback(){
  view?.dispose();view=undefined;
  host.classList.remove('ready');controls();sync();
 }
 async function setup(){
  if(reduce.matches){fallback();return}
  if(loading||view||!('WebGL2RenderingContext' in window))return;
  loading=true;
  try{
   const {createWatershed}=await import('../scenes/watershed');
   if(reduce.matches)return;
   view=await createWatershed(host);
   if(reduce.matches){fallback();return}
   view.pause(paused);view.progress(progress);view.anchors(anchors);
   view.highlight(selected);view.design(hours);
   controls();sync();
   requestAnimationFrame(()=>{if(view)host.classList.add('ready')});
  }catch(error){console.warn('Using static watershed.',error);fallback()}
  finally{loading=false}
 }
 host.addEventListener('watershed-unavailable',fallback);
 reduce.addEventListener('change',setup);
 window.addEventListener('pagehide',e=>{if(!e.persisted)view?.dispose()});
 onPage('#main',(_,signal)=>{
   anchors=all('[data-pin]');selected=-1;sync=()=>{};
   view?.anchors(anchors);view?.highlight(-1);controls();
   const body=document.body;
   if(body.dataset.page!=='home'){
    progress=Number(body.dataset.camera)||0;view?.progress(progress);return;
   }
   const labels=all<HTMLAnchorElement>('.pin'),entries=all('.sheet');
   const pins=get('focus'),points=document.querySelector<HTMLElement>('.survey-points')!;
   const update=(i:number)=>{
     selected=i;
     labels.forEach((link,index)=>{
       link.setAttribute('aria-pressed',String(index===i));
       anchors[index].setAttribute('aria-pressed',String(index===i));
       entries[index].hidden=index!==i;
     });
     view?.highlight(i);
   };
   const restore=()=>{
    const slug=new URLSearchParams(location.search).get('project');
    update(Math.max(0,labels.findIndex(a=>a.dataset.id===slug)));
   };
   const write=queryHistory(signal,restore);
   restore();
   labels.forEach((link,i)=>{
     link.setAttribute('role','button');
     const choose=()=>{
       const url=new URL(location.href);
       url.searchParams.set('project',link.dataset.id!);
       url.hash='focus';
       write(url);update(i);
     };
     link.onclick=e=>{
       if(e.metaKey||e.ctrlKey||e.shiftKey)return;
       e.preventDefault();choose();
     };
     anchors[i].onclick=choose;
     link.onkeydown=e=>{
       if(e.key===' '){e.preventDefault();choose();return}
       if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
       e.preventDefault();
       const next=labels[(i+labels.length+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1))%labels.length];
       next.focus({preventScroll:true});next.click();
     };
     // A projected marker moves with the lens. Only preview from a stationary label.
     link.onpointerenter=()=>view?.highlight(i);
     link.onpointerleave=()=>view?.highlight(selected);
   });
   const range=get<HTMLInputElement>('retention'),value=get('routing-value');
   const chosen=Number(new URLSearchParams(location.search).get('storage'));
   hours=Number.isInteger(chosen)&&chosen>0&&chosen<=24?chosen:6;
   range.value=String(hours);
   function tune(){
     hours=range.valueAsNumber;
     const run=simulate(hours);
     document.querySelector('output[for=retention]')!.textContent=hours+' h';
     get('run-curve').setAttribute('d',curve(run,'outflow'));
     value.textContent=hours+' h time constant. Peak outflow is '+describeChange(run);
     view?.design(hours);
   }
   range.oninput=tune;tune();
   range.closest<HTMLElement>('.pulse')!.hidden=value.hidden=false;
   if(!location.hash&&new URLSearchParams(location.search).has('project'))pins.scrollIntoView();

   const chapters=all('.chapter'),frames=all('.chapter .frame'),steps=all<HTMLAnchorElement>('#steps a');
   const hint=document.querySelector<HTMLAnchorElement>('.scroll-hint')!,position=get('position');
   const title=get('name');
   let current=-1,offsets:number[]=[],canPan=false,step=1;
   function present(raw:number){
     const p=Math.max(0,Math.min(5,raw));
     const nearest=Math.round(p);
     // Ease in and out of reading positions. Each view depends on absolute
     // scroll position, so reversals and scrollbar jumps need no playback state.
     const base=Math.floor(p),f=p-base;
     progress=base+smooth((f-.085)/.83);
     view?.progress(progress);
     const showPoints=!!view&&canPan&&innerWidth>=1000&&innerWidth/innerHeight>1.34&&Math.abs(progress-1)<.069;
     if(points.hidden===showPoints)points.hidden=!showPoints;
     if(current!==nearest){
      current=nearest;
      steps.forEach((node,i)=>{if(i===current)node.setAttribute('aria-current','step');else node.removeAttribute('aria-current')});
      position.firstElementChild!.textContent='0'+(current+1);
      hint.href=steps[(current+1)%steps.length].hash;
      const prompt=current===5?'Back to top':current===0?'Scroll to explore':'Next chapter';
      hint.querySelector('b')!.textContent=prompt;
      hint.setAttribute('aria-label',prompt);
      hint.classList.toggle('return',current===5);
     }
     position.style.setProperty('--progress',String(p/5));
     frames.forEach((el,i)=>{
       const delta=p-i;
       // Keep links stationary as soon as native scrolling stops, even while the camera eases.
       const track=.86*(scrollY-offsets[i]);
       const alpha=canPan?1-smooth((Math.abs(delta)-.17)/.35):1;
       el.inert=canPan&&i!==current;
       el.style.opacity=String(alpha);
       el.style.transform=canPan?'translateY('+track+'px)':'';
       el.style.visibility=alpha<.005?'hidden':'';
     });
     const small=canPan?smooth(p/.38):smooth(p/.2);
     const scale=1-.85*small;
     title.style.transform=canPan?'translateY('+(scrollY-step*.086*small)+'px) scale('+scale+')':'';
     title.style.opacity=String(1-smooth((small-.57)/.26));
     title.style.pointerEvents=p>.42?'none':'';
     body.classList.toggle('compact',small>.74);
   }
   function measure(){
    offsets=chapters.map(el=>el.offsetTop);
    offsets[5]=Math.min(offsets[5],document.documentElement.scrollHeight-innerHeight);
    step=offsets[1]-offsets[0];
    canPan=!reduce.matches&&innerHeight>=630&&chapters.every(c=>c.offsetHeight<=step+3);
    sync();
   }
   function sample(y:number){
     if(signal.aborted||!offsets.length)return;
     const i=Math.max(0,Math.min(4,offsets.findLastIndex(h=>h<=y)));
     present(i+(y-offsets[i])/Math.max(1,offsets[i+1]-offsets[i]));
   }
   sync=()=>sample(scrollY);
   // Chapter links update local history without asking the router to replace
   // this document. The browser retains native wheel, touch and keyboard control.
   for(const link of all<HTMLAnchorElement>('a[href^="#"]')){
    if(!steps.some(s=>s.hash===link.hash))continue;
    link.addEventListener('click',event=>{
     if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
     event.preventDefault();
     const dest=new URL(location.href);dest.hash=link.hash;
     write(dest);
     const destination=get(link.hash.slice(1));
     destination?.scrollIntoView({behavior:reduce.matches?'instant':'smooth'});
    },{signal});
   }
   // The router initially measures the next anchor while styles from the
   // previous page may still be present. Settle on the final layout.
   if(document.documentElement.hasAttribute('data-astro-transition')){
    const targetY=scrollY;
    const anchor=get(location.hash.slice(1));
    document.addEventListener('astro:page-load',()=>{
      if(anchor&&document.documentElement.dataset.astroTransition==='forward'&&!history.state?.scrollY)
       anchor.scrollIntoView({behavior:'instant'});
      else window.scrollTo({top:targetY,behavior:'instant'});
      measure();
    },{once:true,signal});
   }
   const resize=new ResizeObserver(measure);
   chapters.forEach(el=>resize.observe(el));
   window.addEventListener('resize',measure,{signal});
   window.addEventListener('pageshow',sync,{signal});
   reduce.addEventListener('change',measure,{signal});
   steps.forEach((link,i)=>{
    link.onkeydown=e=>{
     if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
     e.preventDefault();
     const k=e.key==='Home'?0:e.key==='End'?5:(i+(e.key==='ArrowRight'?1:5))%6;
     steps[k].focus({preventScroll:true});steps[k].click();
    };
   });
   measure();
   signal.addEventListener('abort',()=>resize.disconnect());
   // Native scroll also drives navigation before the optional animation bundle
   // arrives, when offline, and for reduced-motion readers.
   const direct=()=>sync();
   window.addEventListener('scroll',direct,{passive:true,signal});
   Promise.all([import('gsap'),import('gsap/ScrollTrigger')]).then(([{gsap},{ScrollTrigger}])=>{
    if(signal.aborted)return;
    gsap.registerPlugin(ScrollTrigger);
    const travel={fraction:0};
    // A short scrub damps discrete wheel ticks. Reading positions and the
    // backdrop share this timebase, including on direction changes.
    const timeline=gsap.timeline({paused:true}).to(travel,{fraction:1,duration:1,ease:'none',onUpdate:()=>sample(canPan?travel.fraction*offsets[5]:scrollY)});
    const driver=ScrollTrigger.create({start:0,end:()=>Math.max(1,offsets[5]),scrub:reduce.matches?true:.22,animation:timeline,onRefresh:measure});
    timeline.progress(clamp(scrollY/Math.max(1,offsets[5])));
    window.removeEventListener('scroll',direct);
    signal.addEventListener('abort',()=>{driver.kill();timeline.kill()});
    measure();
   }).catch(()=>{/* Native scrolling remains available. */});
 });
 void setup();
}
