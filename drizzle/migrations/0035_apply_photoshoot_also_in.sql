-- A photoshoot can also be shown in other categories (like a HŌRA project in several practices).
ALTER TABLE public.photoshoots ADD COLUMN IF NOT EXISTS also_in text[] NOT NULL DEFAULT '{}';
CREATE INDEX IF NOT EXISTS photoshoots_also_in_idx ON public.photoshoots USING gin (also_in);
