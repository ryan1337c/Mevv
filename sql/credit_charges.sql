-- Tracks quiz and flashcard credit charges so generations that Vercel stops
-- at the time limit (before the refund code can run) can be refunded later.
-- Paste into the Supabase SQL editor and run.

CREATE TABLE IF NOT EXISTS public.credit_charges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  period_key text NOT NULL,
  credits integer NOT NULL CHECK (credits > 0),
  kind text NOT NULL CHECK (kind IN ('quiz', 'flashcards')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'settled', 'refunded')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS credit_charges_pending_idx
  ON public.credit_charges (user_id, status, created_at);

ALTER TABLE public.credit_charges ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.credit_charges FROM anon, authenticated;
GRANT ALL ON TABLE public.credit_charges TO service_role;
