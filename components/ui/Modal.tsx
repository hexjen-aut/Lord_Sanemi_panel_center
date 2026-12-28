import { ReactNode } from "react";

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-md max-h-[88dvh] animate-fade-in overflow-y-auto rounded-2xl border border-border-strong bg-surface-1 p-6">
        <button
          onClick={onClose}
          className="absolute right-5 top-4 flex min-h-11 items-center text-[15px] font-semibold text-ink-muted hover:text-ink cursor-pointer"
        >
          Fermer
        </button>
        <div className="mb-4 pr-20 font-display text-xl font-bold">{title}</div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mb-3">
      <label className="mb-1 block text-sm text-ink-muted">
        {label}
      </label>
      {children}
    </div>
  );
}

export const inputClass =
  "w-full rounded-lg border border-border-strong bg-surface-2 px-3 py-2.5 text-base text-ink outline-none focus:border-orange transition-colors";
