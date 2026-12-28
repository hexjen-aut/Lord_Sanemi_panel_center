"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { todayStr } from "@/lib/date";
import { PROJECT_NAMES } from "@/lib/constants";
import { CATEGORIES } from "@/lib/budget/categories";
import type { Contexte } from "@/lib/os/donnees";
import { nouvelleTache } from "@/lib/os/taches";
import { inputClass } from "@/components/ui/Modal";
import { Confettis } from "./Effets";

type Type = "depense" | "tache" | "idee" | "journal";

const TYPES: Record<Type, { nom: string; question: string; exemple: string; suite: string }> = {
  depense: { nom: "Dépense", question: "Pour quoi ?", exemple: "Taxi, courses, recharge", suite: "Compte tout de suite dans Budget." },
  tache: { nom: "Tâche", question: "Quoi faire ?", exemple: "Relancer un vendeur", suite: "S'ajoute à ta liste d'aujourd'hui." },
  idee: { nom: "Idée", question: "C'est quoi l'idée ?", exemple: "Écris comme ça vient", suite: "Se range dans Carnet." },
  journal: { nom: "Journal", question: "Comment s'est passée la journée ?", exemple: "Quelques mots suffisent", suite: "S'ajoute à la page du jour." },
};

export function Noter({ os }: { os: Contexte }) {
  const [type, setType] = useState<Type>("depense");
  const [texte, setTexte] = useState("");
  const [montant, setMontant] = useState("");
  const [recu, setRecu] = useState(false);
  const [categorie, setCategorie] = useState("");
  const [projet, setProjet] = useState("perso");
  const [occupe, setOccupe] = useState(false);
  const [fait, setFait] = useState(0);
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);
  const t = TYPES[type];
  const { userId } = os;

  // Même libellé qu'une dépense passée : même catégorie.
  const devinee =
    os.ops.find((o) => o.type === "expense" && texte.trim() && o.label?.toLowerCase() === texte.trim().toLowerCase())?.category ?? "divers";
  const cat = categorie || devinee;

  async function ecrire(): Promise<string | null> {
    const mot = texte.trim();
    if (type === "depense") {
      const n = parseFloat(montant.replace(/\s/g, "").replace(",", "."));
      if (!(n > 0)) return "Écris un montant.";
      if (!mot) return "Dis pour quoi.";
      const { error } = await supabase.from("sanemi_transactions").insert({
        type: recu ? "income" : "expense",
        date: todayStr(),
        label: mot,
        produit: mot,
        amount: n,
        category: recu ? "autre_in" : cat,
        user_id: userId,
      });
      return error && "Pas enregistré. Réessaie.";
    }
    if (!mot) return "Écris quelque chose d'abord.";
    if (type === "tache") {
      const { error } = await supabase.from("sanemi_tasks").insert(nouvelleTache(mot, projet, userId));
      return error && "Pas enregistré. Réessaie.";
    }
    if (type === "idee") {
      const ligne = mot.split("\n")[0];
      const { error } = await supabase.from("sanemi_ideas").insert({
        title: ligne.length > 80 ? `${ligne.slice(0, 79)}…` : ligne,
        content: mot,
        project: projet === "perso" ? "general" : projet,
        kind: "idee",
        status: "nouvelle",
        user_id: userId,
      });
      return error && "Pas enregistré. Réessaie.";
    }
    const date = todayStr();
    const { data, error: lecture } = await supabase.from("sanemi_journal").select("recit").eq("user_id", userId).eq("date", date).maybeSingle();
    if (lecture) return "Pas enregistré. Réessaie.";
    const { error } = await supabase
      .from("sanemi_journal")
      .upsert({ user_id: userId, date, recit: [data?.recit, mot].filter(Boolean).join("\n") }, { onConflict: "user_id,date" });
    return error && "Pas enregistré. Réessaie.";
  }

  async function enregistrer() {
    if (occupe) return;
    setOccupe(true);
    const probleme = await ecrire();
    setOccupe(false);
    if (probleme) return setMessage({ ok: false, texte: probleme });
    setMessage({ ok: true, texte: "Enregistré" });
    setFait((n) => n + 1);
    setTexte("");
    setMontant("");
    setCategorie("");
    void os.recharger();
  }

  return (
    <form
      className="flex min-h-[calc(100dvh-40px)] flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        void enregistrer();
      }}
    >
      <div className="flex justify-end">
        <a href="#accueil" className="flex min-h-11 items-center text-[15px] font-semibold text-ink-muted">
          Fermer
        </a>
      </div>
      <h1 className="titre monte mt-2">Qu&apos;est-ce que tu notes ?</h1>
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        {(Object.keys(TYPES) as Type[]).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={type === k}
            onClick={() => {
              setType(k);
              setMessage(null);
            }}
            className={`flex min-h-[56px] cursor-pointer items-center rounded-xl px-4 text-[17px] font-bold transition ${
              type === k ? "bg-orange text-black" : "bg-surface-2"
            }`}
          >
            {TYPES[k].nom}
          </button>
        ))}
      </div>

      {type === "depense" && (
        <div className="monte mt-6">
          <div className="flex items-center justify-between">
            <label htmlFor="montant" className="text-[15px] text-ink-muted">
              Montant {recu ? "reçu" : "dépensé"}
            </label>
            <button type="button" onClick={() => setRecu(!recu)} className="min-h-11 cursor-pointer text-[15px] font-semibold text-orange">
              {recu ? "C'est une dépense" : "C'est de l'argent reçu"}
            </button>
          </div>
          <div className="flex items-baseline gap-2.5 border-b-2 border-orange">
            <input
              id="montant"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              value={montant}
              onChange={(e) => setMontant(e.target.value)}
              className="min-w-0 flex-1 bg-transparent text-[64px] font-extrabold leading-tight tabular-nums outline-none [font-stretch:75%] placeholder:text-[#77757a]"
            />
            <span className="text-[28px] font-bold">DH</span>
          </div>
        </div>
      )}

      <label htmlFor="texte" className="mt-6 text-[15px] text-ink-muted">
        {t.question}
      </label>
      <textarea
        id="texte"
        rows={type === "depense" || type === "tache" ? 1 : 4}
        value={texte}
        placeholder={t.exemple}
        onChange={(e) => {
          setTexte(e.target.value);
          setMessage(null);
        }}
        className={`${inputClass} mt-2 resize-none rounded-xl px-4 py-3.5 text-lg`}
      />

      {type === "depense" && !recu && (
        <label className="mt-4 block text-[15px] text-ink-muted">
          Catégorie
          <select value={cat} onChange={(e) => setCategorie(e.target.value)} className={`${inputClass} mt-2 min-h-12`}>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nom}
              </option>
            ))}
          </select>
        </label>
      )}
      {(type === "tache" || type === "idee") && (
        <label className="mt-4 block text-[15px] text-ink-muted">
          Projet
          <select value={projet} onChange={(e) => setProjet(e.target.value)} className={`${inputClass} mt-2 min-h-12`}>
            {["perso", "wenna", "hexjen", "myria", "fixi"].map((p) => (
              <option key={p} value={p}>
                {PROJECT_NAMES[p]}
              </option>
            ))}
          </select>
        </label>
      )}
      <p className="mt-3 text-[15px] text-ink-muted">{t.suite}</p>

      <div className="relative mt-auto pt-6">
        {fait > 0 && <Confettis key={fait} versLeHaut />}
        <p role="status" className={`min-h-8 font-semibold ${message?.ok ? "text-green" : "text-red"}`}>
          {message && (
            <span key={`${fait}${message.texte}`} className="pop inline-block">
              {message.texte}
            </span>
          )}
        </p>
        <button type="submit" disabled={occupe} className="min-h-[58px] w-full cursor-pointer rounded-xl bg-orange text-lg font-extrabold text-black transition disabled:opacity-60">
          {occupe ? "Un instant…" : "Enregistrer"}
        </button>
      </div>
    </form>
  );
}
