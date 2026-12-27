// Porte d'entrée de Kuna pour l'assistant WhatsApp : noter, annuler et consulter des opérations.
// L'utilisateur est reconnu par son numéro (profiles.phone). Chaque appel est confirmé auprès de l'assistant
// qui dit l'avoir envoyé (liste fermée ci-dessous) : aucun secret partagé à saisir.
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";

const VERIFICATEURS: Record<string, string> = {
  jarvis: "https://jeff-jarvis.lovable.app/api/public/kuna/verifier",
};
const NOTE = "Noté par WhatsApp";
const TRANSFERT = "transfert interne";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const refus = (erreur: string, status = 422, plus: Record<string, unknown> = {}) => json({ erreur, ...plus }, status);

const jour = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => {
  const t = new Date(`${d}T00:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d;
});
const base = { source: z.string(), telephone: z.string().regex(/^\d{8,15}$/) };
const Corps = z.discriminatedUnion("action", [
  z.object({ ...base, action: z.literal("contexte") }),
  z.object({
    ...base,
    action: z.literal("noter"),
    reference: z.string().uuid(),
    lot: z.number().int().min(0).max(20).default(0),
    operations: z.array(z.object({
      type: z.enum(["depense", "revenu"]),
      montant: z.number().int().min(1).max(1_000_000_000),
      libelle: z.string().trim().min(1).max(120),
      categorie: z.string().max(80),
      moyen: z.string().max(80).nullable(),
      date: jour.nullable(),
    })).min(1).max(10),
  }),
  z.object({ ...base, action: z.literal("moyen"), ids: z.array(z.string().uuid()).min(1).max(10), moyen: z.string().min(1).max(80) }),
  z.object({ ...base, action: z.literal("annuler"), ids: z.array(z.string().uuid()).min(1).max(10) }),
  z.object({ ...base, action: z.literal("consulter"), debut: jour, fin: jour }),
  z.object({ ...base, action: z.literal("rapport"), debut: jour, fin: jour }),
  z.object({ ...base, action: z.literal("lire"), ids: z.array(z.string().uuid()).max(20) }),
  z.object({
    ...base,
    action: z.literal("modifier"),
    id: z.string().uuid(),
    type: z.enum(["depense", "revenu"]).optional(),
    montant: z.number().int().min(1).max(1_000_000_000).optional(),
    libelle: z.string().trim().min(1).max(120).optional(),
    categorie: z.string().max(80).optional(),
    moyen: z.string().max(80).nullable().optional(),
    date: jour.optional(),
  }),
]);

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha256 = async (s: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/** Même numéro, avec ou sans +241, avec ou sans le 0 : « 24107123456 » = « +241 7123456 » = « 07123456 ». */
function numero(brut: string): string {
  let d = (brut ?? "").replace(/\D/g, "").replace(/^00/, "");
  if (d.length <= 9 && !d.startsWith("241")) d = `241${d}`;
  return d.startsWith("241") ? `241${d.slice(3).replace(/^0/, "")}` : d;
}

/** Identifiant fixe par message et par rang : renvoyer deux fois le même message ne crée pas de doublon. */
async function idOperation(userId: string, reference: string, rang: string): Promise<string> {
  const h = await sha256(`whatsapp:${userId}:${reference}:${rang}`);
  const v = ((parseInt(h[16], 16) & 3) | 8).toString(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-8${h.slice(13, 16)}-${v}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

async function envoiConfirme(source: string, corps: string, preuve: string): Promise<boolean> {
  const url = Object.hasOwn(VERIFICATEURS, source) ? VERIFICATEURS[source] : undefined;
  if (!url || !/^\d{13}\.[0-9a-f]{64}$/.test(preuve)) return false;
  try {
    const res = await fetch(url, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(5000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ empreinte: await sha256(corps), preuve }),
    });
    return res.ok && (await res.json())?.ok === true;
  } catch {
    return false;
  }
}

interface Categorie { id: string; name: string; type: "Income" | "Expense"; color: string | null }
interface Moyen { id: string; name: string; method_type: string; is_active: boolean; initial_balance: number }
interface Ligne { id: string; amount: number; label: string; date: string; category_id: string; payment_method_id: string | null; account_id: string | null }
const COLONNES = "id, amount, label, date, category_id, payment_method_id, account_id";

function trouverMoyen(moyens: Moyen[], demande: string): Moyen | null {
  const parId = moyens.find((m) => m.id === demande);
  if (parId) return parId;
  const d = norm(demande);
  if (!d) return null;
  const exact = moyens.filter((m) => norm(m.name) === d);
  if (exact.length === 1) return exact[0];
  if (/^(cash|liquide|espece|especes|en especes|en liquide)$/.test(d)) {
    const cash = moyens.filter((m) => m.method_type === "cash");
    return cash.length === 1 ? cash[0] : null;
  }
  const proches = d.length >= 3 ? moyens.filter((m) => norm(m.name).includes(d) || d.includes(norm(m.name))) : [];
  return proches.length === 1 ? proches[0] : null;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return refus("Méthode refusée", 405);
  const texte = await req.text();
  if (texte.length > 20_000) return refus("Demande trop longue", 413);
  let brut: unknown;
  try { brut = JSON.parse(texte); } catch { return refus("Demande illisible", 400); }
  const lu = Corps.safeParse(brut);
  if (!lu.success) return refus("Demande incomplète ou invalide", 400);
  const c = lu.data;
  if (!(await envoiConfirme(c.source, texte, req.headers.get("x-kuna-preuve") ?? ""))) return refus("Origine non confirmée", 401);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  try {
    // Un seul compte doit porter ce numéro ; sinon on ne touche à rien.
    const cible = numero(c.telephone);
    const { data: profils, error: eProfil } = await db.from("profiles").select("user_id, phone").not("phone", "is", null).like("phone", `%${cible.slice(-2)}`).limit(1000);
    if (eProfil) throw eProfil;
    const trouves = (profils ?? []).filter((p) => numero(p.phone) === cible);
    if (trouves.length !== 1) return refus(trouves.length ? "Plusieurs comptes Kuna portent ce numéro." : "Aucun compte Kuna ne porte ce numéro.", 404);
    const userId = trouves[0].user_id as string;

    if (c.action === "annuler") {
      const { data, error } = await db.from("transactions").delete().eq("user_id", userId).in("id", c.ids).select("id");
      if (error) throw error;
      return json({ annulees: data?.length ?? 0 });
    }

    const [{ data: cats, error: eCat }, { data: moys, error: eMoy }] = await Promise.all([
      db.from("categories").select("id, name, type, color").eq("user_id", userId).order("name").order("id").limit(500),
      db.from("payment_methods").select("id, name, method_type, is_active, initial_balance").eq("user_id", userId).order("sort_order").limit(100),
    ]);
    if (eCat) throw eCat;
    if (eMoy) throw eMoy;
    const categories = (cats ?? []) as Categorie[];
    const tousMoyens = (moys ?? []) as Moyen[];
    const moyens = tousMoyens.filter((m) => m.is_active);
    const listeMoyens = moyens.map((m) => ({ id: m.id, nom: m.name }));
    const noms = (type: Categorie["type"]) => [...new Set(categories.filter((x) => x.type === type && norm(x.name) !== TRANSFERT).map((x) => x.name))];

    const decrire = (t: Ligne) => {
      const compte = t.payment_method_id ?? t.account_id;
      return {
        id: t.id,
        type: Number(t.amount) < 0 ? "depense" : "revenu",
        montant: Math.abs(Number(t.amount)),
        libelle: t.label,
        categorie: categories.find((x) => x.id === t.category_id)?.name ?? "Sans catégorie",
        moyen: tousMoyens.find((m) => m.id === compte)?.name ?? null,
        date: t.date,
      };
    };
    const estTransfert = (t: Ligne) => norm(categories.find((x) => x.id === t.category_id)?.name ?? "") === TRANSFERT;

    // État réel des opérations suivies par l'assistant, puis les plus récentes saisies dans l'application.
    if (c.action === "lire") {
      const [suivies, recentes] = await Promise.all([
        c.ids.length ? db.from("transactions").select(COLONNES).eq("user_id", userId).in("id", c.ids) : Promise.resolve({ data: [], error: null }),
        db.from("transactions").select(COLONNES).eq("user_id", userId).order("date", { ascending: false }).order("created_at", { ascending: false }).limit(40),
      ]);
      if (suivies.error) throw suivies.error;
      if (recentes.error) throw recentes.error;
      const autres = ((recentes.data ?? []) as Ligne[]).filter((t) => !c.ids.includes(t.id) && !estTransfert(t)).slice(0, 15);
      return json({ suivies: ((suivies.data ?? []) as Ligne[]).map(decrire), autres: autres.map(decrire) });
    }

    // Modification sur place : seuls les champs reçus changent, le reste garde ce qui a été fait dans l'application.
    if (c.action === "modifier") {
      const { data: t, error } = await db.from("transactions").select(COLONNES).eq("user_id", userId).eq("id", c.id).maybeSingle();
      if (error) throw error;
      if (!t) return refus("Cette opération n'existe plus dans Kuna.", 404);
      const ligne = t as Ligne;
      if (estTransfert(ligne)) return refus("Un transfert entre comptes se modifie dans l'application.");
      const avant = decrire(ligne);
      const type = c.type ?? avant.type;
      const typeCat = type === "depense" ? "Expense" : "Income";
      const maj: Record<string, unknown> = {};
      if (c.categorie !== undefined || c.type !== undefined) {
        const nom = norm(c.categorie ?? avant.categorie);
        const cat = categories.find((x) => x.type === typeCat && norm(x.name) === nom && nom !== TRANSFERT);
        if (!cat) return refus("Catégorie à préciser. Rien n'a été modifié.", 422, { categories: noms(typeCat) });
        if (norm(avant.categorie) !== nom || c.type !== undefined) maj.category_id = cat.id;
      }
      if (c.montant !== undefined || c.type !== undefined) maj.amount = (type === "depense" ? -1 : 1) * (c.montant ?? avant.montant);
      if (c.libelle !== undefined) maj.label = c.libelle;
      if (c.date !== undefined) {
        if (c.date > new Date(Date.now() + 3600e3).toISOString().slice(0, 10)) return refus("La date est dans le futur. Rien n'a été modifié.");
        maj.date = c.date;
      }
      if (c.moyen !== undefined) {
        const m = c.moyen === null ? null : trouverMoyen(moyens, c.moyen);
        if (c.moyen !== null && !m) return refus("Moyen de paiement inconnu. Rien n'a été modifié.", 422, { moyens: listeMoyens });
        maj.payment_method_id = m?.id ?? null;
        maj.account_id = null; // ancien champ, comme dans l'application
      }
      if (!Object.keys(maj).length) return refus("Rien à modifier : précise ce qui change.");
      const { data: apres, error: eMaj } = await db.from("transactions").update(maj).eq("user_id", userId).eq("id", c.id).select(COLONNES).maybeSingle();
      if (eMaj) throw eMaj;
      if (!apres) return refus("Cette opération n'existe plus dans Kuna.", 404);
      return json({ avant, apres: decrire(apres as Ligne), moyens: listeMoyens });
    }

    if (c.action === "contexte") return json({ depenses: noms("Expense"), revenus: noms("Income"), moyens: listeMoyens });

    if (c.action === "moyen") {
      const m = trouverMoyen(moyens, c.moyen);
      if (!m) return refus("Moyen de paiement inconnu.", 422, { moyens: listeMoyens });
      const { data, error } = await db.from("transactions").update({ payment_method_id: m.id }).eq("user_id", userId).in("id", c.ids).select("id");
      if (error) throw error;
      return json({ moyen: m.name, modifiees: data?.length ?? 0 });
    }

    if (c.action === "noter") {
      const aujourdhui = new Date(Date.now() + 3600e3).toISOString().slice(0, 10); // Libreville : UTC+1
      const lignes: Record<string, unknown>[] = [];
      const operations: Record<string, unknown>[] = [];
      for (const [rang, o] of c.operations.entries()) {
        const type = o.type === "depense" ? "Expense" : "Income";
        const possibles = categories.filter((x) => x.type === type && norm(x.name) !== TRANSFERT);
        const cat = possibles.find((x) => norm(x.name) === norm(o.categorie)) ?? (type === "Expense" ? possibles.find((x) => norm(x.name) === "divers") : undefined);
        if (!cat) return refus(`Catégorie inconnue pour « ${o.libelle} ». Rien n'a été noté.`, 422, { categories: noms(type) });
        const date = o.date ?? aujourdhui;
        if (date > aujourdhui) return refus(`La date de « ${o.libelle} » est dans le futur. Rien n'a été noté.`);
        const m = o.moyen ? trouverMoyen(moyens, o.moyen) : null;
        const id = await idOperation(userId, c.reference, `${c.lot}.${rang}`);
        lignes.push({
          id, user_id: userId, category_id: cat.id, label: o.libelle, date, sms_reference: NOTE,
          amount: o.type === "depense" ? -o.montant : o.montant, // même convention que l'application
          payment_method_id: m?.id ?? null,
        });
        operations.push({ id, type: o.type, montant: o.montant, libelle: o.libelle, categorie: cat.name, moyen: m?.name ?? null, date });
      }
      const { error } = await db.from("transactions").upsert(lignes, { onConflict: "id", ignoreDuplicates: true });
      if (error) throw error;
      return json({ operations, moyens: listeMoyens });
    }

    if (c.action === "rapport") {
      // Données du rapport PDF, au format « ReportSource » de src/lib/report-pdf.ts ; le document est mis en page par l'assistant.
      if (c.debut > c.fin) return refus("Période invalide.");
      const catsParId = new Map(categories.map((x) => [x.id, x]));
      const moyensParId = new Map(tousMoyens.map((x) => [x.id, x]));
      let balance = moyens.reduce((s, m) => s + Number(m.initial_balance), 0);
      const operations: Record<string, unknown>[] = [];
      const transfers: Record<string, unknown>[] = [];
      for (let debut = 0; ; debut += 1000) {
        const { data, error } = await db.from("transactions").select("amount, label, date, status, category_id, payment_method_id, account_id")
          .eq("user_id", userId).order("date", { ascending: false }).order("created_at", { ascending: false }).order("id").range(debut, debut + 999);
        if (error) throw error;
        for (const t of data ?? []) {
          const compte = moyensParId.get(t.payment_method_id ?? t.account_id);
          const amount = Number(t.amount);
          if (compte?.is_active) balance += amount;
          const cat = catsParId.get(t.category_id);
          if (t.status !== "Realized" || t.date < c.debut || t.date > c.fin) continue;
          if (norm(cat?.name ?? "") === TRANSFERT) {
            // Un transfert a deux lignes ; celle qui sort d'un compte suffit.
            if (amount < 0) transfers.push({ date: t.date, label: t.label, account: compte?.name ?? "Non précisé", amount: -amount });
            continue;
          }
          operations.push({ date: t.date, label: t.label, amount, category: cat?.name ?? "Sans rubrique", color: cat?.color ?? undefined, account: compte?.name ?? "Non précisé" });
        }
        if ((data?.length ?? 0) < 1000) break;
      }
      const [{ data: dettes, error: eDettes }, { data: profil }, { data: compteAuth }] = await Promise.all([
        db.from("obligations").select("type, person_name, description, remaining_amount, due_date").eq("user_id", userId)
          .in("status", ["active", "partially_paid"]).order("due_date", { ascending: true, nullsFirst: false }).limit(200),
        db.from("profiles").select("full_name").eq("user_id", userId).maybeSingle(),
        db.auth.admin.getUserById(userId),
      ]);
      if (eDettes) throw eDettes;
      const liste = (type: string) => (dettes ?? []).filter((d) => d.type === type)
        .map((d) => ({ person: d.person_name, detail: d.description ?? "", amount: Number(d.remaining_amount), due: d.due_date }));
      return json({ theme: compteAuth?.user?.user_metadata?.habillage, owner: profil?.full_name || undefined, balance, operations, transfers, toPay: liste("engagement"), toReceive: liste("creance") });
    }

    // consulter
    if (c.debut > c.fin) return refus("Période invalide.");
    const parCategorie = new Map(categories.map((x) => [x.id, x]));
    const parMoyen = new Map(tousMoyens.map((x) => [x.id, x.name]));
    const totaux = { depenses: 0, revenus: 0, transferts: 0, nombre_depenses: 0, sans_moyen: 0 };
    const cumCat: Record<string, number> = {};
    const cumMoyen: Record<string, number> = {};
    const dernieres: Record<string, unknown>[] = [];
    for (let debut = 0; ; debut += 1000) {
      const { data, error } = await db.from("transactions").select("amount, label, date, category_id, payment_method_id")
        .eq("user_id", userId).eq("status", "Realized").gte("date", c.debut).lte("date", c.fin)
        .order("date", { ascending: false }).order("created_at", { ascending: false }).order("id").range(debut, debut + 999);
      if (error) throw error;
      for (const t of data ?? []) {
        const montant = Number(t.amount);
        const cat = parCategorie.get(t.category_id)?.name ?? "Sans catégorie";
        const moyen = parMoyen.get(t.payment_method_id) ?? "Moyen non précisé";
        if (norm(cat) === TRANSFERT) { if (montant < 0) totaux.transferts += -montant; continue; }
        if (montant < 0) {
          totaux.depenses += -montant;
          totaux.nombre_depenses++;
          if (!t.payment_method_id) totaux.sans_moyen++;
          cumCat[cat] = (cumCat[cat] ?? 0) - montant;
          cumMoyen[moyen] = (cumMoyen[moyen] ?? 0) - montant;
        } else totaux.revenus += montant;
        if (dernieres.length < 20) dernieres.push({ date: t.date, libelle: t.label, montant, categorie: cat, moyen });
      }
      if ((data?.length ?? 0) < 1000) break;
    }
    const tri = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([nom, montant]) => ({ nom, montant }));
    return json({ ...totaux, par_categorie: tri(cumCat), par_moyen: tri(cumMoyen), dernieres });
  } catch (e) {
    console.error("assistant-whatsapp", c.action, (e as Error)?.message ?? String(e));
    return refus("Kuna a rencontré une erreur. Rien n'est confirmé.", 500);
  }
});
