"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { RESSENTIS } from "@/lib/patterns/constants";
import type { Contexte } from "@/lib/os/donnees";
import { nouvelleTache, tachesDuJour } from "@/lib/os/taches";
import type { SanemiAlternative, SanemiEnvie, SanemiPattern } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { inputClass } from "@/components/ui/Modal";
import { Segments } from "./Segments";
import { Confettis, calme } from "./Effets";

type Mode = "taches" | "envies" | "place";
interface Choix {
  id: string;
  nom: string;
  poids: number;
}
interface Suivi {
  statut: "realisee" | "planifiee" | "non";
  satisfaction: number | null;
  ressenti: string | null;
}

const MODES: Record<Mode, { aide: string; oui: string; suite: string; vide: string; ajout: string }> = {
  taches: {
    aide: "Elle choisit parmi tes tâches, tu commences.",
    oui: "Je m'y mets",
    suite: "C'est parti pour",
    vide: "Il faut au moins deux tâches à faire aujourd'hui.",
    ajout: "Ajouter une tâche",
  },
  envies: {
    aide: "Ce qui te fait envie. Laquelle, aujourd'hui ?",
    oui: "Je la fais",
    suite: "Envie choisie",
    vide: "Ajoute au moins deux envies pour tourner.",
    ajout: "Ajouter une envie",
  },
  place: {
    aide: "Une envie que tu veux éviter ? Fais autre chose.",
    oui: "Je fais ça",
    suite: "Bien joué, tu fais",
    vide: "Ajoute au moins deux choses à faire à la place.",
    ajout: "Ajouter une chose à faire",
  },
};

const TEINTES = ["#ff6a00", "#ffb080", "#f4f3f1", "#ff8f47", "#c9c6c2"];
const court = (s: string) => (s.length > 15 ? `${s.slice(0, 14).trimEnd()}…` : s);

function decouper(items: Choix[]) {
  const total = items.reduce((t, i) => t + i.poids, 0);
  return items.map((it, i) => {
    const debut = (items.slice(0, i).reduce((t, x) => t + x.poids, 0) / total) * 360;
    const pas = (it.poids / total) * 360;
    const pt = (deg: number) => {
      const r = ((deg - 90) * Math.PI) / 180;
      return `${(160 + 156 * Math.cos(r)).toFixed(2)} ${(160 + 156 * Math.sin(r)).toFixed(2)}`;
    };
    // La dernière part touche la première : jamais la même couleur.
    const teinte = i === items.length - 1 && i % TEINTES.length === 0 ? TEINTES[1] : TEINTES[i % TEINTES.length];
    return { ...it, pas, milieu: debut + pas / 2, teinte, d: `M160 160 L${pt(debut)} A156 156 0 ${pas > 180 ? 1 : 0} 1 ${pt(debut + pas)} Z` };
  });
}

/** Choisit une part selon son poids, et l'endroit de la part où s'arrêter. */
function tirer(parts: ReturnType<typeof decouper>) {
  const total = parts.reduce((t, p) => t + p.poids, 0);
  let x = Math.random() * total;
  let i = 0;
  while (i < parts.length - 1 && x > parts[i].poids) x -= parts[i++].poids;
  return { i, cible: parts[i].milieu + (Math.random() - 0.5) * parts[i].pas * 0.6 };
}

export function Roue({ os }: { os: Contexte }) {
  const { userId } = os;
  const [mode, setMode] = useState<Mode>("taches");
  const [envies, setEnvies] = useState<SanemiEnvie[]>([]);
  const [patterns, setPatterns] = useState<SanemiPattern[]>([]);
  const [alternatives, setAlternatives] = useState<SanemiAlternative[]>([]);
  const [patternId, setPatternId] = useState("");
  const [ecartees, setEcartees] = useState<string[]>([]);
  const [pese, setPese] = useState(false);
  const [angle, setAngle] = useState(0);
  const [tourne, setTourne] = useState(false);
  const [gagnant, setGagnant] = useState<Choix | null>(null);
  const [accepte, setAccepte] = useState(false);
  const [edite, setEdite] = useState(false);
  const [saisie, setSaisie] = useState("");
  const [message, setMessage] = useState("");
  const [suivi, setSuivi] = useState<Suivi | null>(null);
  const minuteur = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const charger = useCallback(async () => {
    const lire = (t: string) => supabase.from(t).select("*").eq("user_id", userId).order("created_at");
    // Les envies intimes sont chiffrées : elles restent dans Patterns, derrière le code.
    const [e, p, a] = await Promise.all([
      lire("sanemi_envies").eq("archived", false).eq("is_encrypted", false),
      lire("sanemi_patterns").eq("is_intime", false),
      lire("sanemi_alternatives"),
    ]);
    setEnvies(e.data ?? []);
    setPatterns(p.data ?? []);
    setAlternatives(a.data ?? []);
  }, [userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void charger();
    return () => clearTimeout(minuteur.current);
  }, [charger]);

  const pattern = patternId || patterns[0]?.id || "";
  const items: Choix[] =
    mode === "taches"
      ? tachesDuJour(os.taches)
          .filter((t) => (!t.done || t.id === gagnant?.id) && !ecartees.includes(t.id))
          .map((t) => ({ id: t.id, nom: t.title, poids: 1 }))
      : mode === "envies"
        ? envies.map((e) => ({ id: e.id, nom: e.label, poids: pese ? e.intensite : 1 }))
        : alternatives.filter((a) => a.pattern_id === pattern).map((a) => ({ id: a.id, nom: a.label, poids: 1 }));
  const parts = decouper(items);
  const c = MODES[mode];
  const assez = items.length >= 2;

  function remettre() {
    clearTimeout(minuteur.current);
    setTourne(false);
    setGagnant(null);
    setAccepte(false);
    setSuivi(null);
    setMessage("");
  }

  function tourner() {
    if (tourne || !assez) return;
    const { i, cible } = tirer(parts);
    const doux = calme();
    remettre();
    setTourne(true);
    setAngle((a) => a + ((((-cible - a) % 360) + 360) % 360) + (doux ? 0 : 1800));
    minuteur.current = setTimeout(
      () => {
        navigator.vibrate?.(30);
        setTourne(false);
        setGagnant({ id: parts[i].id, nom: parts[i].nom, poids: 1 });
      },
      doux ? 50 : 3300
    );
  }

  async function ajouter() {
    const nom = saisie.trim();
    if (!nom) return;
    if (mode === "place" && !pattern) return setMessage("Crée d'abord un pattern dans Patterns.");
    const { error } =
      mode === "taches"
        ? await supabase.from("sanemi_tasks").insert(nouvelleTache(nom, "perso", userId))
        : mode === "envies"
          ? await supabase.from("sanemi_envies").insert({ user_id: userId, label: nom, categorie: "général", intensite: 5 })
          : await supabase.from("sanemi_alternatives").insert({ user_id: userId, pattern_id: pattern, label: nom });
    if (error) return setMessage("Pas ajouté. Réessaie.");
    setSaisie("");
    setMessage("Ajouté à la roue.");
    await (mode === "taches" ? os.recharger() : charger());
  }

  async function retirer(id: string) {
    setMessage("");
    // Une tâche sort seulement du tirage, elle reste dans ta liste.
    if (mode === "taches") return setEcartees((e) => [...e, id]);
    const { error } =
      mode === "envies"
        ? await supabase.from("sanemi_envies").update({ archived: true }).eq("id", id)
        : await supabase.from("sanemi_alternatives").delete().eq("id", id);
    if (error) return setMessage("Pas retiré. Réessaie.");
    await charger();
  }

  function accepter() {
    setAccepte(true);
    if (mode === "envies") setSuivi({ statut: "planifiee", satisfaction: null, ressenti: null });
  }

  async function finirTache() {
    if (!gagnant) return;
    const { error } = await supabase.from("sanemi_tasks").update({ done: true }).eq("id", gagnant.id);
    if (error) return;
    remettre();
    setMessage("Tâche faite, bravo.");
    await os.recharger();
  }

  async function garderSuivi() {
    if (!suivi || !gagnant) return;
    const { error } = await supabase.from("sanemi_envie_tirages").insert({
      user_id: userId,
      envie_id: gagnant.id,
      intensite: envies.find((e) => e.id === gagnant.id)?.intensite ?? null,
      statut: suivi.statut,
      satisfaction: suivi.satisfaction,
      ressenti_apres: suivi.ressenti,
    });
    if (error) return;
    remettre();
    setMessage("C'est noté.");
  }

  return (
    <div className="flex min-h-[calc(100dvh-40px)] flex-col">
      <div className="flex items-center justify-between">
        <h1 className="titre">La roue</h1>
        <a href="#accueil" className="flex min-h-11 items-center pl-5 text-[15px] font-semibold text-ink-muted">
          Fermer
        </a>
      </div>
      <div className="mt-3.5">
        <Segments
          choix={[["taches", "À faire"], ["envies", "Envies"], ["place", "À la place"]]}
          actif={mode}
          choisir={(m) => {
            remettre();
            setAngle(0);
            setEdite(false);
            setSaisie("");
            setMode(m);
          }}
        />
      </div>
      <p className="mt-3.5 text-[15px] text-ink-muted">{c.aide}</p>
      {mode === "place" && patterns.length > 1 && (
        <select
          aria-label="Pour quelle envie"
          value={pattern}
          onChange={(e) => {
            remettre();
            setPatternId(e.target.value);
          }}
          className={`${inputClass} mt-3 min-h-12`}
        >
          {patterns.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      )}

      {edite ? (
        <div className="mt-2">
          {items.map((it) => (
            <div key={it.id} className="monte flex min-h-[52px] items-center justify-between gap-3 border-b border-border">
              <span>{it.nom}</span>
              <button type="button" aria-label={`Retirer ${it.nom}`} onClick={() => retirer(it.id)} className="min-h-11 cursor-pointer pl-3 text-[15px] font-semibold text-red">
                Retirer
              </button>
            </div>
          ))}
          <form
            className="mt-5"
            onSubmit={(e) => {
              e.preventDefault();
              void ajouter();
            }}
          >
            <label htmlFor="nouveau" className="text-[15px] text-ink-muted">
              {c.ajout}
            </label>
            <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2.5">
              <input id="nouveau" value={saisie} maxLength={80} onChange={(e) => setSaisie(e.target.value)} className={`${inputClass} min-h-[50px]`} />
              <button type="submit" className="cursor-pointer rounded-xl bg-ink px-5 font-bold text-black transition">
                Ajouter
              </button>
            </div>
          </form>
        </div>
      ) : (
        <>
          <div key={mode} className="pop relative mx-auto mt-3.5 w-full max-w-80 pt-3.5">
            {assez ? (
              <svg
                viewBox="0 0 320 320"
                role="img"
                aria-label={`Roue de ${items.length} choix`}
                className="block w-full"
                style={{
                  transform: `rotate(${angle}deg)`,
                  transition: tourne ? "transform 3.2s cubic-bezier(0.12, 0.72, 0.1, 1)" : "none",
                }}
              >
                {parts.map((p) => (
                  <g key={p.id} style={{ opacity: gagnant && gagnant.id !== p.id ? 0.28 : 1, transition: "opacity .4s" }}>
                    <path d={p.d} fill={p.teinte} stroke="#0c0c0d" strokeWidth={3} />
                    {p.pas > 10 && (
                      <text x={304} y={160} textAnchor="end" dominantBaseline="central" transform={`rotate(${p.milieu - 90} 160 160)`} fill="#0c0c0d" fontSize={15} fontWeight={700}>
                        {court(p.nom)}
                      </text>
                    )}
                  </g>
                ))}
                <circle cx={160} cy={160} r={22} fill="#0c0c0d" />
              </svg>
            ) : (
              <div className="flex aspect-square items-center justify-center rounded-full border-2 border-dashed border-border-strong p-12 text-center text-ink-muted">{c.vide}</div>
            )}
            <svg
              viewBox="0 0 32 30"
              width={32}
              height={30}
              aria-hidden
              className="absolute left-1/2 top-0 -ml-4 origin-top"
              style={{ animation: tourne ? "tic .16s linear 9, tic .32s linear 1.44s 3, tic .6s ease-out 2.4s 1" : "none" }}
            >
              <path d="M2 1 L30 1 L16 28 Z" fill="#f4f3f1" stroke="#0c0c0d" strokeWidth={2} />
            </svg>
            {gagnant && !accepte && (
              <>
                <span aria-hidden className="onde pointer-events-none absolute inset-x-0 bottom-0 top-3.5 rounded-full border-[5px] border-orange" />
                <span className="absolute left-1/2 top-10">
                  <Confettis />
                </span>
              </>
            )}
          </div>
          {!tourne && !gagnant && (
            <div className="mt-1 flex flex-col items-center">
              <button type="button" onClick={() => { remettre(); setEdite(true); }} className="min-h-11 cursor-pointer text-[15px] font-semibold text-orange">
                Modifier les choix
              </button>
              {mode === "envies" && assez && (
                <button type="button" aria-pressed={pese} onClick={() => setPese(!pese)} className="min-h-11 cursor-pointer text-[15px] font-semibold text-orange">
                  {pese ? "Remettre des chances égales" : "Favoriser les envies les plus fortes"}
                </button>
              )}
            </div>
          )}
        </>
      )}

      <div role="status" className="mt-auto pt-3">
        {message && <p className="pb-3 text-[15px] text-ink-muted">{message}</p>}
        {gagnant && !edite && (
          <>
            <p className="text-[15px] text-ink-muted">{accepte ? c.suite : "La roue a choisi"}</p>
            <p className="pop mb-3.5 mt-0.5 origin-left text-[27px] font-extrabold leading-tight [font-stretch:80%]">{gagnant.nom}</p>
          </>
        )}
      </div>

      {suivi && (
        <div className="monte mb-4 flex flex-col gap-4">
          <fieldset>
            <legend className="mb-2 text-[15px] text-ink-muted">Où tu en es</legend>
            <div className="flex flex-wrap gap-2">
              {([["planifiee", "C'est prévu"], ["realisee", "C'est fait"], ["non", "Finalement non"]] as const).map(([k, nom]) => (
                <Chip key={k} active={suivi.statut === k} onClick={() => setSuivi({ ...suivi, statut: k })}>
                  {nom}
                </Chip>
              ))}
            </div>
          </fieldset>
          {suivi.statut === "realisee" && (
            <>
              <fieldset>
                <legend className="mb-2 text-[15px] text-ink-muted">Satisfaction</legend>
                <div className="flex flex-wrap gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Chip key={n} active={suivi.satisfaction === n} onClick={() => setSuivi({ ...suivi, satisfaction: n })}>
                      {n}
                    </Chip>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-[15px] text-ink-muted">Comment tu te sens après</legend>
                <div className="flex flex-wrap gap-2">
                  {RESSENTIS.map(([k, nom]) => (
                    <Chip key={k} active={suivi.ressenti === k} onClick={() => setSuivi({ ...suivi, ressenti: k })}>
                      {nom}
                    </Chip>
                  ))}
                </div>
              </fieldset>
            </>
          )}
        </div>
      )}

      {gagnant && !edite && !accepte ? (
        <div className="grid grid-cols-[1.5fr_1fr] gap-2.5">
          <Button variant="primary" className="min-h-[58px] rounded-xl text-[17px] font-extrabold" onClick={accepter}>
            {c.oui}
          </Button>
          <Button className="min-h-[58px] rounded-xl font-bold" onClick={tourner}>
            Relancer
          </Button>
        </div>
      ) : (
        <Button
          variant="primary"
          disabled={!edite && !suivi && !(accepte && mode === "taches") && (!assez || tourne)}
          className="min-h-[58px] w-full rounded-xl text-lg font-extrabold disabled:opacity-60"
          onClick={() => {
            if (edite) {
              setMessage("");
              setEdite(false);
            } else if (suivi) void garderSuivi();
            else if (accepte && mode === "taches") void finirTache();
            else tourner();
          }}
        >
          {edite ? "Voir la roue" : suivi ? "Enregistrer" : accepte && mode === "taches" ? "C'est fait" : tourne ? "Ça tourne…" : accepte ? "Tourner encore" : "Tourner la roue"}
        </Button>
      )}
    </div>
  );
}
