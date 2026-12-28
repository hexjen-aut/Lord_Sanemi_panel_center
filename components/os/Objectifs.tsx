"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { PROJECT_NAMES } from "@/lib/constants";
import { quand } from "@/lib/os/donnees";
import type { Horizon, SanemiObjective } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Field, Modal, inputClass } from "@/components/ui/Modal";
import { Segments } from "./Segments";
import { Confettis } from "./Effets";

const HORIZONS: [Horizon, string, string][] = [
  ["court", "Court terme", "Dans les 3 prochains mois"],
  ["moyen", "Moyen terme", "De 3 mois à 1 an"],
  ["long", "Long terme", "Dans plus d'un an"],
];
const URGENCES = { critique: "Critique", haute: "Haute", normale: "Normale" };

type Fiche = Pick<SanemiObjective, "title" | "project" | "urgence" | "progress" | "horizon"> & { id?: string; deadline: string; notes: string };

export function Objectifs({ userId }: { userId: string }) {
  const [liste, setListe] = useState<SanemiObjective[] | null>(null);
  const [erreur, setErreur] = useState(false);
  const [horizon, setHorizon] = useState<Horizon>("court");
  const [fiche, setFiche] = useState<Fiche | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [confirme, setConfirme] = useState(false);
  const [fete, setFete] = useState(0);

  const charger = useCallback(async () => {
    const { data, error } = await supabase.from("sanemi_objectives").select("*").eq("user_id", userId).order("created_at");
    setErreur(!!error);
    if (!error) setListe(data ?? []);
  }, [userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void charger();
  }, [charger]);

  const aClasser = liste?.filter((o) => !o.horizon) ?? [];
  const visibles = (liste?.filter((o) => o.horizon === horizon) ?? []).sort(
    (a, b) => Number(a.progress >= 100) - Number(b.progress >= 100) || (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999")
  );

  function ouvrir(f: Fiche) {
    setConfirme(false);
    setFiche(f);
  }
  const modifier = (o: SanemiObjective) => ouvrir({ ...o, deadline: o.deadline ?? "", notes: o.notes ?? "", progress: o.progress ?? 0 });

  async function classer(o: SanemiObjective, h: Horizon) {
    const { error } = await supabase.from("sanemi_objectives").update({ horizon: h }).eq("id", o.id);
    if (error) return;
    setHorizon(h);
    await charger();
  }

  async function enregistrer() {
    if (!fiche?.title.trim() || occupe) return;
    setOccupe(true);
    const ligne = {
      title: fiche.title.trim(),
      project: fiche.project,
      urgence: fiche.urgence,
      progress: fiche.progress,
      horizon: fiche.horizon ?? horizon,
      deadline: fiche.deadline || null,
      notes: fiche.notes,
    };
    const { error } = fiche.id
      ? await supabase.from("sanemi_objectives").update(ligne).eq("id", fiche.id)
      : await supabase.from("sanemi_objectives").insert({ ...ligne, user_id: userId });
    setOccupe(false);
    if (error) return;
    const avant = liste?.find((o) => o.id === fiche.id)?.progress ?? 0;
    if (ligne.progress >= 100 && avant < 100) setFete((n) => n + 1);
    setHorizon(ligne.horizon);
    setFiche(null);
    await charger();
  }

  async function supprimer() {
    if (!fiche?.id) return;
    if (!confirme) return setConfirme(true);
    const { error } = await supabase.from("sanemi_objectives").delete().eq("id", fiche.id);
    if (error) return;
    setFiche(null);
    await charger();
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="titre">Objectifs</h1>
        <button
          type="button"
          onClick={() => ouvrir({ title: "", project: "wenna", urgence: "normale", progress: 0, horizon, deadline: "", notes: "" })}
          className="min-h-11 cursor-pointer text-[15px] font-semibold text-orange"
        >
          Ajouter
        </button>
      </div>
      <Segments choix={[["court", "Court"], ["moyen", "Moyen"], ["long", "Long"]]} actif={horizon} choisir={setHorizon} />
      <p className="mt-3.5 text-[15px] text-ink-muted">{HORIZONS.find(([h]) => h === horizon)?.[2]}</p>
      {erreur && <p role="alert" className="mt-3 text-red">Impossible de charger tes objectifs. Vérifie ta connexion.</p>}

      {aClasser.length > 0 && (
        <section className="monte mt-4 rounded-2xl bg-surface-2 p-4">
          <h2 className="sous-titre">À classer</h2>
          {aClasser.map((o) => (
            <div key={o.id} className="pt-3">
              <p>{o.title}</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {HORIZONS.map(([h, nom]) => (
                  <button key={h} type="button" aria-label={`${o.title} : ${nom}`} onClick={() => classer(o, h)} className="min-h-11 cursor-pointer rounded-lg border border-border-strong text-[15px] font-semibold transition">
                    {nom.split(" ")[0]}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      <div className="relative pt-2">
        {fete > 0 && <Confettis key={fete} />}
        {liste && visibles.length === 0 && <p className="py-4 text-ink-muted">Aucun objectif ici. Ajoute le premier.</p>}
        {visibles.map((o, i) => {
          const atteint = o.progress >= 100;
          const q = o.deadline ? quand(o.deadline) : null;
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => modifier(o)}
              className="monte block w-full cursor-pointer border-b border-border py-4 text-left"
              style={{ animationDelay: `${Math.min(i, 8) * 0.07}s` }}
            >
              <span className="flex items-baseline justify-between gap-4">
                <span className={`text-lg font-bold leading-snug ${atteint ? "text-ink-muted" : ""}`}>{o.title}</span>
                <span className={`whitespace-nowrap font-semibold tabular-nums ${atteint ? "text-green" : ""}`}>{atteint ? "Atteint" : `${o.progress} %`}</span>
              </span>
              <span className="mt-0.5 block text-[15px] text-ink-muted">
                {PROJECT_NAMES[o.project] ?? o.project}
                {o.urgence !== "normale" && !atteint && `, urgence ${URGENCES[o.urgence].toLowerCase()}`}
                {q && !atteint && <span className={`block ${q.retard ? "text-red" : ""}`}>{q.texte}</span>}
              </span>
              <span aria-hidden className="mt-2.5 block h-2 rounded bg-surface-3">
                <span className={`pousse block h-2 rounded ${atteint ? "bg-green" : "bg-orange"}`} style={{ width: `${o.progress}%`, animationDelay: `${0.2 + i * 0.07}s` }} />
              </span>
            </button>
          );
        })}
      </div>

      <Modal open={!!fiche} onClose={() => setFiche(null)} title={fiche?.id ? "Modifier l'objectif" : "Nouvel objectif"}>
        {fiche && (
          <>
            <Field label="Objectif">
              <input aria-label="Objectif" value={fiche.title} onChange={(e) => setFiche({ ...fiche, title: e.target.value })} className={inputClass} placeholder="Ce que tu veux atteindre" />
            </Field>
            <Field label="Horizon">
              <Segments choix={[["court", "Court"], ["moyen", "Moyen"], ["long", "Long"]]} actif={fiche.horizon ?? horizon} choisir={(h) => setFiche({ ...fiche, horizon: h })} />
            </Field>
            <div className="grid grid-cols-2 gap-2.5">
              <Field label="Projet">
                <select aria-label="Projet" value={fiche.project} onChange={(e) => setFiche({ ...fiche, project: e.target.value as Fiche["project"] })} className={inputClass}>
                  {Object.entries(PROJECT_NAMES).map(([k, nom]) => (
                    <option key={k} value={k}>
                      {nom}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Urgence">
                <select aria-label="Urgence" value={fiche.urgence} onChange={(e) => setFiche({ ...fiche, urgence: e.target.value as Fiche["urgence"] })} className={inputClass}>
                  {Object.entries(URGENCES).map(([k, nom]) => (
                    <option key={k} value={k}>
                      {nom}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Date visée (facultatif)">
              <input aria-label="Date visée" type="date" value={fiche.deadline} onChange={(e) => setFiche({ ...fiche, deadline: e.target.value })} className={inputClass} />
            </Field>
            <Field label={`Avancement, ${fiche.progress} %`}>
              <input aria-label="Avancement" type="range" min={0} max={100} step={5} value={fiche.progress} onChange={(e) => setFiche({ ...fiche, progress: Number(e.target.value) })} className="h-11 w-full accent-orange" />
            </Field>
            <Field label="Notes">
              <textarea aria-label="Notes" rows={2} value={fiche.notes} onChange={(e) => setFiche({ ...fiche, notes: e.target.value })} className={inputClass} />
            </Field>
            <Button variant="primary" className="w-full" disabled={occupe} onClick={enregistrer}>
              Enregistrer
            </Button>
            {fiche.id && (
              <button type="button" onClick={supprimer} className="mt-2 min-h-11 w-full cursor-pointer text-[15px] font-semibold text-red">
                {confirme ? "Appuie encore pour supprimer" : "Supprimer"}
              </button>
            )}
          </>
        )}
      </Modal>
    </div>
  );
}
