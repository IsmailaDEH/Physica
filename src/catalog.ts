export const root = import.meta.env.BASE_URL.replace(/\/?$/, '/')
export const categories = ['Fondamentaux', 'Calcul scientifique', 'Recherche', 'Communication']
const entries: [string, string, number, string, string][] = [
  [
    'Terminal & environnement',
    'Prenez en main Linux et macOS, des premières commandes aux scripts automatisés.',
    0,
    '#e6e4ff',
    '#5951b6',
  ],
  [
    'Git & GitHub',
    'Versionnez vos calculs et collaborez sur un projet de recherche.',
    0,
    '#ffded1',
    '#ac4325',
  ],
  [
    'Python scientifique',
    'Analysez des données et simulez des systèmes physiques en Python.',
    0,
    '#d7eaff',
    '#2365a8',
  ],
  [
    'Matplotlib',
    'Construisez des figures précises, du premier tracé à la publication.',
    3,
    '#cef1eb',
    '#087367',
  ],
  ['MATLAB', 'Passez des matrices aux solveurs et interfaces numériques.', 1, '#ffebc4', '#9b5218'],
  [
    'Mathematica',
    'Combinez calcul formel, exploration interactive et méthodes numériques.',
    1,
    '#fedbdf',
    '#ab324a',
  ],
  [
    'Monte-Carlo & Metropolis',
    'Estimez des intégrales et observez une transition de phase sur réseau.',
    1,
    '#d8e6ff',
    '#2957be',
  ],
  [
    'Physique numérique avancée',
    'Comparez les schémas numériques et explorez les systèmes à plusieurs corps.',
    1,
    '#e7deff',
    '#6438ab',
  ],
  [
    'Calcul quantique',
    'Construisez et simulez des circuits quantiques avec et sans bruit.',
    1,
    '#c7eeef',
    '#056073',
  ],
  [
    'Écriture scientifique',
    'Structurez votre bibliographie, votre mémoire et votre soutenance.',
    3,
    '#fce5cd',
    '#91511b',
  ],
  [
    'Données, IA & automatisation',
    'Construisez un pipeline de données testable et reproductible.',
    2,
    '#d3e4ff',
    '#2f55a0',
  ],
  [
    'Logiciels scientifiques',
    'Choisissez le bon outil pour votre première étude numérique.',
    0,
    '#f6d8e9',
    '#982a67',
  ],
  [
    'Langages & performance',
    'Mesurez les coûts de calcul et accélérez vos simulations.',
    1,
    '#ceede8',
    '#19695d',
  ],
  [
    'Cluster & reproductibilité',
    'Organisez, distribuez et archivez des campagnes de calcul.',
    2,
    '#dedffe',
    '#493ea4',
  ],
  [
    'Quantique & matière condensée',
    'Du spin au cristal, reliez modèles et logiciels de recherche.',
    2,
    '#d5eaff',
    '#24569d',
  ],
  [
    'Particules, astrophysique & fluides',
    'Explorez les outils spécialisés, des collisions aux fluides et à l’optique.',
    2,
    '#ffe4cd',
    '#9e4522',
  ],
  [
    'Instruments & acquisition',
    'Passez du signal de laboratoire à une analyse avec incertitudes.',
    2,
    '#ccf1ef',
    '#076860',
  ],
  [
    'Visualisation & publication',
    'Créez des figures, des animations et des supports accessibles.',
    3,
    '#e5deff',
    '#5b39b0',
  ],
  [
    'Veille & outils de recherche',
    'Suivez la littérature et constituez une bibliothèque vérifiée.',
    2,
    '#ffe8bf',
    '#8e4a0f',
  ],
]
export interface Meta {
  lang: string
  action: string
  title: string
  module: string
  minutes: number
  why: string
  goal: string
  steps: string[]
  error: string
  exercise: string
  solution: string
  correct: string
  wrong: string
  url: string
  code: string
  run: boolean
  recap: string
}
const files = import.meta.glob<{ frontmatter: Meta; Content: any }>('./lessons/*.mdx', { eager: true })
export const lessons = Object.entries(files)
  .map(([path, { frontmatter, Content }]) => {
    const id = path.split('/').pop()!.split('.')[0]
    return { ...frontmatter, id, Content, href: root + 'cours/' + id + '/' }
  })
  .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
export const tracks = entries.map(([name, desc, cat, tint, ink], i) => {
  const id = String.fromCharCode(97 + i)
  const items = lessons.filter((l) => l.id[0] === id)
  return {
    id,
    name,
    desc,
    category: categories[cat],
    tint,
    ink,
    items,
    href: root + 'parcours/' + id + '/',
    minutes: items.reduce((a, b) => a + b.minutes, 0),
  }
})
export type Track = (typeof tracks)[number]
export function duration(minutes: number) {
  return minutes >= 60
    ? Math.floor(minutes / 60) +
        ' h' +
        (minutes % 60 ? ' ' + String(minutes % 60).padStart(2, '0') : '')
    : minutes + ' min'
}
