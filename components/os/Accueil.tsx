"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { PROJECT_NAMES } from "@/lib/constants";
import { dh, quand, type Contexte } from "@/lib/os/donnees";
import { enRetard, tachesDuJour } from "@/lib/os/taches";
import type { SanemiTask } from "@/lib/types";
import { Compteur, Confettis } from "./Effets";

export function Accueil({ os }: { os: Contexte }) {
  const [fete, setFete] = useState(0);
  // Une tâche en retard qu'on coche reste visible jusqu'à la prochaine ouverture.
  const [cochees, setCochees] = useState<string[]>([]);
  const v = os.budget?.vraiment;
  const duJour = tachesDuJour(os.taches);
  const taches = os.taches.filter((t) => duJour.includes(t) || cochees.includes(t.id));
  const reste = taches.filter((t) => !t.done).length;
  const dus = os.budget?.dus.slice(0, 3) ?? [];
  const manque = v && v.vraiment < 0;

  async function basculer(t: SanemiTask) {
    const done = !t.done;
    const avant = os.taches;
    setCochees((c) => [...c, t.id]);
    os.modifier({ taches: avant.map((x) => (x.id === t.id ? { ...x, done } : x)) });
    if (done && reste === 1) setFete((n) => n + 1);
    const { error } = await supabase.from("sanemi_tasks").update({ done }).eq("id", t.id);
    if (error) os.modifier({ taches: avant });
  }

  return (
    <div>
      <section className="descend -mx-5 -mt-[max(12px,env(safe-area-inset-top))] bg-orange px-5 pb-5 pt-[max(12px,env(safe-area-inset-top))] text-black lg:mx-0 lg:mt-0 lg:rounded-2xl lg:pt-4">
        <div className="flex min-h-11 items-center justify-between text-[15px]">
          <p className="font-semibold first-letter:uppercase">
            {new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <a href="#tout" className="flex min-h-11 items-center pl-5 font-bold">
            Tout
          </a>
        </div>
        <h1 className="mt-3 font-semibold">Ce que je peux vraiment dépenser</h1>
        <p className="mt-0.5 text-[clamp(56px,21vw,84px)] font-extrabold leading-none tracking-tight tabular-nums [font-stretch:75%]">
          {v ? <Compteur valeur={Math.round(v.vraiment)} /> : "…"} <span className="text-[32px]">DH</span>
        </p>
        {v && (
          <p className="mt-2 font-medium">
            {manque
              ? `Il manque ${dh(v.manque)} pour payer tout ce qui est prévu ce mois-ci.`
              : `${dh(Math.floor(v.parJour))} par jour jusqu'à la fin du mois.${v.aPayer > 0 ? ` Les ${dh(v.aPayer)} à payer sont déjà retirés.` : ""}`}
          </p>
        )}
      </section>

      <section className="relative pt-4">
        {fete > 0 && <Confettis key={fete} />}
        <div className="flex items-center justify-between">
          <h2 className="sous-titre">
            À faire{" "}
            {taches.length > 0 && (
              <span className="text-sm font-normal text-ink-muted [font-stretch:100%]">
                {reste === 0 ? "Tout est fait" : `${reste} sur ${taches.length}`}
              </span>
            )}
          </h2>
          <a href="#roue" className="flex min-h-11 items-center text-sm text-orange">
            Tourner la roue
          </a>
        </div>
        {os.charge && taches.length === 0 && <p className="py-3 text-ink-muted">Rien de prévu. Appuie sur Noter pour ajouter une tâche.</p>}
        {taches.map((t, i) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={t.done}
            onClick={() => basculer(t)}
            className="monte flex min-h-[54px] w-full cursor-pointer items-center gap-3.5 border-b border-border py-2 text-left"
            style={{ animationDelay: `${0.15 + Math.min(i, 8) * 0.07}s` }}
          >
            <span
              aria-hidden
              className={`h-[22px] w-[22px] shrink-0 rounded-md border-2 transition duration-300 [transition-timing-function:cubic-bezier(.3,2.2,.5,1)] ${
                t.done ? "scale-110 border-orange bg-orange" : "border-[#77757a]"
              }`}
            />
            <span className={`flex-1 transition-colors ${t.done ? "text-ink-muted" : ""}`}>
              <span
                className="transition-[background-size] duration-300"
                style={{ background: `linear-gradient(currentColor,currentColor) no-repeat 0 55% / ${t.done ? "100%" : "0%"} 2px` }}
              >
                {t.title}
              </span>
            </span>
            <span className={`text-sm ${enRetard(t) ? "text-red" : "text-ink-muted"}`}>
              {enRetard(t) ? "En retard" : (PROJECT_NAMES[t.project] ?? t.project)}
            </span>
          </button>
        ))}
      </section>

      <section className="monte pt-5" style={{ animationDelay: ".4s" }}>
        <div className="flex items-center justify-between">
          <h2 className="sous-titre">À payer bientôt</h2>
          <a href="#argent" className="flex min-h-11 items-center text-sm text-orange">
            Voir tout
          </a>
        </div>
        {os.budget && dus.length === 0 && <p className="py-3 text-ink-muted">Rien à payer d&apos;ici la fin du mois.</p>}
        {dus.map((d) => {
          const q = quand(d.echeance);
          return (
            <div key={`${d.sorte}-${d.id}`} className="flex min-h-[52px] items-center justify-between gap-4 border-b border-border py-2 last:border-none">
              <span>
                {d.sorte === "dette" ? `Je dois à ${d.intitule}` : d.intitule}
                <span className={`block text-sm ${q.retard ? "text-red" : "text-ink-muted"}`}>{q.texte}</span>
              </span>
              <span className="whitespace-nowrap font-bold tabular-nums">{dh(d.reste)}</span>
            </div>
          );
        })}
      </section>
    </div>
  );
}
