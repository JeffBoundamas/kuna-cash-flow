import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const TEMPLATES: Record<string, string> = {
  cotisation_reminder: "kuna_cotisation_rappel", // {{1}} montant, {{2}} tontine, {{3}} date
  cotisation_late: "kuna_cotisation_retard", // {{1}} tontine
  pot_upcoming: "kuna_pot_a_venir", // {{1}} montant, {{2}} tontine
  obligation_reminder: "kuna_obligation_rappel", // {{1}} montant, {{2}} personne, {{3}} date
  obligation_late: "kuna_obligation_retard", // {{1}} montant, {{2}} personne
};

interface WhatsAppProvider {
  name: string;
  send(to: string, templateName: string, lang: string, variables: string[]): Promise<{ messageId: string | null }>;
}

const metaCloud = (phoneNumberId: string, token: string): WhatsAppProvider => ({
  name: "meta-cloud",
  async send(to, templateName, lang, variables) {
    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: to.replace(/^\+/, ""),
        type: "template",
        template: {
          name: templateName,
          language: { code: lang },
          components: [{ type: "body", parameters: variables.map((text) => ({ type: "text", text })) }],
        },
      }),
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${text}`);
    let id: string | null = null;
    try { id = JSON.parse(text)?.messages?.[0]?.id ?? null; } catch { /* ignore */ }
    return { messageId: id };
  },
});

const Body = z.object({
  user_id: z.string().uuid(),
  notification_type: z.enum(Object.keys(TEMPLATES) as [string, ...string[]]),
  variables: z.array(z.string().max(500)).max(10),
  notification_id: z.string().uuid().optional(),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!serviceKey || req.headers.get("Authorization") !== `Bearer ${serviceKey}`) {
    return json({ error: "Unauthorized" }, 401);
  }

  let raw: unknown;
  try { raw = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
  const { user_id, notification_type, variables, notification_id } = parsed.data;
  const templateName = TEMPLATES[notification_type];

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey);

  const log = async (status: "sent" | "skipped" | "failed", reason: string | null, provider: string | null = null, providerMessageId: string | null = null) => {
    const row = { user_id, notification_id: notification_id ?? null, notification_type, template_name: templateName, status, reason, provider, provider_message_id: providerMessageId };
    const { error } = notification_id
      ? await supabase.from("whatsapp_log").upsert(row, { onConflict: "notification_id" })
      : await supabase.from("whatsapp_log").insert(row);
    if (error) console.error("whatsapp_log write failed:", error.message);
    return json({ status, reason });
  };

  try {
    if (notification_id) {
      const { data: existing } = await supabase.from("whatsapp_log").select("status").eq("notification_id", notification_id).maybeSingle();
      if (existing?.status === "sent") return json({ status: "already_sent" });
    }

    const [{ data: prefs }, { data: profile }] = await Promise.all([
      supabase.from("notification_preferences").select("*").eq("user_id", user_id).maybeSingle(),
      supabase.from("profiles").select("phone").eq("user_id", user_id).maybeSingle(),
    ]);

    if (!prefs?.whatsapp_opt_in) return await log("skipped", "pas d'accord WhatsApp");
    if (!prefs.whatsapp_enabled) return await log("skipped", "WhatsApp désactivé");
    if ((prefs as Record<string, unknown>)[notification_type] === false) return await log("skipped", "type désactivé");
    const phone = profile?.phone ?? null;
    if (!phone || !/^\+[1-9]\d{7,14}$/.test(phone)) return await log("skipped", "numéro absent ou invalide");

    const phoneNumberId = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID");
    const token = Deno.env.get("WHATSAPP_ACCESS_TOKEN");
    if (!phoneNumberId || !token) return await log("skipped", "secrets manquants");

    const provider = metaCloud(phoneNumberId, token);
    try {
      const { messageId } = await provider.send(phone, templateName, "fr", variables);
      return await log("sent", null, provider.name, messageId);
    } catch (e) {
      return await log("failed", (e as Error).message.slice(0, 1000), provider.name);
    }
  } catch (e) {
    console.error("send-whatsapp error:", (e as Error).message);
    return json({ error: (e as Error).message }, 500);
  }
});
