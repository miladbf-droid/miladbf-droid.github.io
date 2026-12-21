import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY } from 'd3';
import type { SimulationNodeDatum } from 'd3';
import { citation, methods, topics, works, type Work } from '../data/works';

export interface Point extends SimulationNodeDatum {
  id: string;
  kind: 'Method' | 'Topic' | 'Work';
  name: string;
  abbr?: string;
  description: string;
  work?: Work;
  number?: string;
  x: number;
  y: number;
}
export interface Edge { source: Point; target: Point }
const normalize = (s:string) => s.normalize('NFD').toLowerCase().replace(/\p{M}/gu, '')
  .replaceAll('ı', 'i').replace(/[’']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const catalog = works.map((work, i) => ({
  work, number: String(i + 1).padStart(2, '0'),
  text: normalize([citation(work), work.shortTitle, ...work.topics].join(' ')),
}));

// A filter acts on works. Keep every concept explaining a matching work, and
// remove disconnected nodes. A work keeps its number when the subset changes.
export function network(query:string, type:string, topic:string) {
  const terms = normalize(query).split(' ');
  const records = catalog.filter(({work:w, text}) =>
    (!type || w.type === type) && (!topic || w.topicIds.includes(topic)) &&
    terms.every(word => text.includes(word)));
  const tags: Point[] = [];
  for (const [kind, group] of [['Topic', topics], ['Method', methods]] as const) {
    for (const tag of group) {
      if (records.some(({work:w}) => (kind === 'Topic' ? w.topicIds : w.methodIds).includes(tag.id))) {
        tags.push({...tag, kind, x:NaN, y:NaN});
      }
    }
  }
  const papers: Point[] = records.map(({work, number}) => ({
    work, number, id: work.id, name: work.shortTitle, kind:'Work', description:work.title, x: NaN, y: NaN,
  }));
  const edges: Edge[] = papers.flatMap(source =>
    [...source.work!.topicIds, ...source.work!.methodIds].map(id => ({
      source, target: tags.find(tag => tag.id === id)!,
    })));
  return {papers, tags, points: [...tags, ...papers], edges};
}
export type Network = ReturnType<typeof network>;

// Resolve each graph deterministically before painting. This avoids a burst of
// motion at startup and makes reduced-motion and ordinary layouts identical.
export function arrange({points, edges}: Network, width: number, height: number) {
  if (!points.length) return;
  const aspect = width / height;
  for (const p of points) {
    p.x = p.y = NaN;
    p.vx = p.vy = 0;
  }
  forceSimulation<Point>(points).stop()
    .force('connections', forceLink<Point,Edge>(edges).distance(85).strength(.42))
    .force('charge', forceManyBody().strength(-430))
    .force('x', forceX().strength(.07 / aspect))
    .force('y', forceY().strength(.07 * aspect))
    .force('collide', forceCollide<Point>(d => d.work ? 28 : 42).iterations(3))
    .tick(240);
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  const max = Math.min(1, (points.length / 15) ** .45);
  const wide = (width - 78) * max, tall = (height - 84) * max;
  for (const p of points) {
    p.x = (width - wide) / 2 + wide * (p.x - x0) / (Math.max(...xs) - x0 || 1);
    p.y = (height - tall) / 2 + tall * (p.y - y0) / (Math.max(...ys) - y0 || 1);
    p.vx = p.vy = 0;
  }
  // Fitting to a narrow viewport can bring neighbors too close together.
  // Resolve collisions in screen coordinates, preserving room for taps.
  const packing = forceSimulation<Point>(points).stop()
    .force('packing', forceCollide<Point>(p => p.work ? 22 : 30).iterations(3));
  for (let i=0;i<32;i++) {
    packing.tick();
    for (const p of points) {
      p.x = Math.max(24,Math.min(width-24,p.x));
      p.y = Math.max(25,Math.min(height-25,p.y));
    }
  }
}

export function labelText(p:Point,width:number) {
  return width<520 && p.abbr ? p.abbr : p.name;
}

// Try eight label positions. Avoid neighboring markers and previously placed
// labels. On small screens the selected point always gets first choice.
export function labelPositions(points:Point[], active:string, width:number, height:number, scale:number) {
  const boxes = points.map(p => ({x:p.x-15/scale, y:p.y-15/scale, w:30/scale, h:30/scale}));
  const labels = new Map<string, {x:number; y:number}>();
  const ordered = [...points].sort((a,b)=>Number(b.id===active)-Number(a.id===active));
  for (const p of ordered) {
    if (p.work) continue;
    const w = (labelText(p,width).length * 6.55 + 9) / scale;
    const h = 17 / scale;
    const side = p.x > width/2 ? -1 : 1;
    const directions = [[0,1],[0,-1],[side,0],[-side,0],[side,1],[side,-1],[-side,1],[-side,-1]];
    check: for (const offset of [0,7,13,20]) for (const [dx,dy] of directions) {
      for (const shift of [0, -w*.25, w*.25]) {
        const x = Math.min(width-w-4, Math.max(4, p.x - w/2 + dx * (w/2+(15+offset)/scale) + (dy ? shift : 0)));
        const y = p.y - h/2 + dy * (h/2+(16+offset)/scale);
        if (y < 2 || y+h > height-2) continue;
        if (boxes.some(b=>x < b.x+b.w && x+w > b.x && y < b.y+b.h && y+h > b.y)) continue;
        boxes.push({x,y,w,h});
        labels.set(p.id,{x:x+w/2-p.x,y:y+h/2-p.y});
        break check;
      }
    }
  }
  return labels;
}
