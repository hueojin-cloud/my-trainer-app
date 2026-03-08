
-- Create trainer_schedules table
CREATE TABLE public.trainer_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id uuid NOT NULL,
  week_start date NOT NULL,
  day_of_week integer NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  time_slot text NOT NULL,
  content text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.trainer_schedules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage schedules" ON public.trainer_schedules FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "All authenticated can read schedules" ON public.trainer_schedules FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE TRIGGER update_trainer_schedules_updated_at BEFORE UPDATE ON public.trainer_schedules FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
