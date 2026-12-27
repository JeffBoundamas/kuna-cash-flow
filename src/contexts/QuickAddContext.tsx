import { createContext, useContext } from "react";

export type QuickAddKind = "expense" | "income" | "transfer";

/** Ouvre la saisie depuis n'importe quel écran ; sans précision, reprend le dernier type utilisé. */
export const QuickAddContext = createContext<(kind?: QuickAddKind) => void>(() => {});

export const useQuickAdd = () => useContext(QuickAddContext);
