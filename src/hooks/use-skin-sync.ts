import { useCallback, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { PENDING_KEY, isSkin, setSkin, useSkin, type SkinId } from "@/lib/skins";

const save = async (id: SkinId) => {
  const { error } = await supabase.auth.updateUser({ data: { habillage: id } });
  if (!error) localStorage.removeItem(PENDING_KEY);
};

/** L'habillage suit le compte d'un appareil à l'autre ; l'assistant WhatsApp s'en sert aussi pour le rapport PDF. */
export const useSkinSync = () => {
  const { user } = useAuth();
  const local = useSkin();
  const account = user?.user_metadata?.habillage;
  useEffect(() => {
    if (!user) return;
    const pending = localStorage.getItem(PENDING_KEY) === "1";
    if (pending || !isSkin(account)) void save(local).catch(() => {});
    else if (account !== local) setSkin(account);
    // Au chargement du compte seulement : ensuite, c'est le choix de l'utilisateur qui compte.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);
};

export const useChooseSkin = () =>
  useCallback((id: SkinId) => {
    setSkin(id);
    localStorage.setItem(PENDING_KEY, "1");
    void save(id).catch(() => {});
  }, []);
