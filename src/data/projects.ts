import {works} from './works';

export interface Project {
  slug:string;
  label:string;
  title:string;
  question:string;
  contribution:string;
  scope:string;
  summary:string;
  sections:[string,string][];
  caption:string;
  paper?:string;
}
export const projects:Project[]=[
  {
    slug:'reservoir-releases', label:'Reservoir operations', title:'Reservoir operations and river flow',
    question:'How do reservoirs shape the flow of a river?',
    contribution:'I model reservoir releases for flood control, irrigation and hydropower.',
    scope:'Hydrology · Machine learning', paper:'lstm',
    summary:'Water can spend hours or months in a reservoir before it flows downstream. I model how storage and release decisions change the timing and volume of river flow.',
    sections:[
      ['Modeling managed rivers','My experience covers hydrological and hydraulic modeling, reservoir simulation and the evaluation of machine learning models. I work with time series to understand how rivers respond to changes in water supply and demand.'],
      ['Water management','In engineering practice, I have modeled reservoir operations for flood control, irrigation and hydropower. Each use places different demands on the same stored water.']
    ],
    caption:'A reservoir holds water between the upstream river and the downstream channel. The dam controls how quickly water leaves.'
  },
  {
    slug:'flood-forecasting',label:'Flood forecasting',title:'Forecasting floods under uncertainty',
    question:'How can we anticipate floods when forecasts disagree?',
    contribution:'My expertise includes hydrological modeling, flood risk assessment and ensemble forecasting.',
    scope:'Hydrological forecasting',
    summary:'A forecast can give a range of possible outcomes. I use hydrology and machine learning to understand what that range means for flood risk.',
    sections:[
      ['Forecast uncertainty','My interests include hybrid models that connect physical descriptions of the water cycle with patterns learned from data. I also work with ensemble forecasts, which show how the outlook changes across a range of possible conditions.'],
      ['Climate variability','My background in water resources engineering includes assessing how changes in climate affect water availability, river flow and the risk of floods and droughts.']
    ],
    caption:'Several possible futures branch from a common starting point. The curves illustrate uncertainty and carry no measured values.'
  },
  {
    slug:'water-quality',label:'Water quality',title:'Water quality and treatment systems',
    question:'What can water quality measurements tell us?',
    contribution:'I use environmental models and machine learning to assess water quality and wastewater treatment.',
    scope:'Environmental engineering',paper:'sanmbr',
    summary:'Water quality changes as water moves through natural and engineered systems. I use environmental data to understand those changes and evaluate treatment performance.',
    sections:[
      ['Environmental modeling','My training in sea and coastal pollution gave me experience with water temperature modeling and comparing simulations with field measurements.'],
      ['Wastewater treatment','I apply machine learning to water quality prediction. My experience includes selecting useful measurements, comparing models and assessing how well their predictions match observations.']
    ],
    caption:'Comparing water before and after treatment helps describe how a system performs.'
  },
  {
    slug:'water-demand',label:'Water demand',title:'Water supply and irrigation demand',
    question:'How can water supplies meet changing demand?',
    contribution:'I work on reservoir management, irrigation demand and water availability under a changing climate.',
    scope:'Water resources planning',paper:'karaj',
    summary:'Water managers need to know when people will need water as well as how much will be available. I bring experience in both sides of that question.',
    sections:[
      ['Water availability','My engineering experience includes assessing surface water supplies and the effects of climate variability on storage and streamflow.'],
      ['Planning for irrigation','My work connects reservoir operations with agricultural water demand. I use modeling and optimization to explore trade-offs between the water available and the needs of farms.']
    ],
    caption:'Irrigation connects reservoir supply to the water needs of crops throughout the growing season.'
  }
];
export const featured = ['reservoir-releases','flood-forecasting','water-quality'];
export const recent = ['lstm','sanmbr','mamba'];
export const projectURL = (slug:string) => 'research/' + slug + '/';
export function lookup(slug:string) {
  const match=projects.find(p=>p.slug===slug);
  if(!match) throw new Error('Unknown project '+slug);
  return match;
}
export function record(id:string) {
  const match=works.find(w=>w.id===id);
  if(!match) throw new Error('Unknown work '+id);
  return match;
}
if (new Set(projects.map(p=>p.slug)).size!==projects.length) throw new Error('Duplicate project');
for (const p of projects) {
  if (!/^[a-z]+(-[a-z]+)*$/.test(p.slug) || !p.question || !p.title || !p.summary || !p.sections.length || !p.caption || !p.contribution || !p.label ||
    (p.paper && record(p.paper).project!==p.slug)) throw new Error('Invalid project '+p.slug);
}
for(const w of works) if(w.project) lookup(w.project);
featured.forEach(lookup);
recent.forEach(record);
