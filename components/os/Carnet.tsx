"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { todayStr } from "@/lib/date";
import type { SanemiJournalEntry } from "@/lib/types";
import { IdeasSection } from "@/components/sections/IdeasSection";
import { Segments } from "./Segments";

type Page = SanemiJournalEntry & { recit: string | null };

export function Carnet({ userId }: { userId: string }) {
  const [vue, setVue] = useState<"journal" | "idees">("journal");
  const [pages, setPages] = useState<Page[] | null>(null);
  const jour = todayStr();
  const humeur = pages?.find((p) => p.date === jour)?.humeur;

  useEffect(() => {
    let vivant = true;
    supabase
      .from("sanemi_journal")
      .select("*")
      .eq("user_id", userId)
      .order("date", { ascending: false })
      .limit(60)
      .then(({ data }) => {
        if (vivant) setPages(data ?? []);
      });
    return () => {
      vivant = false;
    };
  }, [userId]);

  async function noterHumeur(n: number) {
    const avant = pages;
    const { data, error } = await supabase
      .from("sanemi_journal")
      .upsert({ user_id: userId, date: jour, humeur: n }, { onConflict: "user_id,date" })
      .select()
      .single();
    setPages(error ? avant : [data, ...(avant ?? []).filter((p) => p.date !== jour)]);
  }

  return (
    <div>
      <h1 className="titre mb-4">Carnet</h1>
      <Segments choix={[["journal", "Journal"], ["idees", "Idées"]]} actif={vue} choisir={setVue} />

      {vue === "idees" ? (
        <div className="monte pt-6">
          <IdeasSection userId={userId} />
        </div>
      ) : (
        <>
          <section className="monte pt-6">
            <h2 className="text-[26px] font-extrabold leading-tight [font-stretch:82%]">Comment tu te sens ?</h2>
            <div className="mt-3.5 grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`Humeur ${n} sur 5`}
                  aria-pressed={humeur === n}
                  onClick={() => noterHumeur(n)}
                  className={`min-h-14 cursor-pointer rounded-xl text-[22px] font-extrabold transition duration-300 [transition-timing-function:cubic-bezier(.3,2.2,.5,1)] ${
                    humeur === n ? "scale-110 bg-orange text-black" : "bg-surface-2"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-sm text-ink-muted">
              <span>Vidé</span>
              <span>Au top</span>
            </div>
            <a href="#bilans" className="mt-1 flex min-h-11 items-center font-semibold text-orange">
              Faire le bilan complet
            </a>
          </section>
          <section className="monte pt-3" style={{ animationDelay: ".1s" }}>
            {pages?.length === 0 && <p className="text-ink-muted">Ton journal est vide. Commence par ton humeur.</p>}
            {pages?.map((p) => (
              <article key={p.id} className="border-t border-border py-5">
                <p className="text-sm text-ink-muted first-letter:uppercase">
                  {new Date(`${p.date}T00:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
                  {p.humeur ? `, ${p.humeur} sur 5` : ""}
                </p>
                {[p.recit, p.realisations, p.note_libre].filter(Boolean).map((t, i) => (
                  <p key={i} className="mt-1 whitespace-pre-line text-lg leading-normal">
                    {t}
                  </p>
                ))}
                {p.blocages && <p className="mt-1 text-ink-muted">Blocages : {p.blocages}</p>}
                {p.idee_du_jour && <p className="mt-1 text-ink-muted">Idée : {p.idee_du_jour}</p>}
              </article>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
