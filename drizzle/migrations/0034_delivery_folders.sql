-- Client delivery folders: a folder uploaded to a delivery keeps its name, so the studio and the
-- client see the photos grouped by folder and the ZIP keeps the same folders. Empty = no folder.
ALTER TABLE public.client_delivery_files ADD COLUMN IF NOT EXISTS folder text;
