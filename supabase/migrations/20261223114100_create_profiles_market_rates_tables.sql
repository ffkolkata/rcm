/*
# Member profiles, referrals, and market rates tables

1. New Tables
- `profiles`: one row per member, keyed to auth.users. Columns:
  - `id` (uuid pk, matches auth.users id)
  - `username` (text, unique, not null)
  - `referral_code` (text, unique, not null, e.g. RC-XXXXXX)
  - `referred_by` (uuid, nullable, references profiles.id — the code of the referrer is resolved to a user id)
  - `created_at`.
- `market_rates`: admin-controlled payout / pricing chart. Columns:
  - `id` (uuid pk), `item_name` (text), `price` (numeric), `payout_multiplier` (numeric, nullable),
  - `description` (text), `sort_order` (int), `published` (boolean default true), `created_at`, `updated_at`.
- `referral_earnings`: per-referral reward records. Columns:
  - `id`, `referrer_id` (uuid fk profiles), `referred_user_id` (uuid fk profiles),
  - `amount` (numeric), `status` (text: pending|approved|paid), `created_at`.
  - Unique on (referrer_id, referred_user_id) to prevent duplicates/fraud.
2. Security
- RLS ENABLED on all 3.
- profiles: public SELECT limited to safe columns via a public view (created in next migration); users read/update own row only; INSERT happens via SECURITY DEFINER RPC (create_profile) — direct inserts blocked.
- market_rates: public SELECT only published rows; admins full CRUD.
- referral_earnings: users read rows where they are referrer or referred; created by RPC; admins full CRUD.
3. Grants
- profiles: SELECT to anon (public leaderboard view uses view instead — no anon on table), SELECT+UPDATE(own) to authenticated; authenticated INSERT is blocked by policy (no insert policy).
- market_rates: SELECT to anon+authenticated.
- referral_earnings: SELECT to authenticated.
4. Notes
- All member-facing writes go through SECURITY DEFINER functions (next migration) so validation and defaults are server-side.
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL UNIQUE,
  referral_code text NOT NULL UNIQUE,
  referred_by uuid REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS market_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_name text NOT NULL,
  price numeric NOT NULL,
  payout_multiplier numeric,
  description text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS referral_earnings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  referred_user_id uuid NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  amount numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','paid')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE market_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_earnings ENABLE ROW LEVEL SECURITY;

-- profiles: users manage own row; nobody can insert directly (RPC only). Public read of usernames is NOT granted directly; a safe view comes next migration.
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile"
ON profiles FOR SELECT
TO authenticated
USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Admins manage profiles" ON profiles;
CREATE POLICY "Admins manage profiles"
ON profiles FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- market_rates
DROP POLICY IF EXISTS "Public can view published rates" ON market_rates;
CREATE POLICY "Public can view published rates"
ON market_rates FOR SELECT
TO anon, authenticated
USING (published = true);

DROP POLICY IF EXISTS "Admins manage market rates" ON market_rates;
CREATE POLICY "Admins manage market rates"
ON market_rates FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- referral_earnings
DROP POLICY IF EXISTS "Users view own referral earnings" ON referral_earnings;
CREATE POLICY "Users view own referral earnings"
ON referral_earnings FOR SELECT
TO authenticated
USING (auth.uid() = referrer_id OR auth.uid() = referred_user_id);

DROP POLICY IF EXISTS "Admins manage referral earnings" ON referral_earnings;
CREATE POLICY "Admins manage referral earnings"
ON referral_earnings FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

GRANT SELECT ON market_rates TO anon, authenticated;
GRANT SELECT ON referral_earnings TO authenticated;
GRANT SELECT ON profiles TO authenticated;
GRANT UPDATE ON profiles TO authenticated;