# TableLock Mobile Agent Handoff

Android-first Expo app for TableLock user features. Web reference: `E:/PL table` (read-only).

## Environment

Copy `.env.example` → `.env`:

```
EXPO_PUBLIC_SUPABASE_URL=https://mzjeodhsflhqtrhoeoxs.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<from Supabase dashboard>
EXPO_PUBLIC_API_BASE_URL=https://pl-table-predict.vercel.app
```

**Never** put `SUPABASE_SERVICE_ROLE_KEY` in the app.

## API contract

All authenticated calls:

```
Authorization: Bearer <supabase_access_token>
```

Base URL: `EXPO_PUBLIC_API_BASE_URL`

After every login/register with active session:

```
POST /api/profile/ensure
POST /api/profile/sync
POST /api/auth/log-session
```

## Deep links

Scheme: `tablelock://`

Add to Supabase Auth → URL configuration:

- `tablelock://auth/callback`
- Expo dev: `exp://127.0.0.1:8081/--/auth/callback` (adjust for your LAN IP)

## Web files to port (logic only, not components)

| Mobile file | Web reference |
|-------------|---------------|
| `lib/pending-prediction.ts` | `E:/PL table/lib/pending-prediction.ts` |
| `lib/predict-entries.ts` | `E:/PL table/lib/predict-entries.ts` |
| `lib/types.ts` | `E:/PL table/lib/types.ts` (subset) |
| `app/(tabs)/predict.tsx` | `E:/PL table/components/predict/PredictWorkspace.tsx` |
| `app/(auth)/register.tsx` | `E:/PL table/app/auth/register/page.tsx` |
| `app/(auth)/login.tsx` | `E:/PL table/app/auth/login/page.tsx` |
| `app/(tabs)/leaderboard.tsx` | `E:/PL table/app/leaderboard/page.tsx` |
| `app/(tabs)/leagues.tsx` | `E:/PL table/app/leagues/page.tsx` |
| `app/(tabs)/account.tsx` | `E:/PL table/app/account/page.tsx` |
| `app/support.tsx` | `E:/PL table/app/api/support/chat/route.ts` + web widget |

## v1 scope

**Included:** Register, Login, Forgot/Reset password, Predict (slot 1, drag reorder), Leaderboard (table), Leagues, Account (KYC upload, bank, referrals, marketing), Support chat.

**Excluded:** Admin panel, rewarded ads, Stripe checkout (phase 2), login popups, side-market pickers (can add when `side_markets_enabled` goes live).

## EAS Build

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build -p android --profile preview
```

Package: `uk.com.tablelock.app`

## Prerequisite

Web API routes must accept Bearer tokens (`lib/get-session-user.ts`). Deploy web changes before testing submit on device.
