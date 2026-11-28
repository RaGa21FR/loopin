# Loopin

Loopin is an Expo React Native app for finding friends, joining communities, planning online hangouts, and chatting.

## Tech stack

- Expo / React Native / TypeScript
- Supabase Authentication, Postgres, and Storage

## Getting started

1. Install Node.js (LTS) and npm.
2. Clone this repository and run `npm install`.
3. Copy `.env.example` to `.env` and fill in your Supabase project URL and public anon/publishable key.
4. Start the Expo development server with `npm start`.
5. Open the project in Expo Go or run a native development build.

## Environment variables

Create a local `.env` file with:

```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

Never commit `.env`, service-role keys, secret API keys, or other credentials. The Supabase publishable/anon key is intended for client apps, but database access must still be protected by correctly configured Row Level Security policies.

## Supabase setup

Review `supabase/FEATURE_SETUP.md` and apply the SQL migrations in `supabase/migrations/` to your Supabase project. Verify that Row Level Security is enabled and policies are appropriate before deploying publicly.

## Current status

This is an actively developed project. Features, database setup, and safety controls may change. It is not yet a production-ready social platform.
