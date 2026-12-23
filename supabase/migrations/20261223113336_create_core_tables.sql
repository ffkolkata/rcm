/*
# Create core tables for Kolkata FF dynamic site

1. New Tables
- `results`: one row per date per bazi round. Columns:
  - `id` (uuid pk), `result_date` (date), `bazi_number` (smallint 1-8),
  - `patti` (text, 3-digit combination or "-"), `single` (text, 0-9 or "-"),
  - `declared` (boolean, default false), `created_at`, `updated_at`.
  - Unique on (result_date, bazi_number).
- `tips`: one row per date per bazi round for daily tips. Columns:
  - `id`, `result_date`, `bazi_number`, `numbers` (text, comma separated),
  - `hit` (smallint: 0 unmarked, 1 hit/green, 2 miss/red X), `created_at`, `updated_at`.
  - Unique on (result_date, bazi_number).
- `votes`: public prediction votes. Columns:
  - `id`, `result_date`, `number` (0-9), `voter_ip` (nullable), `created_at`.
- `settings`: key/value store (whatsapp number, UPI id, ticker text, etc). Columns:
  - `key` (text pk), `value` (text), `updated_at`.
2. Security
- RLS ENABLED on all 4 tables.
- results: public SELECT only declared=true; admins full CRUD via is_admin().
- tips: public SELECT; admins full CRUD.
- votes: public SELECT + INSERT; no public update/delete.
- settings: public SELECT; admins full CRUD.
3. Grants
- anon+authenticated: SELECT on all 4; INSERT on votes; admins full via policy.
- service_role: ALL (bypasses RLS but needs grants).
4. Notes
- No end-user accounts; anon role is the primary reader. Admin writes go through authenticated role with is_admin() checks.
*/

CREATE TABLE IF NOT EXISTS results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  result_date date NOT NULL,
  bazi_number smallint NOT NULL CHECK (bazi_number BETWEEN 1 AND 8),
  patti text NOT NULL DEFAULT '-',
  single text NOT NULL DEFAULT '-',
  declared boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS results_date_bazi_key ON results (result_date, bazi_number);
CREATE INDEX IF NOT EXISTS results_date_idx ON results (result_date DESC);

CREATE TABLE IF NOT EXISTS tips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  result_date date NOT NULL,
  bazi_number smallint NOT NULL CHECK (bazi_number BETWEEN 1 AND 8),
  numbers text NOT NULL DEFAULT '-',
  hit smallint NOT NULL DEFAULT 0 CHECK (hit IN (0,1,2)),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS tips_date_bazi_key ON tips (result_date, bazi_number);
CREATE INDEX IF NOT EXISTS tips_date_idx ON tips (result_date DESC);

CREATE TABLE IF NOT EXISTS votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  result_date date NOT NULL,
  number smallint NOT NULL CHECK (number BETWEEN 0 AND 9),
  voter_ip text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS votes_date_idx ON votes (result_date);

CREATE TABLE IF NOT EXISTS settings (
  key text PRIMARY KEY,
  value text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE results ENABLE ROW LEVEL SECURITY;
ALTER TABLE tips ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view declared results" ON results;
CREATE POLICY "Public can view declared results"
ON results FOR SELECT
TO anon, authenticated
USING (declared = true);

DROP POLICY IF EXISTS "Admins manage results" ON results;
CREATE POLICY "Admins manage results"
ON results FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public can view tips" ON tips;
CREATE POLICY "Public can view tips"
ON tips FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Admins manage tips" ON tips;
CREATE POLICY "Admins manage tips"
ON tips FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public can view votes" ON votes;
CREATE POLICY "Public can view votes"
ON votes FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Anyone can cast vote" ON votes;
CREATE POLICY "Anyone can cast vote"
ON votes FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Public can view settings" ON settings;
CREATE POLICY "Public can view settings"
ON settings FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Admins manage settings" ON settings;
CREATE POLICY "Admins manage settings"
ON settings FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

GRANT SELECT ON results, tips, votes, settings TO anon, authenticated;
GRANT INSERT ON votes TO anon, authenticated;
GRANT ALL ON results, tips, votes, settings TO service_role;