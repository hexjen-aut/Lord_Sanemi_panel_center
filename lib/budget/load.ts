import { supabase } from "@/lib/supabase";
import { ceQueJePeuxVraimentDepenser, echeancesAPayer, type Du, type Vraiment } from "./argent";
import type { ChargeRecurrente, DepensePrevue, EntreePrevue, Op, Pret, Tranche } from "./types";

// Lit les mêmes tables que l'app Budget et applique le même calcul : les deux
// apps affichent donc le même chiffre. argent.ts, types.ts et categories.ts
// viennent du dépôt sanemi-budget ; toute correction doit être faite des deux côtés.

/* eslint-disable @typescript-eslint/no-explicit-any */
export const versOp = (d: any): Op => ({
  ...d,
  sens: d.type === "income" ? "in" : "out",
  montant: Number(d.amount) || 0,
  categorie: d.category || "divers",
  date: d.date || String(d.created_at || "").slice(0, 10),
});

const versPrevue = (d: any): DepensePrevue => ({
  id: d.id,
  label: d.label || "",
  montant: Number(d.amount) || 0,
  montant_paye: Number(d.montant_paye) || 0,
  date_prevue: d.expected_date ?? null,
  mois: d.mois ?? (d.expected_date ? String(d.expected_date).slice(0, 7) : null),
  paye: !!d.paid,
  note: d.note ?? null,
  transaction_id: d.transaction_id ?? null,
  source_charge_id: d.source_charge_id ?? null,
});

export const versCharge = (d: any): ChargeRecurrente => ({
  id: d.id,
  label: d.label || "",
  montant: Number(d.amount) || 0,
  diviseur: Math.max(1, Number(d.diviseur) || 1),
  jour: Number(d.day_of_month) || 1,
  jour_confirme: d.jour_confirme !== false,
  montant_variable: !!d.montant_variable,
  supplements: d.supplements && typeof d.supplements === "object" ? d.supplements : {},
  formule: d.formule === "jours_travail" ? "jours_travail" : null,
  montant_unitaire: d.montant_unitaire == null ? null : Number(d.montant_unitaire),
  categorie: d.category || "besoins",
  actif: d.active !== false,
});

export interface DonneesBudget {
  prevues: DepensePrevue[];
  vraiment: Vraiment;
  dus: Du[];
}

export async function chargerBudget(userId: string, txs: any[], charges: any[]): Promise<DonneesBudget> {
  const lire = (table: string) => supabase.from(table).select("*").eq("user_id", userId);
  const res = await Promise.all([
    lire("sanemi_prets"),
    lire("sanemi_tranches"),
    lire("sanemi_planned_expenses"),
    lire("sanemi_entrees_prevues"),
  ]);
  const erreur = res.find((r) => r.error)?.error;
  if (erreur) throw new Error(erreur.message);

  const [prets, tranches, planned, entrees] = res.map((r) => (r.data ?? []) as any[]);
  const prevues = planned.map(versPrevue);
  const donnees = {
      ops: txs.map(versOp),
      prets: prets.map((p): Pret => ({ ...p, montant: Number(p.montant) || 0, rembourse: Number(p.rembourse) || 0 })),
      tranches: tranches.map((t): Tranche => ({ ...t, montant: Number(t.montant) || 0, montant_paye: Number(t.montant_paye) || 0 })),
      prevues,
      charges: charges.map(versCharge),
      entrees: entrees.map((e): EntreePrevue => ({ ...e, montant: Number(e.montant) || 0 })),
  };
  const ref = new Date();
  return { prevues, vraiment: ceQueJePeuxVraimentDepenser(donnees, ref), dus: echeancesAPayer(donnees, ref) };
}
