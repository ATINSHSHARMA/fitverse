# FITVERSE 2.0 — Your Body. Your Data. Your Transformation.

FITVERSE 2.0 is a monorepo AI-powered fitness, nutrition, and body transformation ecosystem built for India and global scalability.

## Monorepo Architecture

```text
apps/
  web/                Next.js 16 App Router website, PWA, & server API routes
  mobile/             Expo React Native Android & iOS mobile app
packages/
  core/               Shared TypeScript models, WHO/pediatric BMI, fitness math, Zod schemas, EN/HI i18n
  design-system/      Shared Apple Liquid Glass color & typography tokens
supabase/
  migrations/         PostgreSQL schemas, triggers, RLS policies, private Storage & seed data
```

## 1. Backend & Environment Setup

1. Copy `.env.example` to `.env.local` (or `apps/web/.env.local`) and configure:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only)
   - `OPENAI_API_KEY` (server-only; required for AI Coach, AI Camera Meal Scanner, and Voice Food Parser)
   - `USDA_FDC_API_KEY` (optional; defaults to `DEMO_KEY` on server)
   - `NEXT_PUBLIC_APP_URL`
2. Run SQL migrations in order in Supabase SQL Editor:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_seed_data.sql`
   - `supabase/migrations/0003_fitverse_2_0_upgrades.sql`
3. Copy `apps/mobile/.env.example` to `apps/mobile/.env` and set `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, and `EXPO_PUBLIC_API_BASE_URL`.

## 2. Running Web & Mobile Locally

- **Install monorepo dependencies:** `npm install --legacy-peer-deps`
- **Run Web Dev Server (`http://localhost:3000`):** `npm run dev`
- **Run Mobile Expo Dev Server:** `npm run dev:mobile`
- **Run Tests / Lint / Typecheck / Web Production Build:**
  - `npm test`
  - `npm run lint`
  - `npm run typecheck`
  - `npm run build`

## 3. Building Downloadable Mobile Binaries (Android APK/AAB & iOS IPA)

Mobile builds are configured in `apps/mobile/eas.json` and `apps/mobile/app.json` using **Expo Application Services (EAS)**:

1. Install EAS CLI & sign in to your Expo account:
   ```bash
   npm install -g eas-cli
   eas login
   ```
2. **Android APK (direct testing/sideload):**
   ```bash
   cd apps/mobile
   eas build --platform android --profile preview
   ```
3. **Android AAB (Google Play Store production bundle):**
   ```bash
   cd apps/mobile
   eas build --platform android --profile production
   ```
4. **iOS TestFlight / App Store Build (`.ipa`):**
   ```bash
   cd apps/mobile
   eas build --platform ios --profile production
   eas submit --platform ios
   ```
   **Important iOS Signing Note:** Unlike Android APKs, an iOS `.ipa` cannot be freely installed on arbitrary iPhones. Apple requires an active **Apple Developer Program** account, code-signing certificates, and provisioning profiles—either distributed via **TestFlight** (internal/external testing), the **App Store**, or **Ad-Hoc** (explicitly registered device UDIDs). On iOS Safari, users can also install FITVERSE immediately as a **PWA** via Share → *Add to Home Screen*.

## 4. Website Deployment (Vercel)

1. Import the repository into Vercel and set the Root Directory to `apps/web` (or configure monorepo build command `npm run build`).
2. Add environment variables from `.env.example` in Vercel Project Settings.
3. Add your Vercel URL + `/auth/callback` to Supabase Auth Redirect URLs.
