# Kuna — Pages publiques, super-admin WhatsApp, saisie vocale

## Incohérences relevées dans le code actuel
1. **Marque** : on trouve « Kuna » dans `index.html` (title, meta, og, twitter), `DesktopSidebar.tsx:23`, `InstallPrompt.tsx:58`, `NotificationSettings.tsx:88` et les `alt` des logos, mais « Kuna Finance » dans `Auth.tsx:75`, `Dashboard.tsx:121`, `SplashScreen.tsx:25`, `OnboardingFlow.tsx:86`, `vite.config.ts:24-25`, `Report.tsx:335`, `ExportPDFSheet.tsx:91` et `DesktopSidebar.tsx:52`. Meta compare le nom d'affichage à la marque visible : il faut choisir un seul nom avant de soumettre (lot 1B).
2. **STOP** : l'app envoie seulement, elle ne reçoit aucun message entrant (projet sur l'ancienne pile, sans webhook). La réponse « STOP » ne peut donc pas être traitée automatiquement par Kuna. Deux options : (a) dans le gestionnaire WhatsApp de Meta, l'utilisateur peut bloquer l'expéditeur, ce qui coupe les messages ; (b) écrire « Pour arrêter, désactivez WhatsApp dans Paramètres de notification ou bloquez le numéro ». Recommandé : ne pas promettre STOP et choisir la formulation (b).
3. **Lecture admin de whatsapp_log** : la seule policy actuelle est la lecture propre. Je recommande une 2ᵉ policy SELECT `has_role(auth.uid(),'admin')` plutôt que de passer par la fonction edge : c'est plus simple, filtrable et paginable côté client, et l'écriture reste réservée au service role.
4. **Mentions vocales dans les pages légales** : si le lot 1A part avant le lot 3, la section « Enregistrement vocal » décrira une fonction qui n'existe pas encore. Il faut l'indiquer « (à venir) » ou attendre le lot 3.
5. **Cas « 1 seule catégorie Income »** : pour un revenu, l'extraction choisira parmi les catégories Income, qui sont peu nombreuses (Salaire, Freelance). Sans correspondance claire, la catégorie reste vide et une question est posée.

---

## Lot 1A — Pages publiques (S, ~3-5 crédits)
**Dépendances** : aucune.
**Fichiers**
- `src/lib/brand.ts` (nouveau) : `BRAND_NAME`, `PUBLISHER` (raison sociale, adresse, téléphone, email, site, capital, RCCM, NIF).
- `src/components/public/PublicLayout.tsx` (nouveau) : en-tête (logo, nom, bouton « Se connecter » → `/auth`), pied de page (liens vers les 3 pages + mentions de l'éditeur).
- `src/pages/public/About.tsx`, `Privacy.tsx`, `Terms.tsx` (nouveaux).
- `src/App.tsx` : routes `/a-propos`, `/confidentialite`, `/conditions` déclarées à côté de `/auth`, avant `ProtectedRoute`, hors `AppLayout`.
- `src/pages/Auth.tsx` : liens discrets vers les 3 pages sous le formulaire.
**Contenu**
- Présentation : la marque, ses fonctions (entrées/sorties, catégories, budgets, objectifs, tontines, obligations/créances, rappels WhatsApp) et l'éditeur.
- Confidentialité : données collectées, finalités, hébergement, durée, droits, contact (jeff@jobs-conseil.com). Section WhatsApp : rappels au seul titulaire, jamais aux membres de tontine ; consentement explicite horodaté ; désinscription (incohérence 2). Section Enregistrement vocal : audio traité en mémoire et jamais conservé ; conservation du texte transcrit et des transactions validées ; journal de dictée supprimé après 90 jours (lot 3).
- Conditions : objet, compte, responsabilités (outil d'aide, pas de conseil financier), WhatsApp, vocal, droit gabonais, contact.
**Critères d'acceptation**
1. Les 3 URL s'ouvrent sans connexion, y compris dans une fenêtre privée, sans redirection vers `/auth`.
2. Aucune barre ou navigation de l'app n'apparaît sur ces pages.
3. Le bouton « Se connecter » mène à `/auth`, et `/auth` affiche les liens vers les 3 pages.
4. Toutes les mentions de JOBS Conseil SARL sont présentes et exactes (adresse, BP, téléphone, email, site, capital, RCCM, NIF).
5. Confidentialité et Conditions contiennent les sections WhatsApp et Enregistrement vocal, sans promesse de « STOP » automatique.
6. Un utilisateur connecté peut aussi ouvrir ces pages.

## Lot 1B (optionnel, à ne lancer qu'après le choix du nom) — Harmonisation de marque (S, ~2-3 crédits)
**Dépendances** : lot 1A (`src/lib/brand.ts`).
Remplacer toutes les occurrences par `BRAND_NAME` :
- `index.html` : lignes 6, 7, 8, 19, 21-24 (en dur, `index.html` ne lit pas le TS) ;
- `vite.config.ts:24-26` : importer `brand.ts` ;
- `Auth.tsx:73,75`, `ResetPassword.tsx:60,72`, `Dashboard.tsx:121`, `Report.tsx:335`, `ExportPDFSheet.tsx:65,91`, `SplashScreen.tsx:14,25`, `DesktopSidebar.tsx:21,23,52` (passer à `© {année} {BRAND_NAME}`), `BottomNav.tsx:19`, `OnboardingFlow.tsx:84,86`, `InstallPrompt.tsx:58`, `NotificationSettings.tsx:88`.
**Critères** : (1) `rg "Kuna"` dans `src` ne trouve plus que `brand.ts` et les noms de modèles `kuna_*` ; (2) `index.html` et le manifeste affichent le même nom ; (3) l'app compile.

---

## Lot 2A — Rôles et réglages plateforme (S, ~3 crédits)
**Dépendances** : aucune.
```sql
CREATE TYPE public.app_role AS ENUM ('admin');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE TABLE public.platform_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  whatsapp_global_enabled boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);
INSERT INTO public.platform_settings (id) VALUES (true);
GRANT SELECT, UPDATE ON public.platform_settings TO authenticated;
GRANT ALL ON public.platform_settings TO service_role;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin read settings" ON public.platform_settings
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admin update settings" ON public.platform_settings
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE POLICY "Admin read all whatsapp log" ON public.whatsapp_log
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
```
**Premier admin**, en SQL manuel documenté dans `AGENTS.md`, exécuté par moi à votre demande :
`INSERT INTO public.user_roles (user_id, role) SELECT id, 'admin' FROM auth.users WHERE email = '<votre email>';`
**Fichiers** : `src/hooks/use-is-admin.ts` (nouveau, appelle la RPC `has_role`), types régénérés.
**Critères**
1. Un utilisateur ne peut ni insérer, ni modifier, ni supprimer de ligne dans `user_roles` depuis le client : l'opération est refusée.
2. Un non-admin obtient 0 ligne en lisant `platform_settings`.
3. L'admin lit tout `whatsapp_log` ; un non-admin ne lit que ses propres lignes.
4. `whatsapp_global_enabled` vaut `false` par défaut.

## Lot 2B — Modèles en base et send-whatsapp branché dessus (M, ~5-7 crédits)
**Dépendances** : lot 2A.
```sql
CREATE TABLE public.whatsapp_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  base_name text NOT NULL,                 -- ex. kuna_cotisation_rappel
  version integer NOT NULL DEFAULT 1,
  meta_name text NOT NULL UNIQUE,          -- base_name ou base_name_v2…
  language text NOT NULL DEFAULT 'fr',
  category text NOT NULL CHECK (category IN ('UTILITY','MARKETING')),
  body_text text NOT NULL,
  variables jsonb NOT NULL DEFAULT '[]',   -- [{"position":1,"source":"montant","example":"15 000 FCFA"}]
  status text NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT','PENDING','APPROVED','REJECTED','PAUSED','DISABLED')),
  meta_template_id text,
  rejection_reason text,
  submitted_at timestamptz,
  status_checked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (base_name, version)
);
CREATE TABLE public.whatsapp_type_mapping (
  notification_type text PRIMARY KEY CHECK (notification_type IN
    ('cotisation_reminder','cotisation_late','pot_upcoming','obligation_reminder','obligation_late')),
  template_id uuid NOT NULL REFERENCES public.whatsapp_templates(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.whatsapp_templates, public.whatsapp_type_mapping TO authenticated;
GRANT ALL ON public.whatsapp_templates, public.whatsapp_type_mapping TO service_role;
ALTER TABLE public.whatsapp_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_type_mapping ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin all templates" ON public.whatsapp_templates FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admin all mapping" ON public.whatsapp_type_mapping FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER update_whatsapp_templates_updated_at BEFORE UPDATE ON public.whatsapp_templates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Règle « un modèle APPROVED n'est jamais modifié » (trigger, pas CHECK)
CREATE OR REPLACE FUNCTION public.protect_approved_template() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.status = 'APPROVED' AND (NEW.body_text, NEW.variables, NEW.meta_name, NEW.language, NEW.category)
     IS DISTINCT FROM (OLD.body_text, OLD.variables, OLD.meta_name, OLD.language, OLD.category) THEN
    RAISE EXCEPTION 'Modèle approuvé non modifiable : créez une nouvelle version';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER protect_approved_template BEFORE UPDATE ON public.whatsapp_templates
  FOR EACH ROW EXECUTE FUNCTION public.protect_approved_template();
```
**Initialisation des 5 modèles** : dans la même migration, insérer 5 lignes avec `status = 'PENDING'` (à resynchroniser depuis Meta au lot 2C) avec ces variables :
- `kuna_cotisation_rappel` : montant, tontine, date ;
- `kuna_cotisation_retard` : tontine ;
- `kuna_pot_a_venir` : montant, tontine ;
- `kuna_obligation_rappel` : montant, personne, date ;
- `kuna_obligation_retard` : montant, personne.

Ajouter aussi les 5 lignes de `whatsapp_type_mapping`. Les corps de texte seront proposés dans le lot ; s'ils existent déjà chez Meta, la synchronisation du lot 2C écrasera le texte local avec celui de Meta.
**send-whatsapp** (le contrat d'appel ne change pas) : supprimer `TEMPLATES` ; garder la validation Zod du type ; lire `platform_settings.whatsapp_global_enabled` (sinon skipped « WhatsApp désactivé globalement »), puis la correspondance et le modèle (sinon skipped « aucun modèle associé »). Un modèle non APPROVED donne skipped « modèle <nom> non approuvé (<statut>) ». Si le nombre de variables ne correspond pas : skipped « variables incohérentes ». Envoyer `meta_name` et `language`.
**Critères**
1. `rg TEMPLATES supabase/functions/send-whatsapp` ne trouve rien.
2. Interrupteur global à `false` : log skipped avec la raison globale, aucun appel à Meta.
3. Modèle PENDING : log skipped avec le nom et le statut.
4. Modifier le texte d'un modèle APPROVED est refusé par la base.
5. Un appel sans bearer service role renvoie toujours 401.
6. Les 5 types ont une correspondance après la migration.

## Lot 2C — Fonction whatsapp-templates-admin (M, ~4-6 crédits)
**Dépendances** : lot 2B, et le secret `WHATSAPP_WABA_ID` (ajouté par vous).
**Fichier** : `supabase/functions/whatsapp-templates-admin/index.ts`.
- Vérifie le JWT avec `getClaims`, puis `has_role(sub,'admin')` via le client service role ; sinon 403.
- Actions validées par Zod :
  - `sync` : `GET graph.facebook.com/v21.0/{WABA_ID}/message_templates?fields=id,name,language,status,category,components,rejected_reason&limit=100`, avec pagination ; met à jour statut, `meta_template_id`, raison et `status_checked_at`.
  - `submit {template_id}` : DRAFT uniquement ; `POST /{WABA_ID}/message_templates` avec `name`, `language`, `category` et le BODY accompagné de `example.body_text` tiré des exemples des variables ; passe à PENDING.
  - `new_version {template_id}` : copie en DRAFT avec `version + 1` et `meta_name = base_name_v{n}`.
  - `set_mapping {notification_type, template_id}` : refusé si le modèle n'est pas APPROVED.
- Secrets absents : réponse 400 claire, aucun appel. Les erreurs Meta sont relayées (statut + corps).
- `config.toml` : `[functions.whatsapp-templates-admin] verify_jwt = false`.
**Critères**
1. Un JWT non admin reçoit 403 ; un appel sans JWT reçoit 401.
2. `sync` met à jour les statuts des 5 modèles depuis Meta.
3. `submit` sur un modèle APPROVED est refusé.
4. `set_mapping` vers un modèle non APPROVED est refusé.
5. Sans `WHATSAPP_WABA_ID`, la fonction renvoie une erreur claire et n'appelle pas Meta.

## Lot 2D — Écran /admin (M, ~5-7 crédits)
**Dépendances** : lots 2A, 2B et 2C.
**Fichiers**
- `src/components/auth/AdminRoute.tsx` (garde : non-admin → page 404).
- `src/pages/admin/Admin.tsx` avec 4 onglets dans l'URL (`?tab=`) : Modèles (liste, statut, raison de rejet, « Synchroniser », « Nouvelle version ») ; Créer (formulaire nom/catégorie/corps/variables avec source et exemple, aperçu rempli avec les exemples, « Soumettre à Meta ») ; Correspondance (5 types → modèle APPROVED) ; Journal (`whatsapp_log` de tous les utilisateurs, filtres statut/type/date, pagination, sans numéro de téléphone).
- Interrupteur global dans l'en-tête.
- `src/App.tsx` : route `/admin` sous `ProtectedRoute` + `AdminRoute`.
- `More.tsx` : entrée « Administration » visible seulement si `useIsAdmin`.
**Critères**
1. Un non-admin qui ouvre `/admin` voit la page 404, et aucune entrée « Administration » n'apparaît.
2. L'admin voit les 5 modèles et leurs statuts.
3. L'aperçu remplace `{{n}}` par les exemples.
4. Le menu de correspondance ne propose que des modèles APPROVED.
5. Le journal liste les envois de plusieurs utilisateurs.
6. L'interrupteur global change `platform_settings`, et l'effet se vérifie dans le lot 2B.

---

## Lot 3 — Saisie vocale

### Comparatif de transcription (dictée de 15 s)
| Option | Avantages | Inconvénients | Coût approx. / dictée |
|---|---|---|---|
| (a) Lovable AI Gateway, modèle Gemini à entrée audio (`google/gemini-2.5-flash`, entrée audio à confirmer au début du lot) | Un seul appel transcrit et extrait ; aucun connecteur ; bonne compréhension du contexte (« 150 mille », « hier ») | Transcription moins littérale qu'un vrai STT ; entrée audio à vérifier via le Gateway | ~0,001-0,003 $ |
| (b) ElevenLabs Scribe (connecteur) + Gateway pour l'extraction | Meilleure transcription littérale en français ; texte brut fiable pour le journal | 2 appels (latence plus longue) ; compte et connecteur ElevenLabs ; coût STT en plus | ~0,002 $ (STT ≈ 0,4 $/h) + ~0,0005 $ |
| (c) Web Speech API + Gateway pour l'extraction | STT gratuit ; résultat instantané ; pas d'audio envoyé au serveur | Mal pris en charge sur iOS/Firefox et dans les PWA installées ; qualité variable sur les accents locaux ; nécessite le réseau (Chrome envoie l'audio à Google) | ~0,0005 $ |

**Recommandation** : (a) pour commencer, avec (c) en option si le navigateur la prend en charge. Pas d'ElevenLabs au départ. Si les tests d'extraction échouent sur la transcription, passer à (b) sans toucher à l'interface (seule la fonction change).

### Confirmation systématique ou enregistrement direct
- **Systématique** : pas d'erreur silencieuse sur un solde, ce qui compte pour la confiance, mais un tap de plus.
- **Direct au-dessus d'un seuil** : plus rapide, mais une erreur de montant passe inaperçue et la confiance d'un LLM est peu fiable.
- **Recommandé** : confirmation systématique ; envisager plus tard un enregistrement direct pour une seule transaction à confiance haute sur tous les champs.

### Lot 3A — Fonction voice-transaction (M, ~5-7 crédits)
**Dépendances** : aucune (lot 1A pour le texte légal seulement).
- `supabase/functions/voice-transaction/index.ts` : vérifie le JWT et prend `user_id = claims.sub`.
- Entrée JSON : `{ audio_base64?, mime, transcript?, context? }`. Audio : 1 Mo et 30 s au plus (refus 413). `transcript` est fourni pour l'option (c) ou une réponse au clavier. `context` = transcription précédente + brouillon + question posée.
- Charge les catégories et les moyens de paiement actifs de l'utilisateur.
- Un appel Gateway (`@lovable.dev/ai-gateway`) avec appel d'outil `record_transactions` dont le schéma est :
  - `transcript` ;
  - `transactions[]` avec `{direction:'in'|'out', amount:int, date:YYYY-MM-DD, category_id|null, payment_method_id|null, label, confidence:{amount,category,payment_method,date: 'high'|'medium'|'low'}}` ;
  - `questions[]` avec `{transaction_index, field, question}`.
- Les identifiants sont limités par une `enum` des catégories du bon type et des moyens de paiement de l'utilisateur. La date du jour (fuseau Africa/Libreville) est passée dans le prompt.
- Validation serveur : un id hors liste devient `null` + question ; montant entier > 0.
- L'audio n'est jamais écrit : il reste en mémoire seulement.
- **Journal** : table `voice_logs` utile pour améliorer le prompt et suivre le coût (`user_id, transcript, tx_count, questions_count, model, latency_ms, created_at`), RLS lecture propre + service role, supprimée au bout de 90 jours. La purge passe par la fonction elle-même (suppression des lignes de plus de 90 jours de l'utilisateur à chaque appel), sans cron.
- Gestion 402/429 du Gateway avec message clair.
**Tests d'extraction (critères)** — date du jour supposée J :
1. « j'ai payé 5000 de taxi » → out, 5 000, Transport, J
2. « reçu 150 mille de salaire » → in, 150 000, Salaire
3. « deux mille cinq cents de pain » → out, 2 500, Alimentation
4. « 1,5 million de loyer » → out, 1 500 000, Logement
5. « hier j'ai mis 3000 de crédit Airtel » → out, 3 000, Mobile Money, J-1
6. « taxi 2000 et resto 7500 » → 2 transactions : Transport 2 000 et Restaurant 7 500
7. « j'ai payé quinze cents ou mille cinq cents je sais plus » → une question sur le montant
8. « payé 10 000 à la pharmacie avec ma carte » (pas de carte enregistrée) → Santé, `payment_method_id = null` + question sur le compte
9. « cotisation tontine 25 000 en espèces » → out, Tontine, Espèces
10. « reçu 40 000 de Paul pour le freelance sur Moov Money » → in, Freelance, moyen de paiement correspondant ou question
11. Un appel sans JWT reçoit 401 ; un audio de 2 Mo reçoit 413.
12. Aucun id renvoyé n'appartient à un autre utilisateur.

### Lot 3B — Interface de dictée (M, ~5-7 crédits)
**Dépendances** : lot 3A.
- `src/components/voice/VoiceCaptureButton.tsx` : enregistrement via `MediaRecorder` (webm/opus, ou mp4 sur iOS), arrêt automatique à 30 s, désactivé hors ligne avec le message « La dictée nécessite une connexion ».
- `src/components/voice/VoiceClarification.tsx` : question courte, réponse au clavier ou au micro, renvoyée avec `context`.
- `src/components/voice/VoiceConfirmSheet.tsx` : une carte modifiable par transaction (sens, montant, date, catégorie, moyen de paiement, libellé, note), champs peu sûrs mis en évidence, « Tout enregistrer » qui appelle `useAddTransaction` pour chaque carte (la file hors ligne est conservée).
- `src/hooks/use-voice-transaction.ts`.
- Bouton micro dans `QuickAddModal.tsx` et `AddTransactionSheet.tsx`.
**Critères**
1. Le bouton micro est visible dans les deux écrans d'ajout.
2. Hors ligne, le bouton est désactivé et le message s'affiche.
3. Une question s'affiche avant la confirmation quand `questions[]` n'est pas vide.
4. Après confirmation, chaque transaction apparaît dans les Mouvements avec les bonnes valeurs.
5. Une coupure réseau pendant l'enregistrement final met les transactions dans la file hors ligne.
6. Aucun enregistrement n'a lieu sans confirmation.

---

## Ordre conseillé
1. Lot 1A
2. Lot 1B, après votre choix du nom
3. Lot 2A
4. Lot 2B
5. Lot 2C
6. Lot 2D
7. Lot 3A
8. Lot 3B

Le lot 3 est indépendant du lot 2 et peut passer avant si le vocal est prioritaire.

**Total estimé** : ~37-52 crédits (1A 3-5, 1B 2-3, 2A 3, 2B 5-7, 2C 4-6, 2D 5-7, 3A 5-7, 3B 5-7, plus les corrections).

## Actions à faire vous-même
1. Choisir le nom de marque unique, identique au nom d'affichage WhatsApp (« Kuna » ou « Kuna Finance »).
2. Ajouter les secrets `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN` et `WHATSAPP_WABA_ID` dans Paramètres du projet → Secrets.
3. Me donner l'email du premier admin (j'exécuterai l'insertion SQL documentée).
4. Publier, puis donner à Meta l'URL publique de `/a-propos` pour la vérification du nom d'affichage.
5. Soumettre les 5 modèles depuis `/admin` (ou vérifier ceux déjà soumis via « Synchroniser ») et attendre l'approbation de Meta (jusqu'à 48 h).
6. Activer l'interrupteur global une fois au moins un modèle approuvé.
