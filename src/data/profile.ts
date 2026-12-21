/** Professional information shared by the site, HTML CV and print edition. */
interface Profile {
  name: string
  role: string
  school: string
  institution: string
  universityProfile: string
  location: string
  email: string
  links: { label: string; url: string }[]
  portrait?: string
  updated: string
  interests: string[]
}

export const profile: Profile = {
  name: 'Milad Basirifard',
  role: 'Ph.D. Student in Environment and Sustainability',
  school: 'School for Environment and Sustainability',
  institution: 'University of Michigan',
  universityProfile: 'https://seas.umich.edu/research/phd-profiles/milad-basirifard',
  location: 'Ann Arbor, MI, USA',
  email: 'miladbf@umich.edu',
  links: [
    { label: 'Google Scholar', url: 'https://scholar.google.com/citations?user=OCgE5zAAAAAJ&hl=en' },
    { label: 'ORCID', url: 'https://orcid.org/0000-0001-8989-9267' },
    { label: 'Web of Science', url: 'https://www.webofscience.com/wos/author/rid/JPA-1205-2023' },
  ],
  portrait: undefined, // Optional path relative to public/, e.g. 'images/portrait.webp'.
  updated: 'November 2026',
  interests: [
    'Hydrological modeling and forecasting',
    'Machine learning and deep learning for environmental systems',
    'Reservoir operations',
    'Flood risk and climate variability',
    'Water quality and wastewater process modeling',
  ],
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
function formatDate(value: string) {
  if (!/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(value)) throw new Error(`Invalid profile date: ${value}`)
  const [year, month] = value.split('-')
  return month ? `${months[Number(month) - 1]} ${year}` : year
}

// Use YYYY or YYYY-MM. A missing end date describes a single event.
function dates(start: string, end?: string) {
  const from = formatDate(start)
  if (!end) return from
  if (end === 'present') return `${from}–Present`
  if (end < start) throw new Error(`Reversed profile dates: ${start}, ${end}`)
  const sameYear = start.length === 7 && start.slice(0, 4) === end.slice(0, 4)
  return `${sameYear ? from.slice(0, 3) : from}–${formatDate(end)}`
}

export interface Entry {
  title: string
  period: string
  institution?: string
  description?: string
  advisor?: string
}

const oklahoma = 'University of Oklahoma'
const department = 'School of Civil Engineering and Environmental Science'
const michigan = `${profile.institution}, ${profile.school}`
const doctoralAdvisor = 'Prof. Drew Gronewold'
const oklahomaAdvisor = 'Prof. Tiantian Yang'

export const education: Entry[] = [
  {
    title: 'Ph.D. in Environment and Sustainability (in progress)',
    institution: michigan,
    period: dates('2026-01', 'present'),
    advisor: doctoralAdvisor,
  },
  {
    title: 'Doctoral study in Civil Engineering (Water Resources)',
    institution: oklahoma,
    period: dates('2024-08', '2025-12'),
    advisor: oklahomaAdvisor,
    description: 'Transferred to the University of Michigan in January 2026.',
  },
  {
    title: 'M.Sc. in Environmental Engineering (Sea and Coastal Pollution)',
    institution: 'University of Tehran',
    period: dates('2018-09'),
    advisor: 'Prof. Masoud Sadrinasab',
  },
  {
    title: 'B.Sc. in Civil Engineering',
    institution: 'Sharif University of Technology',
    period: dates('2015-09'),
  },
]

export const research: Entry[] = [
  {
    title: 'Doctoral Researcher',
    institution: michigan,
    period: dates('2026-01', 'present'),
    description: 'Hydrological modeling, machine learning and water resources forecasting.',
  },
  {
    title: 'Graduate Research Assistant',
    institution: `${oklahoma}, ${department}`,
    period: `${dates('2024-08', '2025-01')} and ${dates('2025-05', '2025-08')}`,
    description: 'Developed and evaluated machine learning models for reservoir operations. Prepared hydrological datasets and contributed to scientific papers and conference abstracts.',
  },
]

export const employment: Entry[] = [
  {
    title: 'Behan Sadd Consulting Engineers',
    institution: 'Water Resources and Hydrology Department, Tehran, Iran',
    period: dates('2020-05', '2023-05'),
    description: 'Developed, calibrated and validated hydrological and hydraulic models of reservoirs, rivers and watersheds. Simulated reservoir operations for flood control, irrigation and hydropower. Assessed surface-water availability and the effects of climate variability on storage, streamflow, drought and flood risk.',
  },
]

export const teaching = {
  role: 'Graduate Teaching Assistant',
  institution: `${oklahoma}, ${department}`,
  courses: [
    { title: 'Water Resources Systems Modeling', period: dates('2025-08', '2025-12') },
    { title: 'Hydrology', period: dates('2025-01', '2025-05') },
  ],
  description: 'Held weekly office hours, supported student learning and graded assignments and examinations.',
}

export const reviewing = {
  title: 'Journal Peer Reviewer',
  period: dates('2023', 'present'),
  description: '184 verified peer reviews of 126 manuscripts across 27 journals.',
  record: 'Web of Science, November 2026',
  journals: [
    'Journal of Hydrology', 'Journal of Hydroinformatics', 'Hydrology and Earth System Sciences',
    'Natural Hazards and Earth System Sciences', 'Journal of Hydrometeorology',
    'Environmental Modelling & Software', 'Science of the Total Environment',
    'Journal of Water Process Engineering', 'Water Resources Management',
    'Agricultural Water Management', 'Journal of the American Water Resources Association',
    'Journal of Water and Climate Change',
  ],
}

export const awards: Entry[] = [
  {
    title: 'Armstrong Memorial Scholarship',
    institution: oklahoma,
    description: 'Awarded for the 2025–2026 academic year.',
    period: dates('2025-04'),
  },
  {
    title: 'College of Engineering Graduate Fellowship',
    institution: oklahoma,
    period: dates('2025-04'),
  },
  {
    title: 'National University Entrance Examination Distinction',
    description: 'Ranked 214 in the Mathematics and Physics track of Iran’s national university entrance examination.',
    period: dates('2011'),
  },
]

export const community: Entry[] = [
  {
    title: 'Iranian Student Association',
    institution: oklahoma,
    description: 'Helped new Iranian students adjust to campus life and find university resources. Helped organize community events.',
    period: dates('2025-08', '2025-12'),
  },
  {
    title: 'OU Big Event',
    institution: oklahoma,
    description: 'Participated in university-wide community outreach and team volunteer activities.',
    period: dates('2025-04'),
  },
]

export const skills = [
  { group: 'Programming', tools: 'Python, MATLAB' },
  { group: 'Data and modeling', tools: 'Time-series analysis, machine learning, deep learning, model calibration and validation, hyperparameter optimization' },
  { group: 'Geospatial analysis', tools: 'QGIS, ArcGIS Pro, ArcMap, SNAP' },
  { group: 'Hydrology and hydraulics', tools: 'HEC-RAS (1D and 2D), HEC-HMS, ArcSWAT' },
  { group: 'Water quality', tools: 'COHERENS, MIKE, QUAL2K' },
  { group: 'Engineering design', tools: 'AutoCAD (2D and 3D), Civil 3D, SolidWorks' },
]

export const development: Entry[] = [
  { title: 'American Geophysical Union', period: `Member since ${dates('2025-08')}` },
  { title: 'Machine Learning, Stanford Online / Coursera', period: dates('2020-12') },
  { title: 'Autodesk Civil 3D, Coursera', period: dates('2020-12') },
]

if (!profile.name.trim() || !profile.role.trim() || !profile.institution.trim() ||
    !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(profile.email) ||
    profile.links.some(({label, url}) => !label.trim() || new URL(url).protocol !== 'https:')) {
  throw new Error('Check the professional profile and public contact links.')
}
