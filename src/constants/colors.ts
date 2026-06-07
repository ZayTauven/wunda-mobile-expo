/** Wunda design tokens — identiques aux CSS vars de la Console */
export const C = {
  // Brand
  green50:   '#effdf4',
  green600:  '#16a34a',
  green700:  '#15803d',
  pink500:   '#e573ca',

  // Task state chain
  stTodo:    '#94a3b8',
  stDoing:   '#d97706',
  stDone:    '#2563eb',
  stValid:   '#16a34a',
  stReject:  '#dc2626',
  stDispute: '#db2777',

  // Surfaces
  bg:        '#fbfcfb',
  surface:   '#ffffff',
  surface2:  '#f5f7f6',
  surface3:  '#eef1f0',
  border:    '#e6e9e8',
  border2:   '#d6dbd9',

  // Text
  text:      '#0b0f0d',
  text2:     '#4b5450',
  text3:     '#8a938f',

  // Category tints
  catSchool: '#16a34a',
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
  TODO:        { label: 'À faire',   color: C.stTodo    },
  IN_PROGRESS: { label: 'En cours',  color: C.stDoing   },
  DONE:        { label: 'Terminée',  color: C.stDone    },
  VALIDATED:   { label: 'Validée',   color: C.stValid   },
  CONTESTED:   { label: 'Contestée', color: C.stDispute },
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

export const fmtEur = (n: number | string) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(Number(n));
