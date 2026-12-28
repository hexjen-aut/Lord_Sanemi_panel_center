"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { BASE_PROJECTS } from "@/lib/constants";
import type { Contexte } from "@/lib/os/donnees";
import { nouvelleTache, tachesDuJour } from "@/lib/os/taches";
import type { SanemiProjet } from "@/lib/types";
import { Field, Modal, inputClass } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { WennaStats } from "@/components/sections/WennaStats";
import { Compteur } from "./Effets";

const ETATS = { actif: "Actif", pause: "En pause", termine: "Terminé" };
const CLES = ["wenna", "myria", "hexjen", "fixi"];
type Fiche = Pick<SanemiProjet, "nom" | "statut" | "avancement"> & { id?: string; prochaine_action: string };

export function Projets({ os }: { os: Contexte }) {
  const [fiche, setFiche] = useState<Fiche | null>(null);
  const [occupe, setOccupe] = useState(false);
  const { projets, session, userId } = os;
  const tete = projets.find((p) => p.statut === "actif");
  const autres = projets.filter((p) => p !== tete);
  const dejaPrevue = !!tete?.prochaine_action && tachesDuJour(os.taches).some((t) => t.title === tete.prochaine_action);

  async function agir(action: () => PromiseLike<{ error: unknown }>) {
    setOccupe(true);
    const { error } = await action();
    if (!error) await os.recharger();
    setOccupe(false);
    return !error;
  }

  const reprendre = () =>
    agir(() =>
      supabase.from("sanemi_projets").insert(
        BASE_PROJECTS.map((p, i) => ({
          user_id: userId,
          cle: p.key,
          nom: p.name,
          statut: p.statut === "Pause" ? "pause" : "actif",
          avancement: p.progress,
          ordre: i,
        }))
      )
    );

  async function enregistrer() {
    if (!fiche?.nom.trim()) return;
    const ligne = {
      nom: fiche.nom.trim(),
      statut: fiche.statut,
      avancement: Math.min(100, Math.max(0, Math.round(fiche.avancement) || 0)),
      prochaine_action: fiche.prochaine_action.trim() || null,
      updated_at: new Date().toISOString(),
    };
    const ok = await agir(() =>
      fiche.id
        ? supabase.from("sanemi_projets").update(ligne).eq("id", fiche.id)
        : supabase.from("sanemi_projets").insert({ ...ligne, user_id: userId, cle: crypto.randomUUID(), ordre: projets.length })
    );
    if (ok) setFiche(null);
  }

  const ouvrir = (p: SanemiProjet) => setFiche({ ...p, prochaine_action: p.prochaine_action ?? "" });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="titre">Projets</h1>
        <button
          type="button"
          onClick={() => setFiche({ nom: "", statut: "actif", avancement: 0, prochaine_action: "" })}
          className="min-h-11 cursor-pointer text-[15px] font-semibold text-orange"
        >
          Ajouter
        </button>
      </div>

      {os.charge && !os.erreur && projets.length === 0 && (
        <div className="monte pt-6">
          <p className="text-ink-muted">Aucune fiche pour l&apos;instant. Reprends tes quatre projets, puis ajuste l&apos;avancement.</p>
          <Button variant="primary" className="mt-4 w-full" disabled={occupe} onClick={reprendre}>
            Reprendre mes projets
          </Button>
        </div>
      )}

      {tete && (
        <section className="pop -mx-2 mt-4 rounded-2xl bg-orange p-[18px] text-black">
          <button type="button" onClick={() => ouvrir(tete)} aria-label={`Modifier ${tete.nom}`} className="block w-full cursor-pointer text-left">
            <span className="flex items-baseline justify-between gap-3 text-[28px] font-extrabold leading-tight [font-stretch:78%]">
              <span>{tete.nom}</span>
              <span className="whitespace-nowrap tabular-nums">
                <Compteur valeur={tete.avancement} duree={1100} /> %
              </span>
            </span>
            <span aria-hidden className="mt-3 block h-2 rounded bg-[#c24f00]">
              <span className="pousse block h-2 rounded bg-black" style={{ width: `${tete.avancement}%`, animationDelay: ".3s" }} />
            </span>
            <span className="mt-4 block text-[15px] font-medium">Prochaine action</span>
            <span className="block text-[19px] font-bold leading-snug">{tete.prochaine_action ?? "Touche pour la choisir"}</span>
          </button>
          {tete.prochaine_action && (
            <button
              type="button"
              disabled={occupe || dejaPrevue}
              onClick={() =>
                agir(() =>
                  supabase
                    .from("sanemi_tasks")
                    .insert(nouvelleTache(tete.prochaine_action!, CLES.includes(tete.cle) ? tete.cle : "general", userId))
                )
              }
              className="mt-4 min-h-[50px] w-full cursor-pointer rounded-xl bg-black font-bold text-ink transition"
            >
              {dejaPrevue ? "Ajouté à aujourd'hui" : "Faire aujourd'hui"}
            </button>
          )}
        </section>
      )}

      <div className="pt-3">
        {autres.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => ouvrir(p)}
            className="monte flex min-h-[76px] w-full cursor-pointer items-center justify-between gap-4 border-b border-border py-2 text-left"
            style={{ animationDelay: `${0.2 + i * 0.07}s` }}
          >
            <span className="min-w-0">
              <span className="block text-lg font-bold">{p.nom}</span>
              <span className="block text-[15px] text-ink-muted">{p.prochaine_action ?? "Rien de prévu"}</span>
            </span>
            <span className={`whitespace-nowrap text-right text-[15px] font-semibold ${p.statut === "actif" ? "" : "text-ink-muted"}`}>
              {p.avancement} %<span className="block text-sm font-normal text-ink-muted">{ETATS[p.statut]}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="pt-4">
        <WennaStats />
      </div>

      {session && (
        <section className="pt-5">
          <h2 className="sous-titre">Dernière session</h2>
          <p className="mt-1.5 text-[15px] text-ink-muted">
            {session.titre}, {new Date(`${session.date}T00:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}
          </p>
          {session.resume && <p className="mt-0.5">{session.resume}</p>}
        </section>
      )}
      <a href="#objectifs" className="flex min-h-14 items-center font-semibold text-orange">
        Mes objectifs, court, moyen et long terme
      </a>

      <Modal open={!!fiche} onClose={() => setFiche(null)} title={fiche?.id ? "Modifier le projet" : "Nouveau projet"}>
        {fiche && (
          <>
            <Field label="Nom">
              <input aria-label="Nom" value={fiche.nom} onChange={(e) => setFiche({ ...fiche, nom: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Prochaine action">
              <input
                aria-label="Prochaine action"
                value={fiche.prochaine_action}
                onChange={(e) => setFiche({ ...fiche, prochaine_action: e.target.value })}
                className={inputClass}
                placeholder="Une seule chose, concrète"
              />
            </Field>
            <Field label={`Avancement, ${fiche.avancement} %`}>
              <input
                aria-label="Avancement"
                type="range"
                min={0}
                max={100}
                value={fiche.avancement}
                onChange={(e) => setFiche({ ...fiche, avancement: Number(e.target.value) })}
                className="h-11 w-full accent-orange"
              />
            </Field>
            <Field label="Statut">
              <select
                aria-label="Statut"
                value={fiche.statut}
                onChange={(e) => setFiche({ ...fiche, statut: e.target.value as SanemiProjet["statut"] })}
                className={inputClass}
              >
                {Object.entries(ETATS).map(([k, nom]) => (
                  <option key={k} value={k}>
                    {nom}
                  </option>
                ))}
              </select>
            </Field>
            <Button variant="primary" className="mt-2 w-full" disabled={occupe} onClick={enregistrer}>
              Enregistrer
            </Button>
          </>
        )}
      </Modal>
    </div>
  );
}
