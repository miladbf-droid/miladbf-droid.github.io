import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { AxeBuilder } from '@axe-core/playwright';
import { launch,serve } from '../scripts/preview.mjs';
import { site,base } from '../destination.mjs';
import { verifyPublications } from './publications.mjs';
import { verifyMap } from './map.mjs';
import { verifyLab } from './lab.mjs';
import { verifyExperiment } from './experiment.mjs';
import { chapter, waitForChapter, verifyStory } from './journey.mjs';

const browser=await launch();
const {server,url}=await serve();
const pageURLs = [...(await readFile('dist/sitemap.xml','utf8')).matchAll(/<loc>([^<]+)<\/loc>/g)].map(([,u])=>{
  assert.ok(u.startsWith(site+base),u);
  return u.replace(site+base,url);
});
const errors=[];
async function open(options={}) {
  const context=await browser.newContext({permissions:['clipboard-read','clipboard-write'],...options});
  const page=await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  return page;
}
async function audit(p){
 const {violations}=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']).analyze();
 for(const v of violations) errors.push([p.url(),v.id,v.nodes.map(n=>[n.target,n.failureSummary]).slice(0,2)]);
}
async function crawl(){
 // Keep all six chapters in the accessibility tree during the full crawl.
 // The separate desktop journey test also audits the moving view.
 const p=await open({reducedMotion:'reduce'});
 const targets=new Set(),ids=new Set();
 for (const u of [...pageURLs,url+'404.html']) {
   await p.setViewportSize({width:1440,height:900});
   await p.goto(u);
   const data=await p.evaluate(async()=>{
     for(const im of document.images){im.loading='eager';await im.decode()}
     await document.fonts.ready;
     return {
       graph:JSON.parse(document.querySelector('script[type="application/ld+json"]')?.textContent||'{}')['@graph'],
       verification:document.querySelector('meta[name="google-site-verification"]')?.content,
       siteName:document.querySelector('meta[property="og:site_name"]')?.content,
       robots:document.querySelector('meta[name="robots"]')?.content,
       heading:document.querySelector('h1')?.textContent?.trim().replace(/\s+/g,' '),
       title:document.title,canonical:document.querySelector('link[rel="canonical"]')?.href,
       ids:[...document.querySelectorAll('[id]')].map(el=>el.id),
       targets:[...document.querySelectorAll('a[href],link[rel="icon"],link[rel="preload"]')].map(a=>a.href),
       social:document.querySelector('meta[property="og:image"]').content
     };
   });
   assert.equal(data.ids.length,new Set(data.ids).size,u+' duplicate id');
   assert.equal(data.social,site+base+(u.startsWith(url+'research/')?'social-water.png':'social.png'));
   if(u===url+'404.html'){
     assert.equal(data.robots,'noindex');
     assert.equal(data.graph,undefined);
   }else{
     assert.equal(data.canonical,u.replace(url,site+base));
     assert.doesNotMatch(data.robots||'',/noindex|none/i);
     const person=data.graph.find(item=>item['@type']==='Person');
     const website=data.graph.find(item=>item['@type']==='WebSite');
     if(u===url)assert.match(data.verification,/^[a-zA-Z0-9_-]+$/);
     assert.equal(website.url,site+base);
     assert.equal(website.name,person.name);
     assert.equal(website.name,data.siteName);
     assert.equal(website.publisher['@id'],person['@id']);
     assert.ok(person.sameAs.some(link=>link.startsWith('https://seas.umich.edu/')));
     if(u===url||u===url+'about/'){
       const page=data.graph.find(item=>item['@type']===(u===url?'WebPage':'ProfilePage'));
       assert.equal(page.mainEntity['@id'],person['@id']);
       assert.equal(page.isPartOf['@id'],website['@id']);
       assert.equal(page.url,data.canonical);
       assert.equal(person.name,data.heading);
       assert.ok(data.title.includes(person.name));
     }
   }
   data.ids.forEach(id=>ids.add(u+'#'+id));
   data.targets.filter(h=>h.startsWith('http://127.0.0.1')).forEach(h=>targets.add(h));
   await audit(p);
   for(const width of [320,375,390,640,768,926,1024,1440,1920]){
     await p.setViewportSize({width,height:900});
     const extra=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
     assert.ok(extra<=1,u+' overflows by '+extra+'px at '+width);
   }
   // A 1440px display at 200% browser zoom fits 720 CSS pixels.
   await p.setViewportSize({width:720,height:450});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await p.setViewportSize({width:390,height:844});
   await audit(p);
   await p.locator('#theme').click();
   await audit(p);
   await p.locator('#theme').click();
   console.log(data.title);
 }
 for(const href of [...targets,url+'social.png',url+'social-water.png',url+'robots.txt',url+'sitemap.xml']){
    assert.ok(href.startsWith(url),'outside base '+href);
    if(href.includes('#')){
     const target=new URL(href);
     target.search='';
     assert.ok(ids.has(target.href),href+' missing fragment');
   }
    const r=await p.request.get(href); assert.equal(r.status(),200,href);
    assert.ok((await r.body()).length>0);
 }
 assert.equal((await p.request.get(url+'bad-path/')).status(),404);
 console.log(targets.size+' local links and assets verified');
 await p.context().close();
}

async function atlasAndNavigation(p,narrow){
 await p.goto(url);
 await waitForChapter(p,'top');
 if(!narrow) await audit(p);
 await p.keyboard.press('Tab');
 assert.ok(await p.locator('.skip:focus-visible').count());
 await p.keyboard.press('Enter');
 await p.locator('main:focus').waitFor();
 await p.goto(url);
 await waitForChapter(p,'top');
 if(narrow){
   assert.ok(await p.evaluate(()=>matchMedia('(prefers-reduced-motion:reduce)').matches));
   await p.locator('#menu').click();
   await p.locator('#primary').waitFor();
   assert.ok(await p.locator('#primary a:focus').count());
   await p.keyboard.press('Escape');
   assert.ok(await p.locator('#menu:focus').count());
   await p.locator('#menu').click();
   await p.locator('#primary a').first().click();
   await p.waitForURL(url+'research/');
   await p.locator('main h1',{hasText:'Research'}).waitFor();
   await p.goBack();
   await p.waitForURL(url);
   await waitForChapter(p,'top');
   assert.equal(await p.locator('#menu').getAttribute('aria-expanded'),'false');
 }
 await p.keyboard.press('Control+k');
 await p.fill('#find input','water lab');
 await p.locator('#find input').press('ArrowDown');
 assert.equal(await p.locator('.results a:focus').getAttribute('href'),base+'lab/');
 await p.keyboard.press('Escape');
 await p.locator('#open-search').click();
 await audit(p);
 await p.locator('dialog[open] input').waitFor();
 await p.keyboard.press('Escape');
 await p.locator('dialog').waitFor({state:'hidden'});
 assert.ok(await p.locator('#open-search:focus').count());
 await p.keyboard.press('/');
 await p.fill('#find input','no possible result here');
 assert.equal(await p.locator('.results a:visible').count(),0);
 await p.fill('#find input','441');
 assert.ok(await p.locator('.results a:visible').count()>=4);
 await p.locator('#find button').click();
 await p.keyboard.press('/');
 await p.fill('#find input','Karaj');
 await p.locator('.results a:visible').first().click();
 await p.waitForURL(url+'publications/#karaj');
 await p.locator('#karaj').waitFor();
 await p.goto(url);
 await chapter(p,'focus');
 const label=p.locator('#focus .pin');
 const selected=p.locator('#reading .sheet:visible');
 const projectLink=id=>selected.locator('a[href="'+base+'research/'+id+'/"]');
 const pick=async (i,fromURL=true)=>{
   await waitForChapter(p,'focus');
   const id=await label.nth(i).getAttribute('data-id');
   await p.locator('#focus .pin[data-id="'+id+'"][aria-pressed="true"]').waitFor();
   assert.equal(await p.locator('#focus .pin[aria-pressed="true"]').count(),1);
   assert.equal(await selected.count(),1);
   await projectLink(id).waitFor();
   if(fromURL)assert.equal(new URL(p.url()).searchParams.get('project'),id);
 };
 assert.equal(await label.count(),4);
 await pick(0,false);
 await label.first().press('ArrowRight');
 await pick(1);
 assert.ok(await label.nth(1).evaluate(el=>el.matches(':focus-visible')));
 await label.nth(2).press('Space');
 await pick(2);
 await p.reload(); await pick(2);
 await p.goBack(); await pick(1);
 await p.goForward(); await pick(2);
 await projectLink('water-quality').click();
 await p.waitForURL(url+'research/water-quality/');
 await p.locator('body[data-page="reading"] main h1').waitFor();
 await p.goBack(); await pick(2);
 for(const i of [3,1,2,0]){
   if(narrow) await label.nth(i).tap();
   else await label.nth(i).click();
   await pick(i);
 }
 await projectLink('reservoir-releases').click();
 await p.waitForURL(url+'research/reservoir-releases/');
 await p.locator('a[href="#experiment"]').click();
 await p.waitForURL(url+'research/reservoir-releases/#experiment');
 await p.locator('#storage-time').waitFor();
 await p.locator('#copy-email').click();
 await p.locator('#copy-status',{hasText:'Email copied'}).waitFor();
 assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),await p.locator('.mail a').textContent());
 await p.locator('.colophon a').click();
 await p.waitForURL(url+'research/reservoir-releases/#top');
 await p.locator('.nav-cv').click();
 await p.waitForURL(url+'cv/');
 await p.locator('#print-cv').waitFor();
 await p.evaluate(()=>window.print=()=>document.body.dataset.print='ok');
 await p.locator('#print-cv').click();
 assert.equal(await p.locator('body').getAttribute('data-print'),'ok');
 const download=p.waitForEvent('download');
 await p.locator('a[download]').click();
 assert.equal((await download).suggestedFilename(),'Milad-Basirifard-CV.pdf');
}
try{
 await crawl();
 console.log('Accessibility findings',JSON.stringify(errors));
 for(const width of [1440,390]){
  const p=await open({viewport:{width,height:900},reducedMotion:width===390?'reduce':'no-preference',hasTouch:width===390});
  await atlasAndNavigation(p,width===390);
  await verifyExperiment(p,url);
  await verifyLab(p,url);
  await p.locator('#view-pulse').click();
  await p.waitForURL('**/?storage=6#watershed');
  await waitForChapter(p,'watershed');
  await p.locator('#routing-value').waitFor({state:'visible'});
  assert.match(await p.locator('#routing-value').textContent(),/6 h time constant/);
  await verifyMap(p,url);
  await verifyStory(p,url,width===390);
  await verifyPublications(p,url);
  console.log(width+'px interactions passed');
  await p.context().close();
 }
 const p=await open({javaScriptEnabled:false,viewport:{width:320,height:720}});
 for(const u of pageURLs){
  await p.goto(u);
  assert.ok(await p.locator('#primary a').first().isVisible());
  assert.ok(await p.locator('main h1').isVisible());
  assert.ok(await p.locator('a[href^="mailto:"]').first().isVisible());
 }
 await p.goto(url);
 assert.equal(await p.locator('#focus .pin').first().getAttribute('href'),base+'research/reservoir-releases/');
 await p.locator('#focus .pin').first().click();
 await p.waitForURL(url+'research/reservoir-releases/');
 await p.locator('#flow-results').waitFor();
 await p.goto(url+'publications/');
 assert.ok(await p.locator('article[data-work]:visible').count()>=14);
 await p.locator('article a[download]').first().waitFor();
 await p.context().close();
 console.log('Static HTML passed');
 assert.deepEqual(errors,[]);
} finally {await browser.close();server.close()}
