# Orivex Vault

Orivex Vault is a personal password manager built with Next.js and Supabase.
Vault records and attachments are encrypted in the browser before they are
stored remotely.

Live application: https://vault.orivex.my.id/

## Development

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Set these values in `.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` - the public site key from Cloudflare Turnstile.

If CAPTCHA enforcement is enabled, configure the corresponding Turnstile secret
in Supabase Auth settings; never place that secret in this project. Never commit
credentials, vault exports, passwords, or private keys.

Run `npm run lint` and `npm run build` before publishing a change.
