import {readFile,writeFile} from 'node:fs/promises';
import {launch,serve} from './preview.mjs';
const licenses=await Promise.all(['@fontsource-variable/newsreader','@fontsource-variable/ibm-plex-sans','@fontsource/ibm-plex-mono'].map(async name=>
 name+'\n'+await readFile('node_modules/'+name+'/LICENSE','utf8')));
await writeFile('dist/font-licenses.txt',licenses.join('\n\n'));
const browser=await launch();
const {server,url}=await serve();
try {
 const page=await browser.newPage({viewport:{width:1200,height:630}});
 await page.emulateMedia({media:'print'});
 await page.goto(url+'cv/');
 await page.evaluate(()=>document.fonts.ready);
 await page.pdf({path:'dist/Milad-Basirifard-CV.pdf',preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false,tagged:true});
 await page.emulateMedia({media:'screen'});
 // Each composition uses the same vector artwork as its corresponding page.
 for(const water of [false,true]){
  await page.goto(url);
  await page.emulateMedia({colorScheme:'light',reducedMotion:'reduce'});
  await page.evaluate(isWater=>{
   const artwork=document.querySelector(isWater?'#atlas':'.poster');
   const sheet=document.createElement('div');
   sheet.className='preview';
   sheet.innerHTML='<div><p class="kicker">University of Michigan</p><h1>Milad<br>Basirifard<span>.</span></h1><p>'+(isWater?'Hydrology & machine learning':'Environment & sustainability')+'</p></div>';
   artwork.classList.add('export-illustration');
   sheet.append(artwork);
   document.body.replaceChildren(sheet);
  },water);
  await page.addStyleTag({content:`
    .preview{display:grid;grid-template-columns:430px 1fr;padding:0 48px;align-items:center;gap:12px;height:630px;border-bottom:9px solid var(--copper)}
    .preview>div:first-child{position:relative;z-index:2}
    .preview h1{font:530 96px/.96 var(--sans);letter-spacing:-.075em;margin:28px 0}
    .preview span{color:var(--copper)}
    .preview .kicker{font-size:16px}
    .preview p:last-child{font-size:24px}
    .preview img.export-illustration{position:static;width:100%;height:auto;opacity:1}
    #reading,.map header,.controls,.markers,.compass{display:none!important}
  `});
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(im=>im.decode()))});
  await page.screenshot({path:water?'dist/social-water.png':'dist/social.png'});
 }
 console.log('Generated print CV and social previews');
} finally {await browser.close();server.close()}
