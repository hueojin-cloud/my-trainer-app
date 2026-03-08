-- Allow all authenticated users to read profile names for ranking display
CREATE POLICY "All authenticated can read profiles for ranking"
ON public.profiles
FOR SELECT
USING (auth.uid() IS NOT NULL);
