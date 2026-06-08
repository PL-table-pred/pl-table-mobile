# TableLock Mobile (Android)

Expo React Native app for [TableLock](https://pl-table-predict.vercel.app) — Premier League table prediction competition.

## Setup

1. Copy `.env.example` to `.env` and set your Supabase **anon key**.
2. `npm install`
3. `npx expo start` then press `a` for Android emulator/device.

## Features

- Email auth with deep link confirmation (`tablelock://`)
- Predict: drag-to-reorder 20-team table, GD + tiebreaker, guest draft → register → auto-submit
- Global leaderboard, private leagues, account (KYC, bank, referrals, marketing)
- Support chat

No admin UI. No rewarded ads in v1.

## Build (EAS)

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

See [MOBILE_HANDOFF.md](./MOBILE_HANDOFF.md) for full agent brief.

## Supabase dashboard

Add redirect URL: `tablelock://auth/callback`
