// La regle centrale de l'app : seul ce qui est paye compte comme depense.
// Tout le reste est « a payer », et se retire du disponible sans etre une
// depense. Ces fonctions sont pures : elles ne lisent ni l'heure ni le reseau
// (la date de reference est toujours passee), donc elles sont testables.

import type {
  AchatPrevu,
  ChargeRecurrente,
  DepensePrevue,
  EntreePrevue,
  Op,
  ParentTranche,
  Pret,
  Tranche,
} from './types';

export const sou = (n: number) => Math.round(n * 100) / 100;

export const moisDe = (d: string) => d.slice(0, 7);

export function moisCourant(ref: Date): string {
  const m = String(ref.getMonth() + 1).padStart(2, '0');
  return `${ref.getFullYear()}-${m}`;
}

export function dernierJourDuMois(ref: Date): string {
  const d = new Date(ref.getFullYear(), ref.getMonth() + 1, 0);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Les jours ouvres d'un mois : c'est ce qui determine le cout du pain. */
export function joursDeTravail(mois: string): number {
  const [an, m] = mois.split('-').map(Number);
  const fin = new Date(an, m, 0).getDate();
  let n = 0;
  for (let j = 1; j <= fin; j++) {
    const jour = new Date(an, m - 1, j).getDay();
    if (jour >= 1 && jour <= 5) n++;
  }
  return n;
}

/** Aujourd'hui compte : s'il reste un jour, on ne divise pas par zero. */
export function joursRestants(ref: Date): number {
  const fin = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate();
  return Math.max(1, fin - ref.getDate() + 1);
}

// ———————————————————————————————————————————————————————————————————————
// Ce qui est deja paye
// ———————————————————————————————————————————————————————————————————————

export interface Disponible {
  /** Argent entre ce mois-ci et reellement recu. */
  entrees: number;
  /** Depenses reellement payees ce mois-ci. */
  depenses: number;
  /** entrees moins depenses : ce qui est en poche. */
  disponible: number;
}

export function disponibleDuMois(ops: Op[], ref: Date): Disponible {
  const mois = moisCourant(ref);
  const duMois = ops.filter((o) => moisDe(o.date) === mois);
  const entrees = sou(duMois.filter((o) => o.sens === 'in').reduce((t, o) => t + o.montant, 0));
  const depenses = sou(duMois.filter((o) => o.sens === 'out').reduce((t, o) => t + o.montant, 0));
  return { entrees, depenses, disponible: sou(entrees - depenses) };
}

// ———————————————————————————————————————————————————————————————————————
// Ce qu'il reste a payer
// ———————————————————————————————————————————————————————————————————————

export type SorteDu = 'dette' | 'prevue' | 'charge' | 'tranche';

/** Une echeance a payer, quelle que soit sa provenance. */
export interface Du {
  /** Identifiant de la ligne d'origine : dette, depense prevue ou tranche. */
  id: string;
  sorte: SorteDu;
  intitule: string;
  /** Ce qui reste a verser sur cette ligne. */
  reste: number;
  echeance: string | null;
  /** Pour une tranche : a quoi elle se rattache. */
  parent_type?: ParentTranche;
  parent_id?: string;
}

const resteTranche = (t: Tranche) => sou(Math.max(0, t.montant - t.montant_paye));

/** Le montant d'une charge pour un mois donne : part, supplement, formule. */
export function montantCharge(c: ChargeRecurrente, mois: string): number {
  const base = c.formule === 'jours_travail'
    ? (Number(c.montant_unitaire) || 0) * joursDeTravail(mois)
    : Number(c.montant) || 0;
  const diviseur = Math.max(1, Number(c.diviseur) || 1);
  const supplement = Number(c.supplements?.[mois]) || 0;
  return sou(base / diviseur + supplement);
}

/**
 * Toutes les echeances a payer d'ici la fin du mois, chacune comptee une seule
 * fois. Une ligne decoupee en tranches est remplacee par ses tranches : sinon
 * l'armoire compterait deux fois, une fois en entier et une fois par moities.
 * Une charge n'apparait que si le mois n'a pas encore ete genere : des que sa
 * depense prevue existe, c'est elle qui porte le montant.
 */
export function echeancesAPayer(
  d: {
    prets: Pret[];
    prevues: DepensePrevue[];
    charges: ChargeRecurrente[];
    tranches: Tranche[];
  },
  ref: Date,
): Du[] {
  const mois = moisCourant(ref);
  const fin = dernierJourDuMois(ref);
  const dus: Du[] = [];

  const aDesTranches = new Set(
    d.tranches.filter((t) => !t.paye || resteTranche(t) > 0).map((t) => `${t.parent_type}:${t.parent_id}`),
  );

  // a) Mes dettes : sens « recu » veut dire que j'ai recu l'argent, donc je dois.
  for (const p of d.prets) {
    if (p.sens !== 'recu' || p.statut === 'rembourse') continue;
    if (aDesTranches.has(`pret:${p.id}`)) continue;
    const reste = sou(Math.max(0, p.montant - p.rembourse));
    if (reste <= 0) continue;
    if (p.echeance && p.echeance > fin) continue;
    dus.push({ id: p.id, sorte: 'dette', intitule: p.personne || 'Sans nom', reste, echeance: p.echeance });
  }

  // b) Les depenses prevues du mois.
  for (const e of d.prevues) {
    if (e.paye) continue;
    if (aDesTranches.has(`planned:${e.id}`)) continue;
    const moisLigne = e.mois || (e.date_prevue ? moisDe(e.date_prevue) : null);
    if (moisLigne && moisLigne > mois) continue;
    const reste = sou(Math.max(0, e.montant - e.montant_paye));
    if (reste <= 0) continue;
    dus.push({ id: e.id, sorte: 'prevue', intitule: e.label, reste, echeance: e.date_prevue });
  }

  // c) Les charges du mois dont la ligne n'a pas encore ete generee.
  const chargesDejaGenerees = new Set(
    d.prevues.filter((e) => e.source_charge_id && e.mois === mois).map((e) => e.source_charge_id as string),
  );
  for (const c of d.charges) {
    if (!c.actif || chargesDejaGenerees.has(c.id)) continue;
    const montant = montantCharge(c, mois);
    if (montant <= 0) continue;
    dus.push({
      id: c.id,
      sorte: 'charge',
      intitule: c.label,
      reste: montant,
      echeance: echeanceCharge(c, mois),
    });
  }

  // d) Les tranches a venir, y compris celles d'un achat deja engage.
  for (const t of d.tranches) {
    if (t.paye) continue;
    const reste = resteTranche(t);
    if (reste <= 0) continue;
    if (t.echeance && t.echeance > fin) continue;
    dus.push({
      id: t.id,
      sorte: 'tranche',
      intitule: `Tranche ${t.rang}`,
      reste,
      echeance: t.echeance,
      parent_type: t.parent_type,
      parent_id: t.parent_id,
    });
  }

  return dus.sort((a, b) => (a.echeance || '9999').localeCompare(b.echeance || '9999'));
}

/** Le jour de prelevement, ramene au dernier jour si le mois est plus court. */
export function echeanceCharge(c: ChargeRecurrente, mois: string): string {
  const [an, m] = mois.split('-').map(Number);
  const dernier = new Date(an, m, 0).getDate();
  const jour = Math.min(Math.max(1, Number(c.jour) || 1), dernier);
  return `${mois}-${String(jour).padStart(2, '0')}`;
}

// ———————————————————————————————————————————————————————————————————————
// Le chiffre principal
// ———————————————————————————————————————————————————————————————————————

export interface Vraiment {
  /** En poche : entrees recues moins depenses payees. */
  disponible: number;
  /** Tout ce qui doit encore sortir d'ici la fin du mois. */
  aPayer: number;
  /** Ce que je peux vraiment depenser. Negatif = il manque de l'argent. */
  vraiment: number;
  /** Par jour jusqu'a la fin du mois, jamais negatif a l'affichage. */
  parJour: number;
  jours: number;
  /** Ce qui manque, quand vraiment est negatif. */
  manque: number;
  /** Entrees attendues non encore recues, pour le bouton du simulateur. */
  attendu: number;
  entrees: number;
  depenses: number;
}

export function ceQueJePeuxVraimentDepenser(
  d: {
    ops: Op[];
    prets: Pret[];
    prevues: DepensePrevue[];
    charges: ChargeRecurrente[];
    tranches: Tranche[];
    entrees?: EntreePrevue[];
  },
  ref: Date,
  options: { inclureAttendu?: boolean } = {},
): Vraiment {
  const { entrees, depenses, disponible } = disponibleDuMois(d.ops, ref);
  const aPayer = sou(echeancesAPayer(d, ref).reduce((t, x) => t + x.reste, 0));
  const attendu = attenduDuMois(d.entrees || [], ref);

  const base = options.inclureAttendu ? sou(disponible + attendu) : disponible;
  const vraiment = sou(base - aPayer);
  const jours = joursRestants(ref);

  return {
    disponible,
    aPayer,
    vraiment,
    parJour: sou(Math.max(0, vraiment) / jours),
    jours,
    manque: vraiment < 0 ? sou(-vraiment) : 0,
    attendu,
    entrees,
    depenses,
  };
}

/** Les entrees attendues du mois, pas encore recues. */
export function attenduDuMois(entrees: EntreePrevue[], ref: Date): number {
  const mois = moisCourant(ref);
  return sou(
    entrees
      .filter((e) => !e.recu && (!e.date_prevue || moisDe(e.date_prevue) <= mois))
      .reduce((t, e) => t + e.montant, 0),
  );
}

// ———————————————————————————————————————————————————————————————————————
// Le simulateur : « si je depense 800 DH, combien me reste-t-il ? »
// ———————————————————————————————————————————————————————————————————————

export interface Simulation {
  /** Le montant teste. */
  montant: number;
  /** Ce qui resterait apres cette depense, une fois tout le du retire. */
  reste: number;
  /** Par jour jusqu'a la fin du mois, apres cette depense. */
  parJour: number;
  jours: number;
  /** Vrai si cette depense fait passer dans le rouge. */
  passeDansLeRouge: boolean;
  /** Ce qui manquerait alors. */
  manque: number;
  /** Le maximum depensable sans passer dans le rouge. */
  maximum: number;
  /** Vrai si les entrees attendues ont ete comptees. */
  avecAttendu: boolean;
}

/**
 * Repond a la question posee a voix haute : « si je sors 800 DH aujourd'hui,
 * combien me reste-t-il ? ». Tout ce qui doit encore etre paye ce mois-ci est
 * deja retire, donc le reste annonce est depensable sans rien casser.
 */
export function siJeDepense(
  montant: number,
  d: {
    ops: Op[];
    prets: Pret[];
    prevues: DepensePrevue[];
    charges: ChargeRecurrente[];
    tranches: Tranche[];
    entrees?: EntreePrevue[];
  },
  ref: Date,
  options: { inclureAttendu?: boolean } = {},
): Simulation {
  const v = ceQueJePeuxVraimentDepenser(d, ref, options);
  const m = Math.max(0, Number(montant) || 0);
  const reste = sou(v.vraiment - m);
  return {
    montant: m,
    reste,
    parJour: sou(Math.max(0, reste) / v.jours),
    jours: v.jours,
    passeDansLeRouge: reste < 0,
    manque: reste < 0 ? sou(-reste) : 0,
    maximum: sou(Math.max(0, v.vraiment)),
    avecAttendu: !!options.inclureAttendu,
  };
}

// ———————————————————————————————————————————————————————————————————————
// Generation des charges du mois
// ———————————————————————————————————————————————————————————————————————

export interface LigneAGenerer {
  source_charge_id: string;
  label: string;
  montant: number;
  date_prevue: string;
  mois: string;
  /** Vrai quand le montant doit etre demande avant d'etre fiable. */
  aDemander: boolean;
  /** Vrai quand le jour de prelevement doit etre confirme. */
  jourADemander: boolean;
}

/**
 * Les lignes « a payer » a creer pour un mois. Les charges qui ont deja leur
 * ligne sont ignorees, donc appeler cette fonction deux fois au cours du meme
 * mois ne cree pas de doublon.
 */
export function chargesAGenerer(
  charges: ChargeRecurrente[],
  prevues: DepensePrevue[],
  mois: string,
): LigneAGenerer[] {
  const deja = new Set(
    prevues.filter((e) => e.source_charge_id && e.mois === mois).map((e) => e.source_charge_id as string),
  );

  return charges
    .filter((c) => c.actif && !deja.has(c.id))
    .map((c) => ({
      source_charge_id: c.id,
      label: c.label,
      montant: montantCharge(c, mois),
      date_prevue: echeanceCharge(c, mois),
      mois,
      aDemander: c.montant_variable,
      jourADemander: !c.jour_confirme,
    }))
    .filter((l) => l.montant > 0 || l.aDemander);
}

// ———————————————————————————————————————————————————————————————————————
// Decoupage en tranches
// ———————————————————————————————————————————————————————————————————————

/**
 * Decoupe un montant en n tranches egales. Les centimes perdus a la division
 * vont sur la premiere tranche, pour que la somme fasse exactement le montant
 * d'origine : sinon un reste de 0,01 DH tiendrait la dette ouverte pour rien.
 */
export function decouper(montant: number, n: number, premiereEcheance?: string): Array<{ rang: number; montant: number; echeance: string | null }> {
  const total = sou(Math.max(0, Number(montant) || 0));
  const parts = Math.max(1, Math.floor(Number(n) || 1));
  const base = Math.floor((total / parts) * 100) / 100;
  const tranches = Array.from({ length: parts }, (_, i) => ({
    rang: i + 1,
    montant: base,
    echeance: premiereEcheance ? moisPlus(premiereEcheance, i) : null,
  }));
  const ecart = sou(total - base * parts);
  if (ecart !== 0) tranches[0].montant = sou(tranches[0].montant + ecart);
  return tranches;
}

/** La meme date, n mois plus tard, ramenee au dernier jour si besoin. */
export function moisPlus(date: string, n: number): string {
  const [an, m, j] = date.split('-').map(Number);
  const cible = new Date(an, m - 1 + n, 1);
  const dernier = new Date(cible.getFullYear(), cible.getMonth() + 1, 0).getDate();
  const jour = Math.min(j, dernier);
  return `${cible.getFullYear()}-${String(cible.getMonth() + 1).padStart(2, '0')}-${String(jour).padStart(2, '0')}`;
}

/** L'avancement d'un paiement en plusieurs fois. */
export function avancementTranches(tranches: Tranche[], parent_type: ParentTranche, parent_id: string) {
  const miennes = tranches
    .filter((t) => t.parent_type === parent_type && t.parent_id === parent_id)
    .sort((a, b) => a.rang - b.rang);
  const total = sou(miennes.reduce((t, x) => t + x.montant, 0));
  const paye = sou(miennes.reduce((t, x) => t + x.montant_paye, 0));
  const prochaine = miennes.find((t) => !t.paye) || null;
  return {
    total,
    paye,
    reste: sou(total - paye),
    part: total > 0 ? paye / total : 0,
    nombre: miennes.length,
    payees: miennes.filter((t) => t.paye).length,
    prochaine,
  };
}

// ———————————————————————————————————————————————————————————————————————
// A acheter
// ———————————————————————————————————————————————————————————————————————

/** Les articles a acheter, groupes par categorie, avec le total estime. */
export function achatsParCategorie(achats: AchatPrevu[], categories: string[]) {
  const actifs = achats.filter((a) => a.statut === 'a_acheter');
  const ordre = new Map(categories.map((c, i) => [c, i]));
  const groupes = new Map<string, AchatPrevu[]>();

  for (const a of actifs) {
    const cle = a.categorie || 'Autre';
    const liste = groupes.get(cle) || [];
    liste.push(a);
    groupes.set(cle, liste);
  }

  return [...groupes.entries()]
    .map(([categorie, articles]) => ({
      categorie,
      articles: articles.sort((x, y) => x.priorite - y.priorite || x.nom.localeCompare(y.nom, 'fr')),
      total: sou(articles.reduce((t, a) => t + (Number(a.prix_estime) || 0), 0)),
      sansPrix: articles.filter((a) => a.prix_estime === null).length,
    }))
    .sort((a, b) => (ordre.get(a.categorie) ?? 99) - (ordre.get(b.categorie) ?? 99)
      || a.categorie.localeCompare(b.categorie, 'fr'));
}
