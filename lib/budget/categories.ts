import type { Enveloppe } from './types';

export interface Categorie { id: string; nom: string; enveloppe: Enveloppe }

// Quatre enveloppes seulement. Chaque categorie detaillee appartient a une et
// une seule d'entre elles : c'est ce qui permet de lire le mois d'un coup d'oeil
// sans avoir a suivre quinze lignes.
export const CATEGORIES: Categorie[] = [
  { id: 'logement', nom: 'Logement', enveloppe: 'essentiel' },
  { id: 'nourriture', nom: 'Nourriture', enveloppe: 'essentiel' },
  { id: 'transport', nom: 'Transport', enveloppe: 'essentiel' },
  { id: 'sante', nom: 'Santé', enveloppe: 'essentiel' },
  { id: 'telecom', nom: 'Téléphone et internet', enveloppe: 'essentiel' },
  { id: 'abonnements', nom: 'Abonnements fixes', enveloppe: 'essentiel' },

  { id: 'resto', nom: 'Restaurant', enveloppe: 'plaisir' },
  { id: 'cafe', nom: 'Café', enveloppe: 'plaisir' },
  { id: 'tabac', nom: 'Tabac', enveloppe: 'plaisir' },
  { id: 'sorties', nom: 'Sorties', enveloppe: 'plaisir' },
  { id: 'vetements', nom: 'Vêtements', enveloppe: 'plaisir' },
  { id: 'divers', nom: 'Divers', enveloppe: 'plaisir' },

  { id: 'hexjen', nom: 'Hexjen', enveloppe: 'projets' },
  { id: 'wenna', nom: 'WennaShop', enveloppe: 'projets' },
  { id: 'fixi', nom: 'Fixi', enveloppe: 'projets' },
  { id: 'materiel', nom: 'Matériel', enveloppe: 'projets' },
  { id: 'formation', nom: 'Formation', enveloppe: 'projets' },

  { id: 'pret', nom: 'Remboursement que je fais', enveloppe: 'dettes' },
  { id: 'pret_donne', nom: 'Prêt que je consens', enveloppe: 'dettes' },
];

export const CATEGORIES_ENTREE: Categorie[] = [
  { id: 'salaire', nom: 'Salaire', enveloppe: 'essentiel' },
  { id: 'vente', nom: 'Vente', enveloppe: 'projets' },
  { id: 'remb_recu', nom: 'Remboursement reçu', enveloppe: 'dettes' },
  { id: 'pret_recu', nom: 'Prêt que je reçois', enveloppe: 'dettes' },
  { id: 'autre_in', nom: 'Autre entrée', enveloppe: 'essentiel' },
];

const TOUTES = [...CATEGORIES, ...CATEGORIES_ENTREE];
const parId = new Map(TOUTES.map((c) => [c.id, c]));

export const nomCategorie = (id: string) => parId.get(id)?.nom ?? id;
export const enveloppeDe = (id: string): Enveloppe => parId.get(id)?.enveloppe ?? 'plaisir';

export const ENVELOPPES: { id: Enveloppe; nom: string; aide: string }[] = [
  { id: 'essentiel', nom: 'Essentiel', aide: 'Ce qui doit être payé' },
  { id: 'plaisir', nom: 'Plaisir', aide: 'Ce qui fait du bien' },
  { id: 'projets', nom: 'Projets', aide: 'Ce qui construit' },
  { id: 'dettes', nom: 'Dettes', aide: 'Ce qui circule' },
];

export const DOMAINES = ['WennaShop', 'Hexjen', 'Fixi', 'Myria', 'Havoc', 'Sanemi OS', 'Contenu', 'Finances', 'Perso', 'Spirituel', 'Autre'];
