
-- Fix workout-media upload policy to allow admins to upload for members
DROP POLICY "Users can upload own workout media" ON storage.objects;
CREATE POLICY "Users or admins can upload workout media" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'workout-media' AND (
    (auth.uid())::text = (storage.foldername(name))[1]
    OR public.has_role(auth.uid(), 'admin')
  )
);

-- Fix meal-photos upload policy to allow admins to upload for members
DROP POLICY "Users can upload own meal photos" ON storage.objects;
CREATE POLICY "Users or admins can upload meal photos" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'meal-photos' AND (
    (auth.uid())::text = (storage.foldername(name))[1]
    OR public.has_role(auth.uid(), 'admin')
  )
);
