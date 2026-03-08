
-- Meal logs table for diet tracking
CREATE TABLE public.meal_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  meal_type TEXT NOT NULL,
  food_name TEXT NOT NULL DEFAULT '',
  calories INTEGER DEFAULT 0,
  photo_url TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.meal_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Own can insert meal_logs" ON public.meal_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own or admin can access meal_logs" ON public.meal_logs FOR SELECT USING ((auth.uid() = user_id) OR has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Own or admin can update meal_logs" ON public.meal_logs FOR UPDATE USING ((auth.uid() = user_id) OR has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Own or admin can delete meal_logs" ON public.meal_logs FOR DELETE USING ((auth.uid() = user_id) OR has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_meal_logs_updated_at BEFORE UPDATE ON public.meal_logs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Storage buckets for media
INSERT INTO storage.buckets (id, name, public) VALUES ('workout-media', 'workout-media', true);
INSERT INTO storage.buckets (id, name, public) VALUES ('meal-photos', 'meal-photos', true);

-- Storage policies for workout-media
CREATE POLICY "Anyone can view workout media" ON storage.objects FOR SELECT USING (bucket_id = 'workout-media');
CREATE POLICY "Users can upload own workout media" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'workout-media' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can update own workout media" ON storage.objects FOR UPDATE USING (bucket_id = 'workout-media' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete own workout media" ON storage.objects FOR DELETE USING (bucket_id = 'workout-media' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Storage policies for meal-photos
CREATE POLICY "Anyone can view meal photos" ON storage.objects FOR SELECT USING (bucket_id = 'meal-photos');
CREATE POLICY "Users can upload own meal photos" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'meal-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can update own meal photos" ON storage.objects FOR UPDATE USING (bucket_id = 'meal-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete own meal photos" ON storage.objects FOR DELETE USING (bucket_id = 'meal-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
