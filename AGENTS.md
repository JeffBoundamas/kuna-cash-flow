
- WhatsApp is send-only to the account owner: `send-whatsapp` accepts only the service-role bearer and re-reads phone/consent from the DB; never send to `tontine_members.phone_number` (no consent).
- Phone normalization/validation lives in `src/lib/phone.ts` (E.164) — reuse it, don't duplicate.
