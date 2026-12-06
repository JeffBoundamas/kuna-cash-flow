
- WhatsApp is send-only to the account owner: `send-whatsapp` accepts only the service-role bearer and re-reads phone/consent from the DB; never send to `tontine_members.phone_number` (no consent).
- Phone normalization/validation lives in `src/lib/phone.ts` (E.164) — reuse it, don't duplicate.
- The brand name and publisher details live only in `src/lib/brand.ts`; UI uses `BRAND_NAME` (`index.html`/manifest are hardcoded and must match it).
- Public pages (/a-propos, /confidentialite, /conditions) sit outside ProtectedRoute/AppLayout and use `PublicLayout`.
