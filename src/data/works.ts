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
}

// Generate the same journal locator for the website, citation and public CV.
function article(w: Omit<Work, 'type' | 'detail'> & {
  year: number; volume: number; pages: string; doi: string;
}): Work {
  const number = w.issue ? `(${w.issue})` : '';
  return { ...w, type: 'Article', detail: `${w.volume}${number}, ${w.pages}` };
}

export const me = 'Basirifard, M.';
const agu = 'AGU Annual Meeting';
const release = 'reservoir-releases';
const quality = 'water-quality';
const demand = 'water-demand';

export const works: Work[] = [
  article({
    id: 'lstm', year: 2026,
    title: 'A hyperparameter tuning strategy for an LSTM model to simulate reservoir outflows: large-scale evaluation across 441 dams in the CONUS',
    authors: [me, 'Zhang, J.', 'Cao, J.', 'Liu, X.', 'Hong, Y.', 'Yang, T.'],
    venue: 'Journal of Hydrology', volume: 679, pages: '136204',
    doi: '10.1016/j.jhydrol.2026.136204', project: release,
    topics: ['Reservoir releases', 'Machine learning', 'Deep learning', 'Bayesian optimization'],
  }),
  article({
    id: 'sanmbr', year: 2026,
    title: 'Data-driven prediction of SAnMBR performance under phenolic shock loads: a comparative machine learning study',
    authors: ['Mousazadehgavan, M.', 'Abdullhadi, B.', me, 'Malekdar, F.', 'Shahi Jouneghani, M.', 'Kamyab Rudsari, A.', 'Ghanbari, R.'],
    venue: 'Earth Systems and Environment', volume: 10, pages: '12607–12623',
    doi: '10.1007/s41748-026-01254-9', project: quality,
    open: 'https://link.springer.com/article/10.1007/s41748-026-01254-9',
    topics: ['Water quality', 'Wastewater treatment', 'Machine learning', 'Bioreactors'],
  }),
  article({
    id: 'mamba', year: 2025,
    title: 'A Mamba-type of deep state space model for reservoir release simulation with a large-scale verification over 441 dams across CONUS',
    authors: ['Zhang, J.', 'Yue, H.', me, 'Cao, J.', 'Yang, T.'],
    venue: 'Journal of Hydrology', volume: 662, pages: '134145',
    doi: '10.1016/j.jhydrol.2025.134145', project: release,
    open: 'https://www.sciencedirect.com/science/article/am/pii/S0022169425014830',
    topics: ['Reservoir releases', 'Machine learning', 'Deep learning'],
  }),
  article({
    id: 'electrochemical', year: 2025,
    title: 'The critical role of artificial intelligence in optimizing electrochemical processes for water and wastewater remediation: a state-of-the-art review',
    authors: ['Mousazadehgavan, M.', 'Hajalifard, Z.', me, 'Afsharghoochani, S.', 'Mirkhalafi, S.', 'Kabdaşlı, I.', 'Hashim, K.', 'Nakouti, I.'],
    venue: 'ACS ES&T Water', volume: 5, issue: 6, pages: '2793–2811',
    doi: '10.1021/acsestwater.5c00238', project: quality,
    open: 'https://researchonline.ljmu.ac.uk/id/eprint/26562/',
    topics: ['Water quality', 'Wastewater treatment', 'Machine learning', 'Review'],
  }),
  article({
    id: 'karaj', year: 2022,
    title: 'Increasing agricultural resilience through combined supply and demand management (Case study: Karaj Reservoir Dam, Iran)',
    authors: ['Yoosefdoost, I.', me, 'Álvarez-García, J.', 'del Río-Rama, M. de la C.'],
    venue: 'Agronomy', volume: 12, issue: 9, pages: '1997',
    doi: '10.3390/agronomy12091997', project: demand,
    open: 'https://www.mdpi.com/2073-4395/12/9/1997',
    topics: ['Water demand', 'Irrigation', 'Climate change', 'Agriculture'],
  }),
  article({
    id: 'operations', year: 2022,
    title: 'Reservoir operation management with new multi-objective (MOEPO) and metaheuristic (EPO) algorithms',
    authors: ['Yoosefdoost, I.', me, 'Álvarez-García, J.'],
    venue: 'Water', volume: 14, issue: 15, pages: '2329',
    doi: '10.3390/w14152329', project: demand,
    open: 'https://www.mdpi.com/2073-4441/14/15/2329',
    topics: ['Water demand', 'Reservoir operations', 'Optimization', 'Climate change'],
  }),
  article({
    id: 'nitrogen', year: 2021,
    title: 'Comparative study on total nitrogen prediction in wastewater treatment plant and effect of various feature selection methods on machine learning algorithms performance',
    authors: ['Bagherzadeh, F.', 'Mehrani, M.-J.', me, 'Roostaei, J.'],
    venue: 'Journal of Water Process Engineering', volume: 41, pages: '102033',
    doi: '10.1016/j.jwpe.2021.102033', project: quality,
    open: 'https://cdr.lib.unc.edu/concern/articles/jw827r448',
    topics: ['Water quality', 'Wastewater treatment', 'Machine learning'],
  }),
  {
    id: 'farmers', type: 'Preprint', year: 2023,
    title: 'An agent-based model for determining the agriculture demand based on farmers’ socio-economic characteristics',
    authors: [me, 'Yoosefdoost, I.'], venue: 'Preprints',
    doi: '10.20944/preprints202311.1628.v1', project: demand,
    open: 'https://www.preprints.org/manuscript/202311.1628/v1',
    topics: ['Water demand', 'Agriculture', 'Agent-based modeling'],
  },
  {
    id: 'qgis', type: 'Book',
    title: 'Application of QGIS in Water Resources and Hydrology',
    authors: [], venue: 'Salehian Publication', detail: 'ISBN 978-622-214-710-5',
    topics: ['Geospatial analysis', 'Hydrology'],
  },
  {
    id: 'agu-tuning', type: 'Conference', year: 2025,
    title: 'Comparative AI techniques for reservoir outflow prediction: hyperparameter tuning and large-scale validation across 441 dams in CONUS',
    authors: [me, 'Zhang, J.', 'Cao, J.', 'Yang, T.'],
    venue: agu, detail: 'New Orleans, LA. Session H106, abstract 1939472', project: release,
    topics: ['Reservoir releases', 'Machine learning'],
  },
  {
    id: 'agu-features', type: 'Conference', year: 2025,
    title: 'Comparative analysis of ML and DL models for reservoir outflow prediction: hyperparameter tuning and feature selection across 441 CONUS dams',
    authors: [me, 'Zhang, J.', 'Cao, J.', 'Yang, T.'],
    venue: agu, detail: 'New Orleans, LA. Session H037, abstract 1939796', project: release,
    topics: ['Reservoir releases', 'Machine learning', 'Deep learning'],
  },
  {
    id: 'agu-state-space', type: 'Conference', year: 2025,
    title: 'A deep state space model for daily reservoir release simulation over the CONUS',
    authors: ['Zhang, J.', me, 'Cao, J.', 'Yang, T.'],
    venue: agu, detail: 'New Orleans, LA. H33D-05', project: release,
    url: 'https://studio.m-anage.com/agu/agu25/meetingapp.cgi/Session/264426',
    topics: ['Reservoir releases', 'Machine learning', 'Deep learning'],
  },
  {
    id: 'sarvestan', type: 'Conference', year: 2023,
    title: 'Quantitative and qualitative analysis of the Sarvestan Aquifer to achieve Sustainable Development Goals (SDGs)',
    authors: [me, 'Ardestani, M.'],
    venue: 'First Conference of Architecture, Civil Engineering, Agriculture, Mining, and Environment',
    detail: 'In Persian',
    topics: ['Groundwater', 'Water quality', 'Sustainability'],
  },
  {
    id: 'thermal', type: 'Conference', year: 2020,
    title: 'Evaluation of the COHERENS model for the impact of thermal effluent from Bandar Abbas Power Plant on water temperature changes: a comparison with field data',
    authors: [me, 'Behrouz, M.'],
    venue: 'First International Engineering & Innovation Conference, University of Tabriz',
    detail: 'In Persian', project: quality,
    topics: ['Water quality', 'Thermal pollution', 'Coastal modeling'],
  },
];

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

const ids = new Set<string>();
for (const w of works) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(w.id) || ids.has(w.id)
    || !workTypes.includes(w.type) || !w.title.trim() || !w.venue.trim() || !w.topics.length
    || (w.type !== 'Book' && !w.authors.includes(me))
    || (!w.year && w.type !== 'Book' && w.type !== 'In preparation')
    || (w.year !== undefined && (!Number.isInteger(w.year) || w.year < 1900 || w.year > new Date().getFullYear() + 1))
    || (w.doi && !/^10\.\d{4,9}\/\S+$/.test(w.doi))
    || (w.type === 'Article' && !(w.pages && w.doi && w.volume))
    || [w.url, w.open].some(url => url && new URL(url).protocol !== 'https:')) {
    throw new Error(`Invalid or duplicate research record: ${w.id}`);
  }
  ids.add(w.id);
}
