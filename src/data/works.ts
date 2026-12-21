import data from './research.json' with { type: 'json' };

export const workTypes = ['Article', 'Preprint', 'Conference', 'Book', 'In preparation'] as const;
export type WorkType = typeof workTypes[number];
export interface Work {
  id: string;
  type: WorkType;
  title: string;
  authors: string[];
  year?: number;
  venue: string;
  detail?: string;
  volume?: number;
  issue?: number;
  pages?: string;
  doi?: string;
  url?: string;
  open?: string;
  project?: string;
  topics: string[];
  topicIds: string[];
  methodIds: string[];
  shortTitle: string;
}


export const {topics, methods, defaultNode, author: me} = data;
const validId = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const nodes = [...topics, ...methods, ...data.works];
const ids = new Set(nodes.map(node => node.id));
if (ids.size !== nodes.length || !ids.has(defaultNode) || nodes.some(node => !validId.test(node.id))) {
  throw new Error('Each research map ID must be unique and the default node must exist.');
}

for (const tag of [...topics, ...methods]) {
  if (!tag.name.trim() || !tag.description.trim() ||
    !data.works.some(w => [...w.topicIds, ...w.methodIds].includes(tag.id))) {
    throw new Error('Missing description or disconnected research map node: ' + tag.id);
  }
}

function names(keys: string[], group: {id: string; name: string}[]) {
  if (new Set(keys).size !== keys.length) throw new Error('Duplicate connection in research.json');
  return keys.map(key => {
    const tag = group.find(t => t.id === key);
    if (!tag) throw new Error('Unknown research map connection: ' + key);
    return tag.name;
  });
}

export const works: Work[] = data.works.map(w => {
  const { keywords, type, ...rest } = w;
  const issue = rest.issue ? '(' + rest.issue + ')' : '';
  const detail = type === 'Article' ? String(rest.volume) + issue + ', ' + rest.pages : rest.detail;
  return {
    ...rest, type: type as WorkType, detail,
    topics: [...names(w.topicIds, topics), ...names(w.methodIds, methods), ...keywords],
  };
});

export function link(w: Work) {
  return w.doi ? `https://doi.org/${w.doi}` : w.url;
}

export function authorLine(w: Work) {
  const authors = w.authors;
  if (authors.length < 2) return authors[0] ?? '';
  return authors.slice(0, -1).join(', ') + ', & ' + authors.at(-1);
}

export function publicationLine(w: Work) {
  if (!w.detail) return w.venue;
  return w.venue + (w.type === 'Book' || w.detail === 'In Persian' ? '. ' : ', ') + w.detail;
}

export function citation(w: Work, includeLink = true) {
  return [
    authorLine(w), w.year && `(${w.year}).`, w.title + '.',
    publicationLine(w) + '.', includeLink && link(w),
  ].filter(Boolean).join(' ');
}

// Conference records are abstracts or papers, with no confirmed proceedings.
// Use @misc rather than asserting publication in a proceedings volume.
export function bibtex(w: Work) {
  if (!w.year || !w.authors.length || w.type === 'In preparation') return '';
  const kind = w.type === 'Article' ? 'article' : 'misc';
  const fields = {
    author: w.authors.join(' and '),
    title: `{${w.title}}`, // Protect acronyms and the original capitalization.
    year: w.year,
    journal: kind === 'article' ? w.venue : undefined,
    volume: w.volume, number: w.issue, pages: w.pages?.replaceAll('–', '--'),
    howpublished: kind === 'misc' ? w.venue : undefined,
    note: w.type === 'Conference' ? w.detail : w.type === 'Preprint' ? 'Preprint' : undefined,
    doi: w.doi, url: link(w),
  };
  const body = Object.entries(fields)
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => `  ${name} = {${String(value).replace(/[&%#_$]/g, '\\$&')}}`)
    .join(',\n');
  return `@${kind}{${w.id}-${w.year},\n${body}\n}\n`;
}


for (const w of works) {
  if (!w.shortTitle.trim() || !w.topicIds.length
    || !workTypes.includes(w.type) || !w.title.trim() || !w.venue.trim() || !w.topics.length
    || (w.type !== 'Book' && !w.authors.includes(me))
    || (!w.year && w.type !== 'Book' && w.type !== 'In preparation')
    || (w.year !== undefined && (!Number.isInteger(w.year) || w.year < 1900 || w.year > new Date().getFullYear() + 1))
    || (w.doi && !/^10\.\d{4,9}\/\S+$/.test(w.doi))
    || (w.type === 'Article' && !(w.pages && w.doi && w.volume))
    || [w.url, w.open].some(url => url && new URL(url).protocol !== 'https:')) {
    throw new Error(`Invalid or duplicate research record: ${w.id}`);
  }

}
