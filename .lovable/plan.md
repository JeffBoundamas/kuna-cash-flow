# WhatsApp via le connecteur Lovable : envoi et réception

Ce plan remplace la partie WhatsApp du plan précédent (anciens lots 2A à 2D). Les lots 1A, 1B et 3 restent en attente, sans changement.

## Constats dans le code (à prendre en compte)
- 183 fichiers dans `src` ; 5 fonctions edge (`generate-obligations`, `seed-demo-data`, `send-whatsapp`, `sms-import`, `tontine-notifications`) ; une PWA vite-plugin-pwa (signal « a », sans source de service worker personnalisée).
- Accès à `window`/`localStorage`/`navigator` trouvés dans : InstallPrompt, PushNotificationBanner, QuickAddModal, use-app-bootstrap, use-offline-queue, use-transactions, use-mobile, ScrollToTop, Auth, ResetPassword, Settings, Report, ExportPDFSheet, SmsSettingsSection, `ui/sidebar`. `previewAuthStorage.ts` est généré par la plateforme.
- **Incohérence avec votre critère « aucune fonction edge modifiée »** : par défaut, l'outil de mise à niveau convertit en fonctions serveur les fonctions edge appelées seulement par l'app (probablement `seed-demo-data`), et garde sur Lovable Cloud celles qui ont une URL externe ou un cron. Au lot A, il faudra imposer « toutes les fonctions edge restent sur Lovable Cloud ». C'est un choix que l'outil permet.
- **Cron** : aucune trace de `cron.schedule` dans les migrations du dépôt. Le planning qui appelle `tontine-notifications` existe peut-être seulement en base ; à vérifier par une lecture au début du lot A. Si la fonction reste sur Lovable Cloud, son URL et ses appels ne changent pas.
- **sms-import** est appelé de l'extérieur (votre téléphone, avec une clé API). Il doit rester sur Lovable Cloud, URL inchangée.

---

## LOT A — Mise à niveau vers TanStack Start
**Estimation** : L, environ 15 à 30 crédits (183 fichiers, 20 routes, PWA, garde d'auth), plus 3 à 8 crédits de corrections après les tests.
**Dépendances** : aucune. Prérequis : la compilation actuelle doit être propre, sinon l'outil refuse de démarrer.

**Ce que fait l'outil automatiquement**
1. Vérifie que le projet est éligible et que la compilation passe.
2. Analyse le projet et vous en montre un résumé.
3. Remplace la configuration Vite, `main.tsx` et `App.tsx` par la structure TanStack.
4. Convertit les 20 routes en fichiers de routes et garde `useSearchParams` via une couche de compatibilité.
5. Conserve la garde d'auth (ProtectedRoute + AuthContext) et la vérifie.
6. Pour la PWA : retire vite-plugin-pwa, réémet le manifeste et les balises d'installation, et installe un service worker « coupe-circuit » qui désinscrit l'ancien et purge les caches Workbox des PWA déjà installées.
7. Classe les fonctions edge et produit un plan de bascule.
8. Bascule le mode de publication.

**Ce qui est manuel ou à décider**
- Imposer de garder les 5 fonctions edge intactes.
- Le **hors ligne** : le coupe-circuit retire le cache de l'app. Rendre l'ouverture en mode avion possible demande de réinstaller un service worker compatible TanStack, en suivant le chemin hors ligne du guide PWA. C'est un travail en plus, inclus dans l'estimation.
- Vérifier l'existence du cron (lecture seule).

**Risques, un par un**
| Risque | Présent ? | Traitement |
|---|---|---|
| window/localStorage/navigator lu pendant le rendu serveur | Oui (InstallPrompt, PushNotificationBanner, QuickAddModal, use-app-bootstrap, use-offline-queue, use-mobile, sidebar) | Déplacer ces accès dans `useEffect` ou derrière `typeof window` ; rendre côté client seulement les composants PWA |
| previewAuthStorage / session sous rendu serveur | Oui (stockage navigateur) | La session est lue côté client uniquement ; la garde affiche un écran de chargement tant que la session n'est pas lue, donc ni redirection parasite ni flash de `/auth` |
| Lien de réinitialisation du mot de passe | Oui (`/reset-password` lit le jeton dans l'URL côté client) | Garder la lecture côté client et vérifier l'URL de redirection des emails |
| vite-plugin-pwa / service worker | Oui | Coupe-circuit automatique, puis nouveau service worker pour le hors ligne et l'installabilité |
| Variables VITE_* | Oui (configuration Cloud) | Conservées ; à vérifier dans le code client seulement |
| Fonctions edge | 5 | Toutes laissées sur Lovable Cloud, URL inchangées |
| Cron → tontine-notifications | À confirmer | Rien ne change si la fonction reste sur Lovable Cloud |
| Graphiques recharts, export PDF (window.print / html) | Oui | Rendu côté client seulement |

**Écrans à vérifier un par un**
- Routes : `/auth`, `/reset-password`, `/`, `/transactions`, `/accounts`, `/budget`, `/report`, `/goals`, `/tontines`, `/tontines/:id`, `/portfolio`, `/more`, `/payment-methods`, `/settings`, `/categories`, `/notifications`, `/notification-settings`, `/sms-import`, `/fixed-charges`, page 404.
- Composants : SplashScreen, OnboardingFlow, QuickAddModal, InstallPrompt, PushNotificationBanner, export PDF, graphiques recharts.

**Critères d'acceptation**
1. Chacune des 20 routes s'ouvre, connecté ou non selon le cas, sans erreur dans la console. La page 404 s'affiche pour une URL inconnue.
2. Ouvrir une page protégée sans être connecté redirige vers `/auth`, sans afficher la page protégée même brièvement. Connecté, aucun passage par `/auth`.
3. Connexion, déconnexion, connexion Google et réinitialisation du mot de passe (email puis nouveau mot de passe) fonctionnent.
4. SplashScreen, OnboardingFlow, QuickAddModal, InstallPrompt, PushNotificationBanner, l'export PDF et les graphiques se comportent comme avant.
5. La PWA reste installable : manifeste servi, icônes, invite d'installation.
6. Dans la PWA installée en mode avion, l'app s'ouvre ; une transaction ajoutée hors ligne est synchronisée au retour du réseau.
7. Une PWA déjà installée avant la mise à niveau récupère la nouvelle version et ne reste pas bloquée sur l'ancienne.
8. `git diff` ne montre aucun changement dans `supabase/functions/` ; aucune migration SQL n'est ajoutée.
9. L'import SMS par la clé API et `tontine-notifications` répondent toujours à leur URL actuelle.

**Retour arrière** : annuler le message de mise à niveau dans l'historique du chat, ce qui restaure le code et le mode de publication. **Ce qui n'est pas annulé** :
- les navigateurs qui ont déjà reçu le coupe-circuit ou le nouveau service worker (leurs caches ont été purgés ; ils retéléchargeront l'app) ;
- une version publiée entre-temps, tant que vous ne republiez pas ;
- les données saisies entre-temps (la base est commune, ce qui est voulu) ;
- les liens WhatsApp ou réglages du connecteur faits ensuite.

---

## LOT B — send-whatsapp via le connecteur Lovable
**Estimation** : S, environ 3 à 5 crédits.
**Dépendances** : aucune. **Faisable avant le lot A**, sur la pile actuelle.

**Mécanisme** : une fois le connecteur WhatsApp Business lié au projet, la plateforme injecte le secret `WHATSAPP_API_KEY` dans les fonctions edge (`LOVABLE_API_KEY` existe déjà). L'envoi est un `POST https://connector-gateway.lovable.dev/whatsapp/messages` avec deux en-têtes : `Authorization: Bearer LOVABLE_API_KEY` et `X-Connection-Api-Key: WHATSAPP_API_KEY`. La passerelle ajoute elle-même l'identifiant du numéro : aucun identifiant de numéro dans le code. Le code tourne dans la fonction edge `send-whatsapp`, qui reste une fonction edge même après le lot A. La gestion des modèles passe aussi par la passerelle (`GET`/`POST /message_templates`) : l'ancien secret `WHATSAPP_WABA_ID` devient inutile.

**Fichiers** : seulement `supabase/functions/send-whatsapp/index.ts`.
- Ajouter le fournisseur `lovable-connector`, utilisé par défaut si `LOVABLE_API_KEY` et `WHATSAPP_API_KEY` sont présents. Le corps du modèle reste le même et `to` est sans `+`.
- Garder `meta-cloud` en secours quand ses 2 secrets existent et que le connecteur n'est pas lié.
- L'id du message est lu dans `messages[0].id`.
- Inchangés : le contrat d'appel, le bearer service role, tous les contrôles et `whatsapp_log`.

**Manuel** : vous connectez le compte WhatsApp Business. J'associe ensuite la connexion au projet au moment du lot.

**Critères d'acceptation**
1. Un appel sans bearer service role renvoie 401.
2. Sans accord WhatsApp : log `skipped`, aucun appel à la passerelle.
3. Envoi réussi d'un modèle approuvé : log `sent`, `provider = lovable-connector`, `provider_message_id` renseigné.
4. Erreur de la passerelle ou de Meta : log `failed` avec le statut et le message.
5. Sans connecteur ni secrets Meta : log `skipped` « secrets manquants ».
6. La réponse de `tontine-notifications` compte toujours `whatsapp_called`, sans autre changement.

---

## LOT C — Réception des messages entrants
**Estimation** : M, environ 6 à 9 crédits.
**Dépendances** : lot A, ou la voie relais (voir la comparaison) ; lot B pour la connexion liée.

**Mécanisme** : la connexion transmet les événements de Meta à un seul projet. Le récepteur est une route serveur TanStack `POST /api/public/whatsapp/webhook`. La passerelle ajoute un identifiant de livraison (`X-Lovable-Delivery`) et réessaie si le récepteur ne répond pas en 5 s (3 tentatives au plus). L'authenticité se vérifie par la signature de livraison fournie par Lovable ; la méthode exacte (en-têtes et secret) sera lue dans le guide du connecteur au début du lot. Tout événement non signé est refusé (401). Le récepteur répond vite (200) et traite ensuite.

**Traitement**
- Statuts de livraison : mise à jour de `whatsapp_log` (colonnes ajoutées `delivery_status` et `delivery_updated_at`) par `provider_message_id`.
- Message entrant : normaliser l'expéditeur avec `src/lib/phone.ts` (ajouter `+`), puis chercher dans `profiles.phone`. Si l'expéditeur est inconnu ou sans `whatsapp_opt_in` : ignoré, seulement un compteur technique sans contenu. Aucune réponse automatique.
- Notes vocales : enregistrer le type `audio`, l'id du média, et `processing_status = 'a_traiter'`. Le téléchargement passe en principe par la passerelle, qui transmet l'API Graph (`GET /{media_id}` donne une URL temporaire, puis téléchargement avec les mêmes en-têtes) ; à confirmer par un essai au lot C. **Point d'accroche** : la future tâche de transcription lira les lignes `a_traiter`. Ni transcription ni extraction ne sont construites ici.

**SQL proposé**
```sql
CREATE TABLE public.whatsapp_inbound (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  meta_message_id text NOT NULL UNIQUE,
  message_type text NOT NULL,          -- text, audio, image, …
  body_text text,
  media_id text,
  media_mime text,
  processing_status text NOT NULL DEFAULT 'recu'
    CHECK (processing_status IN ('recu','a_traiter','traite','erreur')),
  received_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX whatsapp_inbound_user_idx ON public.whatsapp_inbound(user_id);
GRANT SELECT ON public.whatsapp_inbound TO authenticated;
GRANT ALL ON public.whatsapp_inbound TO service_role;
ALTER TABLE public.whatsapp_inbound ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own inbound" ON public.whatsapp_inbound
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.whatsapp_inbound_stats (
  day date PRIMARY KEY,
  ignored_count integer NOT NULL DEFAULT 0
);
GRANT ALL ON public.whatsapp_inbound_stats TO service_role;
ALTER TABLE public.whatsapp_inbound_stats ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.whatsapp_log
  ADD COLUMN delivery_status text,
  ADD COLUMN delivery_updated_at timestamptz;
```
L'idempotence repose sur `meta_message_id UNIQUE` (insertion qui ignore les doublons).

**Fichiers** : la route serveur du récepteur (lot A) ou la fonction edge `whatsapp-inbound` (voie relais), plus `src/lib/phone.ts` réutilisé tel quel.

**Critères d'acceptation**
1. Un message d'un numéro avec accord WhatsApp crée une seule ligne.
2. Le même message livré deux fois crée une seule ligne.
3. Un numéro inconnu, ou sans accord, ne crée aucune ligne ; seul le compteur augmente.
4. Une note vocale crée une ligne `audio` avec `media_id` et le statut `a_traiter`.
5. Un statut « delivered » ou « read » met à jour la ligne `whatsapp_log` correspondante.
6. Un événement sans signature valide est refusé (401).
7. Aucun message n'est envoyé en réponse.

---

## Comparaison : mise à niveau de Kuna ou projet relais
| | Lot A puis C dans Kuna | Relais TanStack séparé |
|---|---|---|
| Crédits | ~25-45 (A) + 6-9 (C) | ~4-6 (relais) + 5-7 (fonction edge `whatsapp-inbound` dans Kuna) |
| Risques | Mise à niveau lourde : PWA, hors ligne, rendu serveur, 20 écrans à vérifier | Un second projet à publier ; un saut réseau de plus (latence, 2 points de panne) ; secret partagé à garder synchronisé ; le relais doit répondre en moins de 5 s |
| Maintenance | Un seul projet ; l'app moderne reçoit les futures évolutions | Deux projets ; le relais est minuscule et ne change presque jamais |
| Réversibilité | Retour arrière possible, mais les PWA déjà mises à jour gardent l'effet | Désactivable à tout moment, Kuna est intact |

**Avis** : à court terme, la voie **relais**. Elle coûte bien moins cher, ne met en jeu ni la PWA ni le hors ligne, et le lot C se fait dans une fonction edge de Kuna. Le relais vérifie la signature Lovable, puis transmet le corps brut à `whatsapp-inbound` avec l'en-tête `X-Relay-Secret` (comparaison en temps constant, 401 sinon). La mise à niveau (lot A) se fera plus tard pour d'autres raisons, et le récepteur passera alors dans Kuna.

## Ordre conseillé
1. Lot B, dès que la connexion WhatsApp existe.
2. Relais + lot C.
3. Lot A, plus tard et facultatif.

Si vous préférez la mise à niveau : B, puis A, puis C.

## À faire vous-même
1. Connecter le compte WhatsApp Business dans Connecteurs → WhatsApp : vérification par Meta, email et téléphone, nom d'affichage identique à la marque visible.
2. Choisir le projet qui reçoit les messages (Kuna après le lot A, ou le relais), dans le réglage « Incoming messages » de la connexion.
3. Créer et faire approuver par Meta les 5 modèles (jusqu'à 48 h).
4. Pour le relais : créer le projet relais, puis saisir le même secret partagé dans les deux projets.
5. Publier Kuna, et le relais le cas échéant, avant d'envoyer des messages de test.
6. Dire si les secrets Meta existants (`WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`) doivent rester en secours ou être supprimés.
