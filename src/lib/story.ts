// The drawing is the initial render. Scroll and explicit stage controls share
// a single normalized timeline. Native scrolling and anchor links always work.
export function initStory(){
 const host=document.querySelector<HTMLElement>('#basin-view')!;
 const story=document.querySelector<HTMLElement>('#watershed')!;
 const steps=document.querySelector<HTMLElement>('#steps')!;
 steps.parentElement!.hidden=false;
 const prompt=document.querySelector<HTMLElement>('#scroll-note')!;
 const buttons=Array.from(steps.querySelectorAll('button'));
 const links=Array.from(story.querySelectorAll<HTMLAnchorElement>('[data-part]'));
 const chapters=Array.from(story.querySelectorAll<HTMLElement>('.chapter'));
 const motion=matchMedia('(prefers-reduced-motion:reduce)');
 const wide=matchMedia('(min-width:926px) and (min-height:640px)');
 let view:ReturnType<typeof import('../scenes/watershed').createWatershed> | undefined;
 let clear=()=>{};
 const pause=document.querySelector<HTMLButtonElement>('#pause-flow')!;
 const hours=Number(new URLSearchParams(location.search).get('storage'));
 const chosen=location.hash==='#watershed'&&Number.isInteger(hours)&&hours>=1&&hours<=24;
 const readout=story.querySelector<HTMLElement>('#routing-value')!;
 pause.onclick=()=>{
   const value=pause.classList.toggle('paused');
   pause.title=value?'Resume water animation':'Pause water animation';
   pause.setAttribute('aria-label',pause.title);
   view?.pause(value);
 };
 let loading=false;
 let previous=-1;
 function showStep(n:number){
  if(n===previous)return;
  previous=n;
  readout.hidden=!chosen||n!==4;
  chapters.forEach((el,i)=>el.hidden=i!==n);
  buttons.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n)));
  prompt.textContent=view&&wide.matches?(n===4?'Scroll to explore':'Scroll to follow'):'Select a stage';
 }
 function reset(){
  clear();view?.dispose();view=undefined;
  pause.hidden=true;
  story.classList.remove('ready','scrolling');
  previous=-1; simple();
 }
 host.addEventListener('watershed-unavailable',reset);
 for(const link of links){
  function point(active:boolean){
   view?.highlight(active?link.dataset.part!:'');
  }
  link.onpointerenter=link.onfocus=()=>point(true);
  link.onpointerleave=link.onblur=()=>point(false);
 }
 async function enhance(){
  if(motion.matches||loading||view||!('WebGL2RenderingContext' in window))return;
  loading=true;
  try {
   const [{createWatershed},{gsap},{ScrollTrigger}]=await Promise.all([import('../scenes/watershed'),import('gsap'),import('gsap/ScrollTrigger')]);
   if(motion.matches)return;
   view=createWatershed(host,id=>links.find(a=>a.dataset.part===id)?.click());
   pause.hidden=false;
   view.pause(pause.classList.contains('paused'));
   if(chosen)view.design({storage:hours});
   gsap.registerPlugin(ScrollTrigger);
   previous=-1;
   const state={p:0};
   let scroll:ReturnType<typeof ScrollTrigger.create>|undefined;
   let manual=false;
   function draw(){
    view?.progress(state.p);
    showStep(Math.round(state.p*4));
   }
   function bind(){
    scroll?.kill();
    gsap.killTweensOf(state);
    story.classList.toggle('scrolling',wide.matches);
    previous=-1; manual=false;
    scroll=ScrollTrigger.create({
      trigger:wide.matches?story:host,
      start:wide.matches?'top top':'center 50%',
      end:wide.matches?()=>'+='+Math.max(1,story.offsetHeight-story.firstElementChild!.clientHeight-Math.max(0,(innerHeight-840)/2)):'bottom top',
      onUpdate:self=>{
       if(manual&&!wide.matches)return;
       gsap.to(state,{p:self.progress,duration:.18,overwrite:true,ease:'power1.out',onUpdate:draw});
      }
    });
    state.p=scroll.progress;draw();
   }
   bind();
   buttons.forEach((button,i)=>{
    button.onclick=()=>{
     manual=true;
     if(wide.matches && scroll){
      window.scrollTo({top:scroll.start+(scroll.end-scroll.start)*i/4,behavior:'smooth'});
     }else{
      gsap.to(state,{p:i/4,duration:.75,ease:'power2.inOut',overwrite:true,onUpdate:draw});
     }
    };
    button.onkeydown=e=>{
     const next=e.key==='ArrowRight'?i+1:e.key==='ArrowLeft'?i-1:e.key==='Home'?0:e.key==='End'?4:-1;
     if(next>=0&&next<buttons.length){e.preventDefault();buttons[next].focus({preventScroll:true});buttons[next].click()}
    };
   });
   if(chosen){
     state.p=1;manual=true;
     if(wide.matches&&scroll)window.scrollTo({top:scroll.end,behavior:'instant'});
     draw();
   }
   wide.addEventListener('change',bind);
   clear=()=>{scroll?.kill();gsap.killTweensOf(state);wide.removeEventListener('change',bind)};
   requestAnimationFrame(()=>{if(view)story.classList.add('ready')});
  }catch{reset()}
  finally{loading=false}
 }
 motion.addEventListener('change',()=>motion.matches?reset():void enhance());
 window.addEventListener('pagehide',e=>{if(!e.persisted)reset()});
 const reveal=()=>{void enhance()};
 // Keep chapter controls functional even when GPU rendering is unavailable.
 function simple(){
  showStep(chosen?4:0);
  buttons.forEach((button,i)=>{
   button.onclick=()=>showStep(i);
   button.onkeydown=e=>{
    const next=e.key==='ArrowRight'?i+1:e.key==='ArrowLeft'?i-1:e.key==='Home'?0:e.key==='End'?4:-1;
    if(next>=0&&next<buttons.length){e.preventDefault();buttons[next].focus({preventScroll:true});buttons[next].click()}
   };
  });
 }
 if(chosen){
  import('./reservoir').then(({simulate,describeChange})=>{
   readout.textContent='Illustrative pulse · '+hours+' h time constant. Peak outflow is '+describeChange(simulate(hours));
  });
 }
 simple();
 // Fetch WebGL only when the reader approaches the illustration.
 const observer=new IntersectionObserver(entries=>{
  if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();reveal()}
 },{rootMargin:'0px 0px -28% 0px'});
 observer.observe(story);
 document.querySelector('a[href="#watershed"]')?.addEventListener('click',reveal);
}
