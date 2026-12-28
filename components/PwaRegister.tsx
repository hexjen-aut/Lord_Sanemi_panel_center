"use client";

import { useEffect, useState } from "react";

const INTERVALLE = 30 * 60 * 1000;

async function versionEnLigne(): Promise<string | null> {
  try {
    const r = await fetch("/version.json", { cache: "no-store" });
    return r.ok ? ((await r.json()).version ?? null) : null;
  } catch {
    return null;
  }
}

/** Prévient quand une version plus récente est en ligne, comme dans Budget.
 *  Ne recharge jamais d'office : une saisie en cours serait perdue. */
export function PwaRegister() {
  const [dispo, setDispo] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [echec, setEchec] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const verifier = async () => {
      const v = await versionEnLigne();
      if (v && v !== process.env.NEXT_PUBLIC_VERSION) setDispo(true);
    };
    const surVisible = () => {
      if (document.visibilityState === "visible") void verifier();
    };
    void verifier();
    document.addEventListener("visibilitychange", surVisible);
    const minuteur = setInterval(verifier, INTERVALLE);
    return () => {
      document.removeEventListener("visibilitychange", surVisible);
      clearInterval(minuteur);
    };
  }, []);

  async function appliquer() {
    setOccupe(true);
    setEchec(false);
    if (!(await versionEnLigne())) {
      setOccupe(false);
      setEchec(true);
      return;
    }
    try {
      const cles = await caches.keys();
      await Promise.all(cles.map((c) => caches.delete(c)));
    } catch {
      // on recharge quand même : le cache se reconstruit tout seul
    }
    location.reload();
  }

  if (!dispo) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-[calc(92px+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl border border-orange bg-surface-1 py-2 pl-4 pr-2 text-sm"
    >
      <span>{echec ? "Pas de réseau, réessaie plus tard" : "Nouvelle version disponible"}</span>
      <button
        type="button"
        onClick={appliquer}
        disabled={occupe}
        className="min-h-11 shrink-0 cursor-pointer rounded-lg bg-orange px-4 font-bold text-black disabled:opacity-60"
      >
        {occupe ? "Mise à jour…" : "Mettre à jour"}
      </button>
    </div>
  );
}
