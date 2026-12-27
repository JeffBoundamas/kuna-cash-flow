
- WhatsApp is send-only to the account owner: `send-whatsapp` accepts only the service-role bearer and re-reads phone/consent from the DB; never send to `tontine_members.phone_number` (no consent).
- Phone normalization/validation lives in `src/lib/phone.ts` (E.164) — reuse it, don't duplicate.
- The brand name and publisher details live only in `src/lib/brand.ts`; UI uses `BRAND_NAME` (`index.html`/manifest are hardcoded and must match it).
- Public pages (/a-propos, /confidentialite, /conditions) sit outside ProtectedRoute/AppLayout and use `PublicLayout`.
- `assistant-whatsapp` : notes, annulations et bilans demandés par l'assistant WhatsApp ; l'utilisateur est reconnu par `profiles.phone` et chaque appel est confirmé auprès de l'assistant (`VERIFICATEURS`, liste fermée). Ne pas retirer ce contrôle.
- Direction artistique « Crème et forêt » : couleurs par rôle dans `src/index.css`. `forest` est réservé au solde et au compte sélectionné, `gold` au seul bouton d'ajout, `sage` aux graphiques ; pas d'autre vert ou or en dur.
- Montants à l'écran : composant `Money` ; lignes d'opération : `TransactionRow` ; icônes et teintes des catégories : `src/lib/category-visuals.ts`.
- Compte d'une opération : `payment_method_id ?? account_id` (`account_id` est l'ancien champ). Dates « AAAA-MM-JJ » : passer par `src/lib/dates.ts`, jamais par `new Date(iso)`.
- Les transferts internes ne comptent ni en dépense ni en revenu (`withoutTransfers`).
