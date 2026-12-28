export type Sens = 'in' | 'out';
export type SensPret = 'donne' | 'recu';
export type Enveloppe = 'essentiel' | 'plaisir' | 'projets' | 'dettes';

export interface Op {
  id: string;
  sens: Sens;
  montant: number;
  devise: string;
  montant_orig: number | null;
  categorie: string;
  produit: string | null;
  quantite: number | null;
  unite: string | null;
  lieu: string | null;
  personne: string | null;
  contexte: string | null;
  date: string;
  pret_id: string | null;
  source: string | null;
  created_at: string;
}

export interface Pret {
  id: string;
  sens: SensPret;            // donne = on me doit, recu = je dois
  personne: string | null;
  montant: number;
  date: string;
  echeance: string | null;
  rembourse: number;
  statut: 'en_cours' | 'rembourse';
  contexte: string | null;
  created_at: string;
}

export interface Journal {
  id: string;
  date: string;
  humeur: number | null;
  energie: number | null;
  etat: 'integration' | 'neutre' | 'stress' | null;
  recit: string | null;
  note_libre: string | null;
}

export interface Idee {
  id: string;
  kind: 'idee' | 'note';
  titre: string | null;
  texte: string;
  domaine: string;
  tags: string[] | null;
  statut: string;
  resume: string | null;
  potentiel: number | null;
  effort: number | null;
  action: string | null;
  lecture_ennea: string | null;
  lien_os: string | null;
  created_at: string;
}

export interface Personne {
  id: string;
  nom: string;
  relation: string | null;
  type_ennea: number | null;
  aile: string | null;
  notes: string | null;
  ia_analyse: unknown | null;
  created_at: string;
}

export interface Produit {
  id: string;
  nom_normalise: string;
  nom_affiche: string;
  categorie: string | null;
  enveloppe: Enveloppe | null;
  dernier_prix: number | null;
  nb_achats: number;
}

export interface EnneaTest {
  id: string;
  date: string;
  format: 'complet' | 'rapide';
  reponses: unknown;
  scores: Record<string, number>;
  type_propose: number | null;
  aile_proposee: string | null;
  confiance: string | null;
  type_valide: number | null;
}

export type ModeRevenu = 'fixe' | 'jour' | 'objectifs';

/** Un objectif de revenu : ce que tu vises sur une source donnee ce mois-ci. */
export interface ObjectifRevenu {
  nom: string;
  montant: number;
}

export interface Profil {
  type: number | null;
  aile: string;
  sous_type: string;
  /** Montant du mois. Toujours renseigne, quel que soit le mode de calcul. */
  revenu: number;
  revenu_mode: ModeRevenu;
  /** Montant par jour travaille. */
  revenu_taux: number | null;
  /** Nombre de jours travailles. */
  revenu_quantite: number | null;
  /** Objectifs de revenu du mois ; leur somme fait le revenu. */
  revenu_objectifs: ObjectifRevenu[];
  taux: number;
  budgets: Record<string, number>;
  /** Categories de « A acheter », modifiables dans Reglages. */
  categories_achats: string[];
}

// ———————————————————————————————————————————————————————————————————————
// Paye ou a payer
// ———————————————————————————————————————————————————————————————————————

/** A quoi une tranche se rattache. */
export type ParentTranche = 'pret' | 'planned' | 'achat';

/** Une echeance d'un paiement en plusieurs fois. */
export interface Tranche {
  id: string;
  parent_type: ParentTranche;
  parent_id: string;
  rang: number;
  montant: number;
  echeance: string | null;
  paye: boolean;
  montant_paye: number;
  transaction_id: string | null;
}

/** Une depense prevue mais pas encore payee. */
export interface DepensePrevue {
  id: string;
  label: string;
  montant: number;
  /** Ce qui a deja ete verse : un paiement peut etre partiel. */
  montant_paye: number;
  date_prevue: string | null;
  /** Mois au format AAAA-MM. */
  mois: string | null;
  paye: boolean;
  note: string | null;
  transaction_id: string | null;
  /** La charge recurrente qui a genere cette ligne, s'il y en a une. */
  source_charge_id: string | null;
}

/** Un modele de charge qui revient chaque mois. */
export interface ChargeRecurrente {
  id: string;
  label: string;
  /** Montant entier, avant partage. */
  montant: number;
  /** Nombre de personnes qui partagent : 1 si la charge est pour moi seul. */
  diviseur: number;
  jour: number;
  /** Faux quand le jour de prelevement reste a confirmer. */
  jour_confirme: boolean;
  /** Vrai quand le montant n'est connu qu'a l'arrivee de la facture. */
  montant_variable: boolean;
  /** Montants ponctuels par mois : { "2026-11": 1300 }. */
  supplements: Record<string, number>;
  /** Montant calcule au lieu d'etre fixe. */
  formule: 'jours_travail' | null;
  /** Prix unitaire quand une formule s'applique : 8 DH par jour de travail. */
  montant_unitaire: number | null;
  categorie: string;
  actif: boolean;
}

export type StatutAchat = 'a_acheter' | 'achete' | 'abandonne';

/** Quelque chose que je veux acheter, pas encore une depense. */
export interface AchatPrevu {
  id: string;
  nom: string;
  prix_estime: number | null;
  prix_reel: number | null;
  categorie: string;
  priorite: 1 | 2 | 3;
  pour_quand: string | null;
  statut: StatutAchat;
  transaction_id: string | null;
}

/** De l'argent attendu : il ne compte pas tant qu'il n'est pas recu. */
export interface EntreePrevue {
  id: string;
  label: string;
  montant: number;
  date_prevue: string | null;
  recu: boolean;
  transaction_id: string | null;
}

export interface State {
  profil: Profil;
  ops: Op[];
  prets: Pret[];
  journal: Journal[];
  idees: Idee[];
  personnes: Personne[];
  produits: Produit[];
  ennea: EnneaTest[];
  tranches: Tranche[];
  prevues: DepensePrevue[];
  charges: ChargeRecurrente[];
  achats: AchatPrevu[];
  entrees: EntreePrevue[];
}

export type Collection = Exclude<keyof State, 'profil'>;
