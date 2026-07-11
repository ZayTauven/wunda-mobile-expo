/** Wunda design tokens — identiques aux CSS vars de la Console */
export const C = {
  // Marque — bleu profond Wunda (autorité, confiance)
  brand50:   '#eef3fa',
  brand600:  '#1b3f6e',
  brand700:  '#16345c',
  // Or comorien — montants et moments de valeur
  gold:      '#c69c2e',
  gold700:   '#a07010',
  goldSoft:  '#faf3df',
  pink500:   '#e573ca',

  // Task state chain
  stTodo:    '#94a3b8',
  stDoing:   '#d97706',
  stDone:    '#2563eb',
  stValid:   '#2d6a4f',
  stReject:  '#dc2626',
  stDispute: '#db2777',

  // Surfaces
  bg:        '#fafaf8',
  surface:   '#ffffff',
  surface2:  '#f4f5f3',
  surface3:  '#ecedeb',
  border:    '#e7e8e4',
  border2:   '#d7d9d3',

  // Text
  text:      '#14273f',
  text2:     '#4b5768',
  text3:     '#8a94a2',

  // Category tints
  catSchool: '#2d6a4f',
  catWater:  '#0891b2',
  catMarket: '#d97706',
  catHealth: '#db2777',
  catSolar:  '#ca8a04',
  catRoad:   '#7c3aed',
} as const;

export const CAT_TINT: Record<string, string> = {
  school: C.catSchool, water: C.catWater, market: C.catMarket,
  health: C.catHealth, solar: C.catSolar, road: C.catRoad,
};

export const TASK_STATUS_META: Record<string, { label: string; color: string }> = {
  TODO:        { label: 'À faire',                  color: C.stTodo    },
  IN_PROGRESS: { label: 'En cours',                 color: C.stDoing   },
  DONE:        { label: 'En attente de validation', color: C.stDone    },
  VALIDATED:   { label: 'Validée',                  color: C.stValid   },
  CONTESTED:   { label: 'Contestée',                color: C.stDispute },
};

export const INI_STATUS_META: Record<string, { label: string; color: string }> = {
  DRAFT:        { label: 'Brouillon',    color: C.stTodo   },
  UNDER_REVIEW: { label: 'En révision',  color: C.stDoing  },
  APPROVED:     { label: 'Approuvée',    color: C.stDone   },
  OPEN:         { label: 'Ouverte',      color: '#0891b2'  },
  FUNDED:       { label: 'Financée',     color: C.stDone   },
  IN_PROGRESS:  { label: 'En cours',     color: C.stDoing  },
  COMPLETED:    { label: 'Réalisée',     color: C.stValid  },
  REJECTED:     { label: 'Rejetée',      color: C.stReject },
  CANCELLED:    { label: 'Annulée',      color: C.stReject },
};

export const ROLE_LABEL: Record<string, string> = {
  member:        'Investisseur',
  porteur:       'Porteur',
  agent:         'Agent de vérification',
  chef_locality: 'Chef de localité',
  controller:    'Contrôleur',
  admin:         'Administrateur',
};

export const fmtKMF = (n: number | string) =>
  `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Number(n))} KMF`;
