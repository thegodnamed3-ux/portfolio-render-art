-- Categories (disciplines) edited in the studio's "Categories" tab: order, titles in EN/ET/RU, hidden, external link.
-- NULL = the built-in list (Portraits, Couples, Commercial, Automotive, Video, Real estate).
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS categories jsonb;
