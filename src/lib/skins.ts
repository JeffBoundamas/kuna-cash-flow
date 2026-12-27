import { useSyncExternalStore } from "react";

/** Habillages au choix : couleurs dans `index.css` (`data-habillage`), disposition de l'accueil selon `id`. */
export const SKINS = [
  { id: "donut", name: "Grand donut", description: "Vert et or. L'accueil s'ouvre sur vos dépenses.", themeColor: "#ffffff" },
  { id: "bleu", name: "Bleu et corail", description: "L'accueil s'ouvre sur votre solde.", themeColor: "#1b2a6b" },
] as const;

export type SkinId = (typeof SKINS)[number]["id"];

const KEY = "kuna_habillage";
const listeners = new Set<() => void>();

const read = (): SkinId => {
  try {
    const saved = localStorage.getItem(KEY);
    return SKINS.find((s) => s.id === saved)?.id ?? SKINS[0].id;
  } catch {
    return SKINS[0].id;
  }
};

let current: SkinId = read();

const paint = () => {
  document.documentElement.dataset.habillage = current;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", SKINS.find((s) => s.id === current)!.themeColor);
};

/** À appeler avant le premier rendu, pour ne pas voir passer l'autre habillage. */
export const initSkin = () => {
  current = read();
  paint();
};

export const setSkin = (id: SkinId) => {
  current = id;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // Stockage refusé : le choix vaut pour cette ouverture.
  }
  paint();
  listeners.forEach((l) => l());
};

export const useSkin = (): SkinId =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current
  );
