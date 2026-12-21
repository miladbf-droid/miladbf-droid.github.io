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
 await page.goto(url);
 // Recompose the home illustration at the social network preview aspect ratio.
 await page.addStyleTag({content:`
   #masthead,.feature,.actions,.lede,#reading,.map header,.papers,#contact,.controls,.markers{display:none!important}
   .hero{width:1080px!important;height:630px!important;padding:0!important;grid-template-columns:43fr 57fr!important}
   .opening{height:630px}
   #atlas{transform:scale(1.46) translateX(107px)}
   .role{font-size:20px!important} h1{font-size:108px!important}
   .intro{padding:0!important} .kicker{font-size:16px!important}
 `});
 await page.evaluate(()=>document.fonts.ready);
 await page.screenshot({path:'dist/social.png'});
 console.log('Generated print CV and social preview');
} finally {await browser.close();server.close()}
