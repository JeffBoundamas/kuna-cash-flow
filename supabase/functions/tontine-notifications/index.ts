import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const today = new Date();
    const todayStr = today.toISOString().split("T")[0];

    // Get all active tontines with their members
    const { data: tontines, error: tErr } = await supabase
      .from("tontines")
      .select("*")
      .eq("status", "active");

    if (tErr) throw tErr;

    const notifications: Array<{
      user_id: string;
      type: string;
      title: string;
      body: string;
      related_tontine_id: string | null;
    }> = [];
    // WhatsApp variables kept aside (same index as notifications), never inserted
    const waVars: string[][] = [];
    const fmt = (n: number) => `${n.toLocaleString("fr-FR")} FCFA`;

    for (const tontine of tontines ?? []) {
      const { data: members } = await supabase
        .from("tontine_members")
        .select("*")
        .eq("tontine_id", tontine.id)
        .order("position_in_order", { ascending: true });

      if (!members || members.length === 0) continue;

      const userId = tontine.user_id;
      const potAmount = tontine.contribution_amount * tontine.total_members;

      // Calculate current cycle due date
      const startDate = new Date(tontine.start_date);
      const cycleDueDate = new Date(startDate);
      if (tontine.frequency === "monthly") {
        cycleDueDate.setMonth(cycleDueDate.getMonth() + (tontine.current_cycle - 1));
      } else {
        cycleDueDate.setDate(cycleDueDate.getDate() + (tontine.current_cycle - 1) * 7);
      }
      const cycleDueDateStr = cycleDueDate.toISOString().split("T")[0];

      // TRIGGER 1: Cotisation reminder — 3 days before due
      const reminderDate = new Date(cycleDueDate);
      reminderDate.setDate(reminderDate.getDate() - 3);
      const reminderDateStr = reminderDate.toISOString().split("T")[0];

      if (todayStr === reminderDateStr) {
        const dueDateFormatted = cycleDueDate.toLocaleDateString("fr-FR", {
          day: "numeric",
          month: "long",
        });

        // Check no duplicate
        const { data: existing } = await supabase
          .from("notifications")
          .select("id")
          .eq("user_id", userId)
          .eq("type", "cotisation_reminder")
          .eq("related_tontine_id", tontine.id)
          .gte("created_at", todayStr)
          .limit(1);

        if (!existing || existing.length === 0) {
          notifications.push({
            user_id: userId,
            type: "cotisation_reminder",
            title: "Cotisation à venir",
            body: `Votre cotisation de ${tontine.contribution_amount.toLocaleString("fr-FR")} FCFA pour ${tontine.name} est due dans 3 jours (le ${dueDateFormatted}).`,
            related_tontine_id: tontine.id,
          });
          waVars.push([fmt(tontine.contribution_amount), tontine.name, dueDateFormatted]);
        }
      }

      // TRIGGER 2: Cotisation late — 1 day after due
      const lateDate = new Date(cycleDueDate);
      lateDate.setDate(lateDate.getDate() + 1);
      const lateDateStr = lateDate.toISOString().split("T")[0];

      if (todayStr === lateDateStr) {
        // Check if payment was logged for this cycle
        const { data: payments } = await supabase
          .from("tontine_payments")
          .select("id")
          .eq("tontine_id", tontine.id)
          .eq("user_id", userId)
          .eq("cycle_number", tontine.current_cycle)
          .eq("type", "contribution")
          .limit(1);

        if (!payments || payments.length === 0) {
          const { data: existing } = await supabase
            .from("notifications")
            .select("id")
            .eq("user_id", userId)
            .eq("type", "cotisation_late")
            .eq("related_tontine_id", tontine.id)
            .gte("created_at", todayStr)
            .limit(1);

          if (!existing || existing.length === 0) {
            notifications.push({
              user_id: userId,
              type: "cotisation_late",
              title: "Cotisation en retard",
              body: `Votre cotisation pour ${tontine.name} était due hier. N'oubliez pas de l'enregistrer.`,
              related_tontine_id: tontine.id,
            });
          waVars.push([tontine.name]);
          }
        }
      }

      // TRIGGER 3: Pot upcoming — 7 days before user's payout
      const currentUserMember = members.find((m) => m.is_current_user);
      if (currentUserMember?.payout_date) {
        const payoutDate = new Date(currentUserMember.payout_date);
        const upcomingDate = new Date(payoutDate);
        upcomingDate.setDate(upcomingDate.getDate() - 7);
        const upcomingDateStr = upcomingDate.toISOString().split("T")[0];

        if (todayStr === upcomingDateStr && !currentUserMember.has_received_pot) {
          const { data: existing } = await supabase
            .from("notifications")
            .select("id")
            .eq("user_id", userId)
            .eq("type", "pot_upcoming")
            .eq("related_tontine_id", tontine.id)
            .gte("created_at", todayStr)
            .limit(1);

          if (!existing || existing.length === 0) {
            notifications.push({
              user_id: userId,
              type: "pot_upcoming",
              title: "Bonne nouvelle !",
              body: `Vous recevrez le pot de ${potAmount.toLocaleString("fr-FR")} FCFA de ${tontine.name} dans 7 jours !`,
              related_tontine_id: tontine.id,
            });
          waVars.push([fmt(potAmount), tontine.name]);
          }
        }
      }
    }

    // ── OBLIGATION NOTIFICATIONS ──
    const { data: obligations, error: obErr } = await supabase
      .from("obligations")
      .select("*")
      .in("status", ["active", "partially_paid"]);

    if (obErr) throw obErr;

    for (const ob of obligations ?? []) {
      if (!ob.due_date) continue;

      const dueDate = new Date(ob.due_date);
      const dueDateStr = dueDate.toISOString().split("T")[0];

      // Reminder 3 days before due
      const reminderDate = new Date(dueDate);
      reminderDate.setDate(reminderDate.getDate() - 3);
      const reminderDateStr = reminderDate.toISOString().split("T")[0];

      if (todayStr === reminderDateStr) {
        const dueDateFormatted = dueDate.toLocaleDateString("fr-FR", {
          day: "numeric",
          month: "long",
        });
        const label = ob.type === "engagement" ? "Engagement" : "Créance";
        const amountStr = ob.remaining_amount.toLocaleString("fr-FR");

        const { data: existing } = await supabase
          .from("notifications")
          .select("id")
          .eq("user_id", ob.user_id)
          .eq("type", "obligation_reminder")
          .gte("created_at", todayStr)
          .limit(1);

        if (!existing || existing.length === 0) {
          notifications.push({
            user_id: ob.user_id,
            type: "obligation_reminder",
            title: `${label} à venir`,
            body: `${label} de ${amountStr} FCFA envers ${ob.person_name} échoit le ${dueDateFormatted}.`,
            related_tontine_id: ob.linked_tontine_id,
          });
          waVars.push([fmt(ob.remaining_amount), ob.person_name, dueDateFormatted]);
        }
      }

      // Late — 1 day after due
      const lateDate = new Date(dueDate);
      lateDate.setDate(lateDate.getDate() + 1);
      const lateDateStr = lateDate.toISOString().split("T")[0];

      if (todayStr === lateDateStr) {
        const label = ob.type === "engagement" ? "Engagement" : "Créance";
        const amountStr = ob.remaining_amount.toLocaleString("fr-FR");

        const { data: existing } = await supabase
          .from("notifications")
          .select("id")
          .eq("user_id", ob.user_id)
          .eq("type", "obligation_late")
          .gte("created_at", todayStr)
          .limit(1);

        if (!existing || existing.length === 0) {
          notifications.push({
            user_id: ob.user_id,
            type: "obligation_late",
            title: `${label} en retard`,
            body: `${label} de ${amountStr} FCFA envers ${ob.person_name} était dû hier. Pensez à le régulariser.`,
            related_tontine_id: ob.linked_tontine_id,
          });
          waVars.push([fmt(ob.remaining_amount), ob.person_name]);
        }
      }
    }

    // Batch insert all notifications
    let whatsappCalled = 0;
    if (notifications.length > 0) {
      const { data: inserted, error: insertErr } = await supabase
        .from("notifications")
        .insert(notifications)
        .select("id, user_id, type");
      if (insertErr) throw insertErr;

      // ── WHATSAPP (account owner only, never tontine members) ──
      try {
        const userIds = [...new Set((inserted ?? []).map((n) => n.user_id))];
        if (userIds.length > 0) {
          const [{ data: prefsRows }, { data: profileRows }] = await Promise.all([
            supabase.from("notification_preferences").select("*").in("user_id", userIds),
            supabase.from("profiles").select("user_id, phone").in("user_id", userIds),
          ]);
          const prefsBy = new Map((prefsRows ?? []).map((p) => [p.user_id, p as Record<string, unknown>]));
          const phoneBy = new Map((profileRows ?? []).map((p) => [p.user_id, p.phone as string | null]));

          for (let i = 0; i < (inserted ?? []).length; i++) {
            const n = inserted![i];
            const p = prefsBy.get(n.user_id);
            const phone = phoneBy.get(n.user_id);
            const ok = p?.whatsapp_opt_in === true && p?.whatsapp_enabled === true && p?.[n.type] === true &&
              !!phone && /^\+[1-9]\d{7,14}$/.test(phone);
            if (!ok) continue;
            try {
              await fetch(`${supabaseUrl}/functions/v1/send-whatsapp`, {
                method: "POST",
                headers: { Authorization: `Bearer ${serviceRoleKey}`, "Content-Type": "application/json" },
                body: JSON.stringify({ user_id: n.user_id, notification_type: n.type, variables: waVars[i] ?? [], notification_id: n.id }),
              });
              whatsappCalled++;
            } catch (e) {
              console.error("send-whatsapp call failed:", (e as Error).message);
            }
          }
        }
      } catch (e) {
        console.error("WhatsApp dispatch failed:", (e as Error).message);
      }
    }

    return new Response(
      JSON.stringify({ generated: notifications.length, whatsapp_called: whatsappCalled }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
