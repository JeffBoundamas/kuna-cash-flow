import { BRAND_NAME } from "@/lib/brand";
import { ArrowLeft, Bell, MessageCircle, Coins, AlertTriangle, PartyPopper, HandCoins } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { Checkbox } from "@/components/ui/checkbox";
import { isValidE164 } from "@/lib/phone";
import { Switch } from "@/components/ui/switch";
import { useNotificationPreferences, useUpdateNotificationPreference, useProfilePhone, type NotificationPreferences } from "@/hooks/use-notification-preferences";
import { Skeleton } from "@/components/ui/skeleton";

type ToggleKey = "cotisation_reminder" | "cotisation_late" | "pot_upcoming" | "obligation_reminder" | "obligation_late";

const items: { key: ToggleKey; icon: React.ElementType; label: string; desc: string }[] = [
  { key: "cotisation_reminder", icon: Coins, label: "Rappels de cotisation", desc: "3 jours avant l'échéance d'une cotisation tontine" },
  { key: "cotisation_late", icon: AlertTriangle, label: "Cotisations en retard", desc: "Alerte si une cotisation n'a pas été versée à temps" },
  { key: "pot_upcoming", icon: PartyPopper, label: "Réception de pot", desc: "7 jours avant la réception de votre pot tontine" },
  { key: "obligation_reminder", icon: HandCoins, label: "Rappels d'obligations", desc: "3 jours avant l'échéance d'un engagement ou créance" },
  { key: "obligation_late", icon: AlertTriangle, label: "Obligations en retard", desc: "Alerte si une obligation est en retard de paiement" },
];

const NotificationSettings = () => {
  const navigate = useNavigate();
  const { data: prefs, isLoading } = useNotificationPreferences();
  const { mutate: update } = useUpdateNotificationPreference();

  const { data: phone } = useProfilePhone();
  const phoneOk = isValidE164(phone);

  const setOptIn = (checked: boolean) => {
    update(checked
      ? { whatsapp_opt_in: true, whatsapp_opt_in_at: new Date().toISOString() }
      : { whatsapp_opt_in: false, whatsapp_opt_in_at: null, whatsapp_enabled: false });
  };

  const toggle = (key: ToggleKey) => {
    if (!prefs) return;
    update({ [key]: !prefs[key] });
  };

  return (
    <div className="px-4 pt-6 pb-24 space-y-5">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-1.5 rounded-xl hover:bg-muted transition-colors">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold font-display">Notifications</h1>
      </div>

      <div className="rounded-2xl bg-card border border-border overflow-hidden">
        <div className="px-5 py-3 border-b border-border flex items-center gap-2">
          <Bell className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-bold font-display">Types de notifications</h2>
        </div>
        <div className="divide-y divide-border">
          {items.map(({ key, icon: Icon, label, desc }) => (
            <div key={key} className="flex items-center justify-between px-5 py-4 gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <Icon className="h-4.5 w-4.5 text-muted-foreground mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium">{label}</p>
                  <p className="text-[11px] text-muted-foreground leading-snug">{desc}</p>
                </div>
              </div>
              {isLoading ? (
                <Skeleton className="h-6 w-11 rounded-full shrink-0" />
              ) : (
                <Switch
                  checked={prefs?.[key] ?? true}
                  onCheckedChange={() => toggle(key)}
                  className="shrink-0"
                />
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-2xl bg-card border border-border overflow-hidden">
        <div className="px-5 py-3 border-b border-border flex items-center gap-2">
          <MessageCircle className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-bold font-display">WhatsApp</h2>
        </div>
        <div className="px-5 py-4 space-y-4">
          <label className="flex items-start gap-3">
            <Checkbox
              checked={!!prefs?.whatsapp_opt_in}
              disabled={!phoneOk || isLoading}
              onCheckedChange={(v) => setOptIn(v === true)}
              className="mt-0.5"
            />
            <span className="text-sm">J'accepte de recevoir mes rappels {BRAND_NAME} sur WhatsApp</span>
          </label>
          {!phoneOk && (
            <p className="text-[11px] text-muted-foreground">
              <Link to="/settings" className="text-primary underline">Ajoutez un numéro WhatsApp valide dans votre Profil</Link>
            </p>
          )}
          {prefs?.whatsapp_opt_in && (
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm">Envoyer aussi sur WhatsApp les types activés ci-dessus</p>
              <Switch
                checked={prefs.whatsapp_enabled}
                onCheckedChange={(v) => update({ whatsapp_enabled: v })}
                className="shrink-0"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationSettings;
