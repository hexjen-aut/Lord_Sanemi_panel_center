"use client";

import { ENVELOPPES, enveloppeDe, nomCategorie } from "@/lib/budget/categories";
import { dh, quand, type Contexte } from "@/lib/os/donnees";
import { todayStr } from "@/lib/date";
import { Compteur } from "./Effets";

const TEINTES = ["#ff6a00", "#ffb080", "#f4f3f1", "#8b8990"];

export function Argent({ os }: { os: Contexte }) {
  const v = os.budget?.vraiment;
  const mois = todayStr().slice(0, 7);
  const jourDe = (o: { date: string | null; created_at: string }) => o.date || o.created_at.slice(0, 10);
  const sorties = os.ops.filter((o) => o.type === "expense" && jourDe(o).startsWith(mois) && o.category !== "ajustement");
  const total = sorties.reduce((s, o) => s + Number(o.amount), 0);
  const enveloppes = ENVELOPPES.map((e) => ({
    ...e,
    montant: sorties.filter((o) => enveloppeDe(o.category) === e.id).reduce((s, o) => s + Number(o.amount), 0),
  }));

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="titre">Argent</h1>
        <a href="https://budget-sanemi.vercel.app" className="flex min-h-11 items-center text-[15px] font-semibold text-orange">
          Ouvrir Budget
        </a>
      </div>
      <p className="mt-1 text-[15px] text-ink-muted first-letter:uppercase">
        {new Date().toLocaleDateString("fr-FR", { month: "long" })}, mêmes chiffres que Budget
      </p>

      {v && (
        <dl className="mt-5">
          {[
            ["En poche", v.disponible],
            ["Encore à payer", -v.aPayer],
          ].map(([nom, n], i) => (
            <div key={nom} className="monte flex min-h-10 items-center justify-between" style={{ animationDelay: `${0.05 + i * 0.07}s` }}>
              <dt>{nom}</dt>
              <dd className="font-bold tabular-nums">{dh(Number(n))}</dd>
            </div>
          ))}
          <div className="monte flex min-h-[58px] items-center justify-between border-t-2 border-orange" style={{ animationDelay: ".19s" }}>
            <dt className="font-bold">Je peux dépenser</dt>
            <dd className={`text-[34px] font-extrabold tabular-nums [font-stretch:78%] ${v.vraiment < 0 ? "text-red" : "text-orange"}`}>
              <Compteur valeur={Math.round(v.vraiment)} /> DH
            </dd>
          </div>
        </dl>
      )}

      <section className="pt-5">
        <h2 className="sous-titre mb-3">Où part l&apos;argent</h2>
        {total === 0 && <p className="text-ink-muted">Aucune dépense ce mois-ci.</p>}
        <div className="flex flex-col gap-3">
          {total > 0 &&
            enveloppes.map((e, i) => (
              <div key={e.id}>
                <div className="flex justify-between text-[15px]">
                  <span>{e.nom}</span>
                  <span className="font-semibold tabular-nums">{dh(e.montant)}</span>
                </div>
                <div aria-hidden className="mt-1.5 h-2 rounded bg-surface-3">
                  <div className="pousse h-2 rounded" style={{ width: `${(e.montant / total) * 100}%`, background: TEINTES[i], animationDelay: `${0.25 + i * 0.08}s` }} />
                </div>
              </div>
            ))}
        </div>
      </section>

      {!!os.budget?.dus.length && (
        <section className="pt-6">
          <h2 className="sous-titre">À payer ce mois</h2>
          {os.budget.dus.map((d) => {
            const q = quand(d.echeance);
            return (
              <div key={`${d.sorte}-${d.id}`} className="flex min-h-[52px] items-center justify-between gap-4 border-b border-border py-2">
                <span>
                  {d.sorte === "dette" ? `Je dois à ${d.intitule}` : d.intitule}
                  <span className={`block text-sm ${q.retard ? "text-red" : "text-ink-muted"}`}>{q.texte}</span>
                </span>
                <span className="whitespace-nowrap font-bold tabular-nums">{dh(d.reste)}</span>
              </div>
            );
          })}
        </section>
      )}

      <section className="pt-6">
        <h2 className="sous-titre">Dernières opérations</h2>
        {os.ops.slice(0, 8).map((o) => (
          <div key={o.id} className="flex min-h-12 items-center justify-between gap-4 border-b border-border py-2">
            <span>
              {o.label || nomCategorie(o.category)}{" "}
              <span className="text-sm text-ink-muted">
                {new Date(`${jourDe(o)}T00:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
              </span>
            </span>
            <span className={`whitespace-nowrap font-semibold tabular-nums ${o.type === "income" ? "text-green" : ""}`}>
              {o.type === "income" ? "+" : "−"} {dh(Number(o.amount))}
            </span>
          </div>
        ))}
        <a href="#finances" className="flex min-h-14 items-center font-semibold text-orange">
          Charges, comptes et historique
        </a>
      </section>
    </div>
  );
}
