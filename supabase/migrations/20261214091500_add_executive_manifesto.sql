-- Add executive manifesto fields to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS manifesto_quote TEXT,
  ADD COLUMN IF NOT EXISTS manifesto_vision TEXT,
  ADD COLUMN IF NOT EXISTS manifesto_pillars JSONB NOT NULL DEFAULT '[]'::jsonb;
