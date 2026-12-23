/*
# Add admins policy + seed default settings

1. Modified Tables
- `admins`: add SELECT policy (previously blocked on missing is_admin function).
- `settings`: seed default values for ticker text, whatsapp number, UPI id, site brand.
2. Security
- Admins can view the admins list; nobody else.
3. Notes
- Seeded rows use stable keys; re-running is idempotent via ON CONFLICT DO NOTHING.
*/

DROP POLICY IF EXISTS "Admins can view admins" ON admins;
CREATE POLICY "Admins can view admins"
ON admins FOR SELECT
TO authenticated
USING (public.is_admin());

INSERT INTO settings (key, value) VALUES
  ('site_name', 'ROYAL CLUB MEMBERS'),
  ('ticker_text', 'ROYAL CLUB MEMBERS - Results start daily at 10:30 AM, updates 8 times a day every 1.5 hours. On Sundays, only 4 games are played.'),
  ('whatsapp_number', ''),
  ('upi_id', ''),
  ('upi_instructions', 'Pay via any UPI app to the UPI ID above, then submit your payment screenshot for verification.')
ON CONFLICT (key) DO NOTHING;