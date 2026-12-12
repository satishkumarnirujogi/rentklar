# RentKlar v1 Launch Checklist

## 1. Environment & Infrastructure
- [ ] Confirm **Vercel** environment variables:
  - `NEXT_PUBLIC_SUPABASE_URL` = `https://glwprxeomzeeefiusrmr.supabase.co` *(no `/rest/v1/`)*
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
  - `OPENROUTER_API_KEY`, `OCR_ENGINE`, `MODEL_STRUCTURE`, `MODEL_CROSSCHECK`, `MODEL_FALLBACK`
  - `APP_SECRET` (same value as `.env.local` and Supabase Edge Function secrets)
  - `APP_BASE_URL` = your final domain, e.g. `https://rentklar.app` (used to build login links in emails)
  - `ADMIN_EMAILS` = `nirujogisatishkumar@gmail.com`
  - `RESEND_API_KEY` *(add once Resend account + sending domain are ready)*
  - `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` *(recommended for serverless rate limiting)*
  - `NEXT_PUBLIC_POSTHOG_KEY`, `SENTRY_DSN` *(optional monitoring)*
- [ ] Add `http://localhost:3000/auth/callback**` and `https://<your-vercel-domain>/auth/callback**` under **Supabase → Authentication → URL Configuration → Redirect URLs** (the `**` lets the `?locale=…&next=…` parameters through). Password-reset links also go through `/auth/callback`.
- [ ] **Supabase → Authentication → Email Templates**: switch every link to the `token_hash` form so links work when opened on a different device or browser than the one that asked for them. Replace `{{ .ConfirmationURL }}` with:
  - Confirm signup: `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=signup`
  - Magic link: `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email`
  - Reset password: `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=recovery`
- [ ] **Supabase → Authentication → Sign In / Providers → Email**: minimum password length **8** (matches the app), and turn on **Secure password change**.
- [ ] Confirm **OpenRouter**: monthly spending cap set to **20 €** and **zero-data-retention** privacy enabled.
- [ ] Verify Resend sending domain (`RESEND_FROM_EMAIL`) and update `APP_BASE_URL` in Supabase Edge Function secrets to your final Vercel/custom domain.

## 2. Legal & Compliance (Germany)
- [ ] Complete **Impressum** (§ 5 DDG) in `messages/en.json` and `messages/de.json` with your full personal name and summonable physical street address in Germany before public launch.
- [ ] Have R1–R8 rule wording and German letter templates reviewed by a local **Mieterverein** or law student volunteer.

## 3. Accuracy & User Testing
- [ ] Collect 10–15 anonymized German utility bills (`<name>.pdf` + `<name>.expected.json`) in `fixtures/bills/` and run:
  `npx tsx scripts/eval-extraction.ts`
  *(Target: ≥ 9/10 key fields accurate, ≥ 85% item shares accurate.)*
- [ ] Run end-to-end usability tests with 5 people outside the project on both phone and laptop.
- [ ] Run **Lighthouse** (Performance & Accessibility ≥ 90) on the live Vercel URL.

## 4. Launch Channels
- [ ] Student groups & international university boards
- [ ] Reddit (`r/germany`, `r/berlin`, `r/AskAGerman`)
- [ ] Expat Facebook / Telegram communities
- [ ] LinkedIn launch post with short screen recording + weekly metrics updates
