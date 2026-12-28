"use client";

import { useEffect, useState } from "react";
import { ECHEC } from "@/lib/supabase";

const TEINTES = ["#ff6a00", "#ffb080", "#f4f3f1", "#9ad9b8"];

/** Une salve de confettis depuis le point où le composant est posé. */
export function Confettis({ versLeHaut = false }: { versLeHaut?: boolean }) {
  return (
    <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 z-10 h-0 w-0">
      {Array.from({ length: 26 }, (_, i) => {
        const a = versLeHaut ? -Math.PI * (0.08 + (i / 25) * 0.84) : (i / 26) * Math.PI * 2;
        const r = 90 + ((i * 47) % 80);
        return (
          <span
            key={i}
            className="eclat absolute -left-1 -top-1 rounded-sm"
            style={{
              width: i % 3 ? 10 : 6,
              height: i % 3 ? 6 : 14,
              background: TEINTES[i % 4],
              animationDuration: `${0.9 + (i % 5) * 0.12}s`,
              transform: `translate(${Math.round(Math.cos(a) * r)}px, ${Math.round(Math.sin(a) * r + 30)}px) rotate(${(i * 83) % 540}deg)`,
            }}
          />
        );
      })}
    </span>
  );
}

export const calme = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Fait défiler un nombre jusqu'à sa valeur. */
export function Compteur({ valeur, duree = 900 }: { valeur: number; duree?: number }) {
  const [n, setN] = useState(valeur);
  useEffect(() => {
    let image = 0;
    const t0 = performance.now();
    const pas = (t: number) => {
      const k = calme() ? 1 : Math.min(1, Math.max(0, (t - t0) / duree));
      setN(Math.round(valeur * (1 - Math.pow(1 - k, 4))));
      if (k < 1) image = requestAnimationFrame(pas);
    };
    image = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(image);
  }, [valeur, duree]);
  return <>{n.toLocaleString("fr-FR")}</>;
}

/** Prévient quand un enregistrement a échoué, où que ce soit dans l'app. */
export function BandeauEchec() {
  const [texte, setTexte] = useState<string | null>(null);
  useEffect(() => {
    let minuteur: ReturnType<typeof setTimeout>;
    const montrer = (e: Event) => {
      setTexte((e as CustomEvent<string>).detail);
      clearTimeout(minuteur);
      minuteur = setTimeout(() => setTexte(null), 6000);
    };
    window.addEventListener(ECHEC, montrer);
    return () => {
      window.removeEventListener(ECHEC, montrer);
      clearTimeout(minuteur);
    };
  }, []);
  if (!texte) return null;
  return (
    <div role="alert" className="pop fixed inset-x-4 top-[calc(12px+env(safe-area-inset-top))] z-[60] mx-auto max-w-md rounded-xl bg-red px-4 py-3 text-center font-semibold text-black">
      {texte}
    </div>
  );
}
