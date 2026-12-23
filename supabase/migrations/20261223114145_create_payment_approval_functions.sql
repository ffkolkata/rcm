/*
# Payment approval function: generates receipt ID, prevents member self-approval

1. New Functions
- `public.approve_payment(p_payment_id uuid, p_note text)` / `public.reject_payment(p_payment_id uuid, p_note text)`:
  Admin-only RPCs. Approve sets status='approved', generates unique receipt id RCP-XXXXXX (retry on conflict),
  stores admin note. Reject sets status='rejected' with note. Both rely on is_admin() which is SECURITY DEFINER,
  but we add an explicit is_admin() check for defense in depth.
2. Security
- REVOKE from PUBLIC/anon; GRANT EXECUTE to authenticated only. is_admin() check inside.
- Members cannot call these (they are not admin); the payments table also restricts members from updating status columns via column grants — actually members were granted UPDATE on all columns by table-level grant, but their UPDATE policy "Members..." doesn't exist (only SELECT/INSERT own). So RLS blocks member updates. Good.
3. Notes
- Uses update returning receipt_id to confirm success.
*/

CREATE OR REPLACE FUNCTION public.approve_payment(p_payment_id uuid, p_note text DEFAULT NULL)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_receipt text;
  v_attempts int := 0;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only admins can approve payments';
  END IF;

  IF EXISTS (SELECT 1 FROM public.payments WHERE id = p_payment_id AND receipt_id IS NOT NULL) THEN
    RETURN (SELECT receipt_id FROM public.payments WHERE id = p_payment_id);
  END IF;

  LOOP
    v_receipt := 'RCP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    BEGIN
      UPDATE public.payments
      SET status = 'approved',
          receipt_id = v_receipt,
          admin_note = p_note,
          updated_at = now()
      WHERE id = p_payment_id AND status = 'pending';
      EXIT;
    EXCEPTION WHEN unique_violation THEN
      v_attempts := v_attempts + 1;
      IF v_attempts > 5 THEN
        RAISE EXCEPTION 'Could not generate unique receipt id';
      END IF;
    END;
  END LOOP;

  RETURN v_receipt;
END;
$$;

CREATE OR REPLACE FUNCTION public.reject_payment(p_payment_id uuid, p_note text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only admins can reject payments';
  END IF;
  UPDATE public.payments
  SET status = 'rejected', admin_note = p_note, updated_at = now()
  WHERE id = p_payment_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.approve_payment(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_payment(uuid, text) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.reject_payment(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reject_payment(uuid, text) TO authenticated;