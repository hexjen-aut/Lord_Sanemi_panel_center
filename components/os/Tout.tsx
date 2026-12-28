"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/Button";

const RUBRIQUES = [
  ["roue", "La roue", "Quand tu n'arrives pas à choisir"],
  ["semaine", "Semaine", "Tes tâches jour par jour"],
  ["finances", "Finances détaillées", "Charges, comptes et historique"],
  ["rappels", "Rappels", "Ce qui doit te prévenir, et quand"],
  ["clients", "Clients", "Du premier contact à la livraison"],
  ["facturation", "Facturation", "Devis et factures"],
  ["patterns", "Patterns", "Déclencheurs, envies, relations"],
];

export function Tout() {
  const [demande, setDemande] = useState(false);
  return (
    <div>
      <div className="flex justify-end">
        <a href="#accueil" className="flex min-h-11 items-center text-[15px] font-semibold text-ink-muted">
          Fermer
        </a>
      </div>
      <h1 className="titre mb-3 mt-2">Tout le reste</h1>
      {RUBRIQUES.map(([id, nom, aide], i) => (
        <a key={id} href={`#${id}`} className="monte flex min-h-[72px] flex-col justify-center border-b border-border" style={{ animationDelay: `${i * 0.06}s` }}>
          <span className="sous-titre">{nom}</span>
          <span className="text-[15px] text-ink-muted">{aide}</span>
        </a>
      ))}
      <div className="pt-6">
        {demande ? (
          <div className="monte">
            <p className="mb-3 font-semibold">Te déconnecter de cet appareil ?</p>
            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="primary" onClick={() => setDemande(false)}>
                Rester
              </Button>
              <Button onClick={() => supabase.auth.signOut()}>Déconnexion</Button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setDemande(true)} className="min-h-[52px] cursor-pointer font-semibold text-ink-muted">
            Déconnexion
          </button>
        )}
      </div>
    </div>
  );
}
