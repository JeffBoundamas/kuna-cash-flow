# Inscription par code OTP WhatsApp — plan par lots

Constaté dans le code : `input-otp` est déjà installé (`src/components/ui/input-otp.tsx`), aucun paquet n'est donc à ajouter. Fonctions existantes : generate-obligations, seed-demo-data, send-whatsapp, sms-import, tontine-notifications.

## Incohérences à trancher
1. **AGENTS.md, règle « WhatsApp send-only to the account owner »** : pendant l'inscription, le destinataire n'a pas encore de compte, et le consentement n'est pas en base. Il faut une exception bornée : seul le modèle AUTHENTICATION part vers le numéro saisi, à sa propre demande, sans aucune autre donnée. Ligne proposée :
   `- OTP exception: otp-request may send only the AUTHENTICATION template to the number the requester typed (rate-limited, code only); all other WhatsApp sends stay owner-only via send-whatsapp.`
2. **send-whatsapp n'est pas réutilisée** : elle n'accepte que le service role et relit le consentement. L'OTP partage seulement l'interface fournisseur, déplacée dans `supabase/functions/_shared/whatsapp-provider.ts`. Cela touche send-whatsapp, mais uniquement par un import.
3. **Google géré + liaison par e-mail** : Lovable Cloud lie automatiquement une identité Google à un compte existant quand l'e-mail du compte est **vérifié** et identique. Ce n'est pas le cas tant que l'e-mail technique est en place. Je propose une liaison explicite et sûre : l'utilisateur, déjà connecté, appelle `linkIdentity` (liaison manuelle d'identité). Cette option doit être activée, et je la vérifierai au lot 4. Sinon, on repasse par la liaison automatique après vérification de l'e-mail réel. Je ne peux pas confirmer d'ici que `linkIdentity` est compatible avec le bouton Google géré, d'où le test bloquant au début du lot 4.
4. **« Secure email change »** : quand ce réglage est actif, la confirmation est envoyée à l'ancienne ET à la nouvelle adresse, et l'ancienne adresse technique ne recevra jamais rien. Méthode retenue : la fonction serveur `email-attach` envoie elle-même un lien de vérification à la nouvelle adresse (jeton HMAC, 24 h). Au clic, elle fait `admin.updateUserById({ email, email_confirm: true })` et retire `placeholder_email`. Le réglage global reste intact pour les comptes classiques.
5. **Connexion par identifiant** : un identifiant n'est pas une donnée d'authentification. On garde un mot de passe Cloud sur l'e-mail (réel ou technique). La fonction `username-login` retrouve l'e-mail côté serveur, appelle `signInWithPassword`, puis renvoie la session, sans jamais exposer l'e-mail.
6. **E-mail technique** : le domaine `phone.kuna-finance.com` doit être non routable. Un e-mail envoyé vers une adresse technique est bloqué côté serveur.

## Lot A — Backend OTP (M, ~6-8 crédits)
Fichiers : `_shared/whatsapp-provider.ts`, `_shared/sms-provider.ts` (Twilio direct), `_shared/otp.ts` (HMAC, comparaison en temps constant), `otp-request/index.ts`, `otp-verify/index.ts`, `config.toml` (2 entrées verify_jwt=false), import modifié dans send-whatsapp.
SQL :
```sql
CREATE TABLE public.otp_challenges(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), phone text NOT NULL,
 code_hash text NOT NULL, channel text NOT NULL CHECK (channel IN ('whatsapp','sms')),
 purpose text NOT NULL CHECK (purpose IN ('signup','login','phone_change')),
 user_id uuid, attempts int NOT NULL DEFAULT 0, expires_at timestamptz NOT NULL,
 consumed_at timestamptz, ip text, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX ON public.otp_challenges(phone, created_at);
CREATE INDEX ON public.otp_challenges(ip, created_at);
CREATE TABLE public.auth_security(
 user_id uuid PRIMARY KEY, last_login_at timestamptz,
 login_methods text[] NOT NULL DEFAULT '{}', whatsapp_login_consent_at timestamptz,
 phone_verified_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.otp_challenges, public.auth_security TO service_role;
ALTER TABLE public.otp_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_security ENABLE ROW LEVEL SECURITY;
-- aucune policy : accès service role uniquement
ALTER TABLE public.profiles ADD COLUMN plan text NOT NULL DEFAULT 'gratuit'
 CHECK (plan IN ('gratuit','kuna_plus','kuna_famille'));
```
Critères d'acceptation :
1. Un numéro invalide renvoie 400 et aucune ligne n'est créée.
2. Une 4ᵉ demande dans l'heure pour le même numéro, une 11ᵉ pour la même IP, ou une 2ᵉ en moins de 60 s renvoie 429.
3. La base ne contient jamais le code en clair, seulement son HMAC.
4. Si les secrets sont absents, la fonction renvoie 503 « service indisponible » sans aucun appel réseau.
5. Quand Meta répond que le numéro n'est pas sur WhatsApp (code 131026), ou si l'utilisateur choisit « Je n'ai pas WhatsApp », le code part par SMS.
6. Un code expiré, consommé ou à 3 essais est refusé, puis invalidé.
7. Un nouveau numéro crée un compte : e-mail technique, `phone_confirm` vrai, `profiles.phone` rempli, `phone_verified_at` renseigné.
8. La réponse ne contient que `hashed_token`, et `verifyOtp` ouvre la session.
9. Un profil `plan` est créé à 'gratuit' par défaut.

## Lot B — Écrans numéro + code (S, ~3-4 crédits)
Fichiers : `src/pages/PhoneAuth.tsx` (route publique `/inscription`), `src/components/auth/OtpCodeInput.tsx` (basé sur input-otp), `App.tsx` (route), `Auth.tsx` (lien « S'inscrire avec mon numéro »). Pas de SQL.
Critères d'acceptation :
1. « +241 » est pré-rempli et la validation passe par `phone.ts`.
2. Une case « Je n'ai pas WhatsApp » est proposée.
3. Le bouton « Renvoyer » reste grisé pendant 60 s.
4. La saisie des 6 chiffres déclenche la vérification automatiquement.
5. Les messages d'erreur sont en français : code faux (essais restants), expiré, trop de demandes.
6. En cas de succès, l'utilisateur arrive sur `/` connecté.
7. L'écran e-mail/Google existant est inchangé.

## Lot C — Onboarding progressif (M, ~5-6 crédits)
SQL :
```sql
ALTER TABLE public.profiles
 ADD COLUMN first_name text, ADD COLUMN last_name text, ADD COLUMN city text,
 ADD COLUMN accounts_count_range text, ADD COLUMN monthly_income_range text,
 ADD COLUMN profile_completed_at timestamptz;
```
Attention : ces colonnes ne figurent pas dans ta liste. Elles sont nécessaires pour stocker le profil demandé. Tu peux les valider, ou demander à réutiliser `full_name` pour le prénom et le nom.
Fichiers : `src/components/onboarding/CompleteProfileBanner.tsx`, `CompleteProfileSheet.tsx`, `src/lib/profile-gate.ts` (règle : bloquant si l'e-mail est technique ET (compte de 7 jours ou plus OU souscription demandée)), `AppLayout.tsx` (bandeau + écran bloquant), test `profile-gate.test.ts`.
Critères d'acceptation :
1. Le bandeau est visible tant que `profile_completed_at` est vide.
2. À J+7, un écran bloquant s'affiche et ne se ferme pas.
3. L'écran est aussi bloquant avant une offre payante.
4. Les tranches proposées sont des listes fermées.
5. Les tests de la règle des 7 jours passent : à J6 rien n'est bloqué, à J7 l'écran est bloquant.

## Lot D — Connexion durable (L, ~8-10 crédits)
SQL :
```sql
CREATE TABLE public.usernames(user_id uuid PRIMARY KEY, username text NOT NULL UNIQUE
 CHECK (username = lower(username) AND username ~ '^[a-z0-9_.]{3,30}$'),
 created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.usernames TO service_role;
ALTER TABLE public.usernames ENABLE ROW LEVEL SECURITY;
```
Fonctions : `email-attach` (envoi et confirmation du lien), `username-set` (JWT + mot de passe via admin), `username-login` (publique, limitée à 10 essais / IP / heure). Écran : étape « Connexion durable » dans CompleteProfileSheet, champ identifiant sur `Auth.tsx`.
Critères d'acceptation :
1. Après le clic sur le lien, l'e-mail réel remplace l'e-mail technique et apparaît comme vérifié. L'adresse technique ne reçoit rien.
2. Google mène au même compte (même identifiant utilisateur), vérifié avant tout le reste du lot.
3. Un identifiant en majuscules est enregistré en minuscules, et un doublon est refusé.
4. La connexion par identifiant + mot de passe ouvre une session ; une erreur affiche un message générique.
5. `login_methods` est mis à jour.

## Lot E — Sécurité (M, ~6-7 crédits)
Fichiers : règles ajoutées dans `otp-verify`, fonction `phone-change` (lien e-mail + code sur le nouveau numéro), `src/lib/otp-policy.ts` + test, écran « Changer de numéro » dans Settings, page de récupération.
Règles de `otp-verify` pour un compte existant, dans l'ordre :
- profil incomplet et compte de moins de 7 jours → accepté ;
- `last_login_at` de plus de 90 jours → refusé (« utilisez votre méthode durable ou le lien e-mail ») ;
- sinon, accepté seulement avec `whatsapp_login_consent_at` renseigné ET un plan différent de 'gratuit'.
Critères d'acceptation :
1. Les tests passent pour les 4 cas : J3 incomplet, 91 jours, gratuit, kuna_plus avec accord.
2. Le changement de numéro exige le lien e-mail puis le code sur le nouveau numéro, et remet `whatsapp_opt_in` et `whatsapp_enabled` à false.
3. Sans e-mail réel, la récupération affiche « contactez le support ».
4. La case d'accord pour la connexion par WhatsApp enregistre sa date.

## Ordre et total
A → B → C → D (le test Google en premier) → E. Total estimé : **28 à 35 crédits**.

## À faire par toi
1. Chez Meta, créer le modèle `kuna_code_connexion` (catégorie AUTHENTICATION, fr, bouton « copier le code ») et attendre son approbation.
2. Ajouter les secrets `OTP_PEPPER`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` et `TWILIO_FROM` dans Paramètres → Secrets.
3. Chez Twilio, activer SMS Pumping Protection et limiter les pays autorisés au Gabon et aux pays voisins.
4. Valider les colonnes de profil du lot C et le choix du domaine de l'e-mail technique.
5. Pour Google : rien à faire avec l'option gérée, sauf si le test du lot D impose tes propres identifiants Google.
