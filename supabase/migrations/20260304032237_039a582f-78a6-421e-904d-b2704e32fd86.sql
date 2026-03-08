
-- Add after_photos column as JSONB to store photos by milestone (3, 6, 9, 12 months)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS after_photos jsonb DEFAULT '{}'::jsonb;
