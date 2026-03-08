
-- Monthly attendance tracking table
CREATE TABLE public.attendance_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  log_date date NOT NULL DEFAULT CURRENT_DATE,
  month_key text NOT NULL DEFAULT to_char(CURRENT_DATE, 'YYYY-MM'),
  workout_log_id uuid REFERENCES workout_logs(id) ON DELETE CASCADE,
  created_at timestamp with time zone DEFAULT now(),
  UNIQUE(user_id, log_date)
);

ALTER TABLE public.attendance_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Own or admin can read attendance" ON public.attendance_logs
  FOR SELECT USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Own can insert attendance" ON public.attendance_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Own can delete attendance" ON public.attendance_logs
  FOR DELETE USING (auth.uid() = user_id);

-- All authenticated can read for ranking
CREATE POLICY "All authenticated can read attendance for ranking" ON public.attendance_logs
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- Add last_workout_xp_date and last_meal_xp_date to user_levels
ALTER TABLE public.user_levels 
  ADD COLUMN IF NOT EXISTS last_workout_xp_date date,
  ADD COLUMN IF NOT EXISTS last_meal_xp_date date;

-- Index for monthly ranking queries
CREATE INDEX idx_attendance_month ON public.attendance_logs(month_key, user_id);
