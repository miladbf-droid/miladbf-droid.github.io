import {projects,projectURL} from '../data/projects';
import {absolute} from '../lib/urls';
const paths=['','map/','lab/','about/','cv/','publications/','research/',...projects.map(p=>projectURL(p.slug))];
export function GET(){return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>'<url><loc>'+absolute(p)+'</loc></url>').join('')+'</urlset>')}
