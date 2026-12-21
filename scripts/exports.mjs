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
 // Social cards use the same WebGL still as the reduced-motion page.
 await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
 await page.goto(url);
 await page.addStyleTag({content:`
   #journey,.place-label,#masthead .tools,.chapter:not(.intro){display:none!important}
   #masthead .bar{height:116px}
   #main .intro #name{top:125px}
   #main .intro .frame{bottom:68px}
   #main .identity{font-size:27px}
   #main .identity a svg{display:none}
   .brand .discipline{font-size:15px}
 `});
 await page.evaluate(async()=>{await document.fonts.ready;await document.querySelector('#basin-view img').decode()});
 await page.screenshot({path:'dist/social.png'});
 await page.locator('.discipline').evaluate(el=>el.textContent='Water resources & hydrology');
 await page.screenshot({path:'dist/social-water.png'});
 console.log('Generated print CV and social previews');
}finally{await browser.close();server.close()}
