# Snedkertilbud

Tilbudsgivning for møbelsnedkere: kunde → udvikling (diktering) → prisliste → tilbud/faktura → skæreliste → skuffebestilling.
React (Vite) + Supabase (Postgres, Auth, Realtime, Edge Function).

## Kom i gang

1. Opret et Supabase-projekt på supabase.com.
2. Kør databaseskemaet: åbn **SQL Editor** og kør `supabase/migrations/20261202000000_init.sql`
   (eller `supabase db push` med Supabase CLI).
3. Kopiér `.env.example` til `.env.local` og indsæt projektets URL og *anon public* nøgle
   (Project Settings → API).
4. Start appen:

   ```
   npm install
   npm run dev
   ```

5. Opret en konto i appen. Hvert login får sit eget værksted med standardprisliste.

## Mails direkte ind i "Henvendelse"

1. Deploy funktionen: `supabase functions deploy inbound-email --no-verify-jwt`
2. I appen under **01 Kunde → Indbakke** kopieres webhook-adressen.
3. Opsæt en indgående-mail-tjeneste (Postmark Inbound, Mailgun Routes, CloudMailin …) til at sende mails som JSON til webhook-adressen,
   og videresend værkstedets mailadresse dertil.

Hver mail gemmes i indbakken og bliver (hvis slået til) automatisk til et nyt projekt med status *Henvendelse*.

## Struktur

- `src/lib/calc.js` – priser, lågemål (skab − fuge på hver kant), skæreliste/pladeoptimering, skuffer
- `src/lib/dictation.js` – fortolkning af dikteret tekst
- `src/lib/useStore.js` – indlæsning og automatisk gem til Supabase
- `src/tabs/*` – de seks faner
- `supabase/migrations` – tabeller og Row Level Security (hver bruger ser kun sine egne data)
- `supabase/functions/inbound-email` – webhook til indgående mails

Diktering bruger browserens talegenkendelse (Chrome/Edge, dansk).
