# Loopin feature setup

The new screens are wired into the Expo app. Before using Friend Roulette, Communities, Hangout, Settings, and Shop, apply the database migration.

## Apply the migration

1. Open the Supabase project connected to this app.
2. Open the SQL Editor and create a new query.
3. Copy the full contents of `migrations/202611280001_loopin_features.sql` into the query.
4. Run it once.
5. Restart the app and sign in again.

The migration adds:
- Age-band-limited discovery, community browsing, and online hangouts.
- User blocking and reporting tables.
- Community and hangout membership.
- Profile bio, theme, privacy and points fields.
- A server-controlled daily points claim and shop purchase flow.
- Server-side checks that prevent cross-age-band hangout joins and enforce event capacity.

## Important notes

- The Map remains a placeholder, as it was previously postponed.
- Hangouts are online-only. The app does not collect or display physical meeting addresses.
- Exact ages and city/country are not returned by Friend Roulette.
- Daily points are currently 10 per UTC day.
- Reports are stored in Supabase. A moderator review workflow and admin dashboard still need to be built before a public launch.
- The migration is intended to be run once. Do not run it repeatedly because it creates named RLS policies.

## Verification performed

- TypeScript check: passed.
- Expo Android JavaScript export: passed.
- Database migration: written, but not applied to the live Supabase project from this machine.
