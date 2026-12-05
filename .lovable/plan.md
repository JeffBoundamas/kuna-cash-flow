# Rappels WhatsApp (envoi seul)

## Fichiers
- `src/lib/phone.ts` (nouveau) : `normalize(raw)` (retire espaces, `-`, `.`, `(`, `)` ; `00` initial → `+`) et `isValidE164(v)` (`/^\+[1-9]\d{7,14}$/`).
- `src/pages/Settings.tsx` : champ téléphone uniquement — pré-remplir « +241 » si vide au chargement ; à l'enregistrement : normaliser ; vide (ou « +241 » seul) → `null` ; invalide → pas d'enregistrement + message « Numéro invalide. Saisissez-le au format international, ex. +241 77 12 34 56. » ; libellé « Numéro WhatsApp (format international) », placeholder « +241 77 12 34 56 ».
- `src/hooks/use-notification-preferences.ts` : 3 nouveaux champs dans le type et la mise à jour ; lecture de `profiles.phone` pour savoir si le numéro est valide.
- `src/pages/NotificationSettings.tsx` : carte « WhatsApp » (case d'accord, puis Switch si opt_in ; case désactivée + lien `/settings` si numéro absent/invalide). Cocher → opt_in=true, opt_in_at=now ; décocher → opt_in=false, opt_in_at=null, whatsapp_enabled=false.
- `supabase/functions/send-whatsapp/index.ts` (nouveau) : contrôle Bearer service role (401 sinon), Zod sur `{ user_id, notification_type, variables: string[], notification_id? }`, relit téléphone + préférences, vérifie les 4 conditions, déduplication sur `notification_id`, interface `WhatsAppProvider` + fournisseur `meta-cloud` (v21.0, `language.code = "fr"`), « secrets manquants » → skipped sans appel réseau, erreur HTTP → failed, correspondance des 5 types dans le code. Écrit dans `whatsapp_log`.
- `supabase/config.toml` : ajout `[functions.send-whatsapp] verify_jwt = false`.
- `supabase/functions/tontine-notifications/index.ts` : garder les variables WhatsApp à part, `.insert(...).select("id, user_id, type")`, une requête prefs + une requête profiles pour les user_id concernés, appel de send-whatsapp seulement si les 4 conditions sont remplies, try/catch par appel, `whatsapp_called` dans la réponse.
- `src/integrations/supabase/types.ts` : régénéré.
- Aucune lecture de `tontine_members.phone_number` ; `generate-obligations` intact.

## Migration SQL
```sql
ALTER TABLE public.notification_preferences
  ADD COLUMN whatsapp_opt_in boolean NOT NULL DEFAULT false,
  ADD COLUMN whatsapp_opt_in_at timestamptz NULL,
  ADD COLUMN whatsapp_enabled boolean NOT NULL DEFAULT false;

CREATE TABLE public.whatsapp_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  notification_id uuid NULL UNIQUE REFERENCES public.notifications(id) ON DELETE SET NULL,
  notification_type text NOT NULL,
  template_name text,
  status text NOT NULL CHECK (status IN ('sent','skipped','failed')),
  reason text,
  provider text,
  provider_message_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX whatsapp_log_user_id_idx ON public.whatsapp_log(user_id);

GRANT SELECT ON public.whatsapp_log TO authenticated;
GRANT ALL ON public.whatsapp_log TO service_role;

ALTER TABLE public.whatsapp_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own whatsapp log"
  ON public.whatsapp_log FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
```

## Incohérences relevées
- `notification_id` UNIQUE : un 2e log (ex. skipped puis sent après correction) pour la même notification échouerait. Le code écrira donc un seul log par notification (upsert sur `notification_id`, sans écraser un « sent »).
- Pré-remplir « +241 » : si l'utilisateur ne modifie rien et enregistre, « +241 » est invalide ; il sera traité comme vide → `null`.
