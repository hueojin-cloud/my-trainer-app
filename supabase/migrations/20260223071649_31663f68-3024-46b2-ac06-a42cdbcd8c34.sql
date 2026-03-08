
-- User levels table for XP and gamification
CREATE TABLE public.user_levels (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL UNIQUE,
  total_xp integer NOT NULL DEFAULT 0,
  level integer NOT NULL DEFAULT 1,
  last_attendance_date date,
  last_calorie_reward_date date,
  last_macro_reward_date date,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.user_levels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Own or admin can access user_levels" ON public.user_levels
  FOR SELECT USING ((auth.uid() = user_id) OR has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Own can insert user_levels" ON public.user_levels
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own or admin can update user_levels" ON public.user_levels
  FOR UPDATE USING ((auth.uid() = user_id) OR has_role(auth.uid(), 'admin'::app_role));

-- All users can read all user_levels for ranking
CREATE POLICY "All authenticated can read rankings" ON public.user_levels
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- XP history log for animations and tracking
CREATE TABLE public.xp_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  xp_amount integer NOT NULL,
  reason text NOT NULL DEFAULT '',
  created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.xp_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Own can read xp_logs" ON public.xp_logs
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Own can insert xp_logs" ON public.xp_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Special badges table
CREATE TABLE public.user_badges (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  badge_type text NOT NULL,
  badge_month text NOT NULL,
  awarded_by uuid,
  created_at timestamp with time zone DEFAULT now(),
  UNIQUE(user_id, badge_type, badge_month)
);

ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "All authenticated can read badges" ON public.user_badges
  FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admin can insert badges" ON public.user_badges
  FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admin can delete badges" ON public.user_badges
  FOR DELETE USING (has_role(auth.uid(), 'admin'::app_role));

-- Function to calculate level from XP
CREATE OR REPLACE FUNCTION public.calculate_level(xp integer)
RETURNS integer
LANGUAGE plpgsql IMMUTABLE
SET search_path = public
AS $$
BEGIN
  IF xp >= 30000 THEN RETURN 10;
  ELSIF xp >= 23000 THEN RETURN 9;
  ELSIF xp >= 17000 THEN RETURN 8;
  ELSIF xp >= 12000 THEN RETURN 7;
  ELSIF xp >= 8000 THEN RETURN 6;
  ELSIF xp >= 5000 THEN RETURN 5;
  ELSIF xp >= 3000 THEN RETURN 4;
  ELSIF xp >= 1500 THEN RETURN 3;
  ELSIF xp >= 500 THEN RETURN 2;
  ELSE RETURN 1;
  END IF;
END;
$$;

-- Trigger to auto-update level when XP changes
CREATE OR REPLACE FUNCTION public.update_user_level()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.level = calculate_level(NEW.total_xp);
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_update_user_level
  BEFORE UPDATE ON public.user_levels
  FOR EACH ROW
  EXECUTE FUNCTION public.update_user_level();

-- Auto-create user_levels row for new users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'name', ''));
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  
  INSERT INTO public.user_settings (user_id)
  VALUES (NEW.id);

  INSERT INTO public.user_levels (user_id)
  VALUES (NEW.id);
  
  RETURN NEW;
END;
$$;
