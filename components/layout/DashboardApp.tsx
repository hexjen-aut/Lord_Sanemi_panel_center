"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { SectionId } from "@/lib/types";
import { useDonnees } from "@/lib/os/donnees";
import { useReminderNotifications } from "@/hooks/useReminderNotifications";
import { Navigation } from "./Navigation";
import { Accueil } from "@/components/os/Accueil";
import { Argent } from "@/components/os/Argent";
import { Noter } from "@/components/os/Noter";
import { Projets } from "@/components/os/Projets";
import { Carnet } from "@/components/os/Carnet";
import { Roue } from "@/components/os/Roue";
import { Tout } from "@/components/os/Tout";
import { PlanningSection } from "@/components/sections/PlanningSection";
import { ProjectsSection } from "@/components/sections/ProjectsSection";
import { FinanceSection } from "@/components/sections/FinanceSection";
import { JournalSection } from "@/components/sections/JournalSection";
import { ClientsSection } from "@/components/sections/ClientsSection";
import { FacturationSection } from "@/components/sections/FacturationSection";
import { PatternsSection } from "@/components/sections/patterns/PatternsSection";
import { RemindersSection } from "@/components/sections/RemindersSection";

// L'écran ouvert est dans l'adresse (#argent) : le bouton Retour du téléphone
// revient à l'écran d'avant au lieu de quitter l'app.
const ecouter = (f: () => void) => {
  window.addEventListener("hashchange", f);
  return () => window.removeEventListener("hashchange", f);
};
const lireSection = () => (window.location.hash.slice(1) || "accueil") as SectionId;

const RETOUR: Partial<Record<SectionId, [SectionId, string]>> = {
  semaine: ["tout", "Tout"],
  finances: ["argent", "Argent"],
  objectifs: ["projets", "Projets"],
  bilans: ["carnet", "Carnet"],
  rappels: ["tout", "Tout"],
  clients: ["tout", "Tout"],
  facturation: ["tout", "Tout"],
  patterns: ["tout", "Tout"],
};
const PLEIN: SectionId[] = ["noter", "roue", "tout"];

export function DashboardApp({ userId }: { userId: string }) {
  const section = useSyncExternalStore(ecouter, lireSection, () => "accueil" as SectionId);
  const os = useDonnees(userId);
  const { recharger } = os;
  const notifications = useReminderNotifications(userId);
  const retour = RETOUR[section];

  useEffect(() => {
    window.scrollTo(0, 0);
    // Les écrans détaillés écrivent dans les mêmes tables : on relit en revenant.
    void recharger();
  }, [section, recharger]);

  const ecran = () => {
    switch (section) {
      case "argent":
        return <Argent os={os} />;
      case "noter":
        return <Noter os={os} />;
      case "projets":
        return <Projets os={os} />;
      case "carnet":
        return <Carnet userId={userId} />;
      case "roue":
        return <Roue os={os} />;
      case "tout":
        return <Tout />;
      case "semaine":
        return <PlanningSection userId={userId} />;
      case "finances":
        return <FinanceSection userId={userId} />;
      case "objectifs":
        return <ProjectsSection userId={userId} />;
      case "bilans":
        return <JournalSection userId={userId} />;
      case "clients":
        return <ClientsSection userId={userId} />;
      case "facturation":
        return <FacturationSection userId={userId} />;
      case "patterns":
        return <PatternsSection />;
      case "rappels":
        return <RemindersSection userId={userId} notifPermission={notifications.permission} onEnableNotifs={notifications.requestPermission} />;
      default:
        return <Accueil os={os} />;
    }
  };

  return (
    <div className="lg:pl-56">
      <main
        key={section}
        className={`mx-auto w-full overflow-x-clip px-5 pt-[max(12px,env(safe-area-inset-top))] lg:pt-8 ${retour ? "max-w-5xl" : "max-w-xl"} ${
          PLEIN.includes(section) ? "pb-[max(24px,env(safe-area-inset-bottom))]" : "pb-[calc(110px+env(safe-area-inset-bottom))]"
        }`}
      >
        {os.erreur && (
          <p role="alert" className="mb-3 rounded-xl bg-red px-4 py-3 font-semibold text-black">
            {os.erreur}{" "}
            <button type="button" className="cursor-pointer underline" onClick={() => void recharger()}>
              Réessayer
            </button>
          </p>
        )}
        {retour && (
          <a href={`#${retour[0]}`} className="mb-2 flex min-h-11 items-center text-[15px] font-semibold text-ink-muted">
            Retour à {retour[1]}
          </a>
        )}
        {ecran()}
      </main>
      <Navigation actif={retour?.[0] ?? section} cachee={PLEIN.includes(section)} />
    </div>
  );
}
