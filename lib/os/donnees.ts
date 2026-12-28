"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { chargerBudget, type DonneesBudget } from "@/lib/budget/load";
import type { SanemiProjet, SanemiSession, SanemiTask, SanemiTransaction } from "@/lib/types";

export interface Donnees {
  taches: SanemiTask[];
  ops: SanemiTransaction[];
  budget: DonneesBudget | null;
  projets: SanemiProjet[];
  session: SanemiSession | null;
}

export interface Contexte extends Donnees {
  userId: string;
  charge: boolean;
  erreur: string | null;
  recharger: () => Promise<void>;
  modifier: (d: Partial<Donnees>) => void;
}

const VIDE: Donnees = { taches: [], ops: [], budget: null, projets: [], session: null };

export function useDonnees(userId: string): Contexte {
  const [donnees, setDonnees] = useState<Donnees>(VIDE);
  const [charge, setCharge] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const recharger = useCallback(async () => {
    try {
      const mien = (table: string) => supabase.from(table).select("*").eq("user_id", userId);
      const [taches, ops, charges, projets, sessions] = await Promise.all([
        mien("sanemi_tasks").order("created_at"),
        mien("sanemi_transactions").order("date", { ascending: false }).order("created_at", { ascending: false }),
        mien("sanemi_recurring_charges"),
        mien("sanemi_projets").order("ordre"),
        mien("sanemi_sessions").order("date", { ascending: false }).order("created_at", { ascending: false }).limit(1),
      ]);
      const echec = [taches, ops, charges, projets, sessions].find((r) => r.error)?.error;
      if (echec) throw new Error(echec.message);
      const budget = await chargerBudget(userId, ops.data ?? [], charges.data ?? []);
      setDonnees({
        taches: taches.data ?? [],
        ops: ops.data ?? [],
        budget,
        projets: projets.data ?? [],
        session: sessions.data?.[0] ?? null,
      });
      setErreur(null);
    } catch {
      setErreur("Impossible de charger tes données. Vérifie ta connexion.");
    }
    setCharge(true);
  }, [userId]);

  useEffect(() => {
    // Budget peut avoir écrit entre-temps : on relit au retour dans l'app.
    const surVisible = () => {
      if (document.visibilityState === "visible") void recharger();
    };
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void recharger();
    document.addEventListener("visibilitychange", surVisible);
    return () => document.removeEventListener("visibilitychange", surVisible);
  }, [recharger]);

  const modifier = useCallback((d: Partial<Donnees>) => setDonnees((x) => ({ ...x, ...d })), []);
  return { ...donnees, userId, charge, erreur, recharger, modifier };
}

export const dh = (n: number) => `${n.toLocaleString("fr-FR", { maximumFractionDigits: 2 }).replace("-", "− ")}\u00a0DH`;

/** « demain », « En retard de 2 jours » : plus parlant qu'une date. */
export function quand(date: string | null): { texte: string; retard: boolean } {
  if (!date) return { texte: "Sans date", retard: false };
  const d = new Date(`${date}T00:00:00`);
  const auj = new Date();
  auj.setHours(0, 0, 0, 0);
  const j = Math.round((d.getTime() - auj.getTime()) / 86400000);
  if (j < 0) return { texte: `En retard de ${-j} jour${j < -1 ? "s" : ""}`, retard: true };
  if (j === 0) return { texte: "Aujourd'hui", retard: false };
  if (j === 1) return { texte: "Demain", retard: false };
  return { texte: d.toLocaleDateString("fr-FR", d.getFullYear() === auj.getFullYear() ? { weekday: "long", day: "numeric", month: "long" } : { day: "numeric", month: "long", year: "numeric" }), retard: false };
}
