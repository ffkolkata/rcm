/*
# Create admins table (no policy yet)

1. New Tables
- `admins`: maps Supabase auth users (by id) to admin capability. Columns:
  - `user_id` (uuid pk, references auth.users)
  - `created_at`.
2. Security
- RLS ENABLED. No policies yet — the admin-list policy needs the is_admin() function, which is created in the next migration (mutual dependency). is_admin() is SECURITY DEFINER so it can read this table regardless of policies.
3. Grants
- SELECT to authenticated.
*/

CREATE TABLE IF NOT EXISTS admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE admins ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON admins TO authenticated;