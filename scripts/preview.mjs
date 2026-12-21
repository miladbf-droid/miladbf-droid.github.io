import { gzipSync } from 'node:zlib';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve,extname,sep } from 'node:path';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
import { base } from '../destination.mjs';

const types = {'.html':'text/html;charset=utf-8','.woff2':'font/woff2','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.pdf':'application/pdf','.xml':'application/xml','.bib':'text/plain;charset=utf-8','.txt':'text/plain'};
export function launch() {
  const channel = !existsSync(chromium.executablePath()) ? 'chrome' : undefined;
  return chromium.launch({channel});
}
export async function serve(port=0) {
  const root = resolve('dist') + sep;
  const server=createServer(async(req,res)=>{
    try {
      const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      if(!path.startsWith(base)) throw Error('outside base');
      const file=resolve(root,path.slice(base.length)+(path.endsWith('/')?'index.html':''));
      if(!file.startsWith(root))throw Error('outside dist');
      const data=await readFile(file);
      const type=types[extname(file)]||'application/octet-stream';
      const compress=/gzip/.test(req.headers['accept-encoding']||'') && /^(text|image\/svg|application\/xml)/.test(type);
      res.writeHead(200,{'Content-Type':type,'Vary':'Accept-Encoding',...(compress?{'Content-Encoding':'gzip'}:{})});
      res.end(compress?gzipSync(data):data);
    } catch {
      res.writeHead(404,{'Content-Type':types['.html']});
      res.end(await readFile(root+'404.html').catch(()=>'Missing file'));
    }
  });
  await new Promise((ok,fail)=>server.once('error',fail).listen(port,'127.0.0.1',ok));
  return {server,url:'http://127.0.0.1:'+server.address().port+base};
}
if(process.argv[2]==='--listen') console.log((await serve(4321)).url);
