import { supabase } from "@/integrations/supabase/client";
import type { CategoryNature, CategoryType } from "@/lib/types";

/** Rubrique créée par l'application (tontine, transfert…) : reprend la plus ancienne du même nom et du même type, sinon la crée. */
export const ensureCategory = async (
  userId: string,
  wanted: { name: string; type: CategoryType; nature: CategoryNature; color: string }
): Promise<string> => {
  const { data, error } = await supabase
    .from("categories")
    .select("id")
    .eq("user_id", userId)
    .eq("name", wanted.name)
    .eq("type", wanted.type)
    .order("created_at", { ascending: true })
    .limit(1);
  // Recherche en échec : on s'arrête, sans créer de doublon.
  if (error) throw error;
  if (data.length > 0) return data[0].id;
  const { data: created, error: insertError } = await supabase
    .from("categories")
    .insert({ user_id: userId, ...wanted })
    .select("id")
    .single();
  if (insertError) throw insertError;
  return created.id;
};
