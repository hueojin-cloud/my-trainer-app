-- Allow all authenticated users to read xp_logs for ranking purposes
CREATE POLICY "All authenticated can read xp_logs for ranking"
ON public.xp_logs
FOR SELECT
USING (auth.uid() IS NOT NULL);