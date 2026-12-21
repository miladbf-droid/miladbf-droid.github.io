import {absolute} from '../lib/urls';
export function GET(){return new Response('User-agent: *\nAllow: /\nSitemap: '+absolute('sitemap.xml')+'\n')}
