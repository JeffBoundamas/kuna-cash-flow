# Étape 1 — Pages publiques et marque « Kuna Finance » (lots 1A + 1B, un seul Build)

Le mode plan n'accepte que ce fichier. Au Build, une copie sera enregistrée dans `.lovable/plan/etape1-pages-publiques-marque.md`.

## Fichiers créés
- `src/lib/brand.ts` : `BRAND_NAME`, `BRAND_TAGLINE`, `PUBLISHER` (les 8 mentions exactes).
- `src/components/public/PublicLayout.tsx` : en-tête (logo `/logo.png`, BRAND_NAME, bouton « Se connecter » → `/auth`) et pied (liens vers les 3 pages + bloc éditeur issu de PUBLISHER).
- `src/pages/public/About.tsx`, `Privacy.tsx`, `Terms.tsx`.

## Fichiers modifiés
- `src/App.tsx` : `/a-propos`, `/confidentialite` et `/conditions` déclarées à côté de `/auth`, avant la route protégée, sans ProtectedRoute ni AppLayout, et sans redirection si l'utilisateur est connecté.
- `src/pages/Auth.tsx` : liens « À propos · Confidentialité · Conditions » sous le formulaire ; titre et alt via BRAND_NAME.
- Marque via BRAND_NAME :
  - `DesktopSidebar.tsx` : titre, alt, pied `© {année} {BRAND_NAME}`.
  - `InstallPrompt.tsx` : « Installer Kuna Finance ».
  - `NotificationSettings.tsx:88` : « rappels Kuna Finance ».
  - `Dashboard.tsx`.
  - `SplashScreen.tsx` : titre et alt.
  - `OnboardingFlow.tsx` : titre et alt.
  - `Report.tsx` : pied « Généré par… ».
  - `ExportPDFSheet.tsx` : `<title>` « Kuna Finance - Résumé financier » et pied.
  - `BottomNav.tsx`, `ResetPassword.tsx` (×2) : alt des logos.
- `index.html` : title, description, author, og et twitter → « Kuna Finance » en dur ; `twitter:site` retiré.
- `vite.config.ts` : seulement la description du manifeste (« …avec Kuna Finance… »). `name` contient déjà « Kuna Finance » ; `short_name` est inchangé.
- Workbox n'est pas touché. vite-plugin-pwa (generateSW) sert `index.html` pour toute navigation non exclue, et seule `/~oauth` est exclue. Les 3 URL sont donc servies, y compris dans la PWA installée.

## Contenu
- **/a-propos**
  - Le nom et l'accroche exacte.
  - Les fonctions : entrées et sorties (espèces, banque, Mobile Money), catégories, budgets 50/30/20, objectifs, fonds d'urgence, tontines, obligations, rapports et rappels, y compris sur WhatsApp avec l'accord de l'utilisateur.
  - Le bouton « Se connecter » et la mention de l'éditeur.
- **/confidentialite**
  - Données traitées, finalités, hébergement, durée de conservation.
  - Droits d'accès, de rectification et de suppression via jeff@jobs-conseil.com.
  - Section WhatsApp : rappels et rapports ; accord explicite dans l'app ; désinscription dans les réglages. Aucune mention de « STOP ».
  - Section « Saisie vocale (fonction à venir) » : l'audio est transmis à un fournisseur d'IA pour la transcription et n'est pas conservé ensuite.
- **/conditions** : objet, compte, responsabilité (outil d'aide, pas un conseil financier réglementé), WhatsApp, contact, droit gabonais.

## Hors périmètre (confirmé)
- Pas de SQL, de migration ni de changement RLS ; rien dans `supabase/`.
- Pas de connecteur, de secret ni de test dans le navigateur.
- Les noms de modèles `kuna_*` dans les fonctions ne sont pas touchés.

## Critères d'acceptation (confirmés)
1. Les 3 pages s'affichent sans session, sans redirection vers /auth et sans AppLayout, BottomNav ni Sidebar ; elles s'affichent aussi quand on est connecté.
2. Les 8 mentions de l'éditeur figurent dans le pied commun aux 3 pages.
3. /a-propos contient l'accroche exacte, la liste des fonctions et le bouton vers /auth.
4. /confidentialite contient les sections WhatsApp (sans « STOP ») et saisie vocale « à venir », ainsi que l'email pour les droits.
5. /conditions mentionne le droit gabonais.
6. /auth affiche les 3 liens.
7. `rg 'Kuna"|>Kuna<' src` ne renvoie rien hors `brand.ts`, et l'année du pied de la sidebar est dynamique.
8. Aucun fichier modifié dans `supabase/` et aucune migration ; la compilation passe.

## Estimation
Environ 4 à 6 crédits.
