
-- Create storage bucket for before photos
INSERT INTO storage.buckets (id, name, public) VALUES ('before-photos', 'before-photos', true);

-- RLS policies for before-photos bucket
CREATE POLICY "Users can upload own before photos"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'before-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update own before photos"
ON storage.objects FOR UPDATE
USING (bucket_id = 'before-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete own before photos"
ON storage.objects FOR DELETE
USING (bucket_id = 'before-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Before photos are publicly viewable"
ON storage.objects FOR SELECT
USING (bucket_id = 'before-photos');

-- Add before_photos column to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS before_photos text[] DEFAULT '{}';

-- Add media_url column to exercises for photos/videos
ALTER TABLE public.exercises ADD COLUMN IF NOT EXISTS media_url text DEFAULT '';
