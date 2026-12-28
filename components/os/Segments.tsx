export function Segments<T extends string>({ choix, actif, choisir }: { choix: [T, string][]; actif: T; choisir: (id: T) => void }) {
  const i = choix.findIndex(([id]) => id === actif);
  return (
    <div className="relative grid rounded-xl bg-surface-2 p-1" style={{ gridTemplateColumns: `repeat(${choix.length}, minmax(0, 1fr))` }}>
      <span
        aria-hidden
        className="absolute bottom-1 left-1 top-1 rounded-[9px] bg-ink transition-transform duration-300 [transition-timing-function:cubic-bezier(.3,1.3,.5,1)]"
        style={{ width: `calc((100% - 8px) / ${choix.length})`, transform: `translateX(${i * 100}%)` }}
      />
      {choix.map(([id, nom]) => (
        <button
          key={id}
          type="button"
          aria-pressed={actif === id}
          onClick={() => choisir(id)}
          className={`relative min-h-11 cursor-pointer text-[15px] font-bold transition ${actif === id ? "text-black" : "text-ink-muted"}`}
        >
          {nom}
        </button>
      ))}
    </div>
  );
}
