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