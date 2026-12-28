import type { SectionId } from "@/lib/types";

const ENTREES: [SectionId, string][] = [
  ["accueil", "Aujourd'hui"],
  ["argent", "Argent"],
  ["noter", "Noter"],
  ["projets", "Projets"],
  ["carnet", "Carnet"],
];

/** En bas sur téléphone, à gauche sur grand écran. */
export function Navigation({ actif, cachee }: { actif: SectionId; cachee: boolean }) {
  return (
    <nav
      aria-label="Navigation principale"
      className={`fixed inset-x-0 bottom-0 z-20 border-t border-border bg-black px-2.5 pb-[max(12px,env(safe-area-inset-bottom))] pt-2.5 lg:inset-y-0 lg:right-auto lg:block lg:w-56 lg:border-r lg:border-t-0 lg:p-4 ${
        cachee ? "max-lg:hidden" : ""
      }`}
    >
      <p className="mb-6 hidden px-3 font-display text-xl font-extrabold lg:block">Sanemi OS</p>
      <div className="mx-auto grid max-w-xl grid-cols-5 gap-0.5 lg:flex lg:flex-col lg:gap-1">
        {ENTREES.map(([id, nom]) => (
          <a
            key={id}
            href={`#${id}`}
            aria-current={actif === id ? "page" : undefined}
            className={`flex min-h-12 items-center justify-center rounded-xl text-[13px] font-semibold transition lg:justify-start lg:px-3 lg:text-base ${
              id === "noter" ? "bg-orange !text-[15px] font-extrabold text-black" : actif === id ? "text-orange" : "text-ink-muted"
            }`}
          >
            {nom}
          </a>
        ))}
        <a href="#tout" className={`hidden min-h-12 items-center rounded-xl px-3 font-semibold lg:flex ${actif === "tout" ? "text-orange" : "text-ink-muted"}`}>
          Tout
        </a>
      </div>
    </nav>
  );
}
