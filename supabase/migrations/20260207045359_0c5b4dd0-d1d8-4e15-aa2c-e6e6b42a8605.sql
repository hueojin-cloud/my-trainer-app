
-- 1. Role enum and user_roles table (as per critical instructions)
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'user',
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 2. Security definer function for role checks
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- 3. Profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT '',
  gender TEXT CHECK (gender IN ('male', 'female')) DEFAULT NULL,
  avatar TEXT DEFAULT '',
  age INTEGER,
  goal TEXT DEFAULT '',
  join_date TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 4. Body compositions
CREATE TABLE public.body_compositions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  weight NUMERIC,
  skeletal_muscle_mass NUMERIC,
  body_fat NUMERIC,
  bench_press NUMERIC,
  squat NUMERIC,
  deadlift NUMERIC,
  measurement_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.body_compositions ENABLE ROW LEVEL SECURITY;

-- 5. Exercises catalog
CREATE TABLE public.exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  category TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;

-- 6. Workout logs
CREATE TABLE public.workout_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT DEFAULT '',
  trainer_feedback TEXT DEFAULT '',
  video_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.workout_logs ENABLE ROW LEVEL SECURITY;

-- 7. Workout sets (individual sets per exercise per log)
CREATE TABLE public.workout_sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_log_id UUID REFERENCES public.workout_logs(id) ON DELETE CASCADE NOT NULL,
  exercise_name TEXT NOT NULL,
  set_number INTEGER NOT NULL DEFAULT 1,
  reps INTEGER NOT NULL DEFAULT 0,
  weight NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.workout_sets ENABLE ROW LEVEL SECURITY;

-- 8. Menstrual cycles (female only)
CREATE TABLE public.menstrual_cycles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.menstrual_cycles ENABLE ROW LEVEL SECURITY;

-- 9. User settings
CREATE TABLE public.user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  preferences JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

-- Helper: check ownership
CREATE OR REPLACE FUNCTION public.is_owner(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT _user_id = auth.uid()
$$;

-- Helper: check if user is female
CREATE OR REPLACE FUNCTION public.is_female(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = _user_id AND gender = 'female'
  )
$$;

-- RLS: user_roles
CREATE POLICY "Users can view own roles" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage roles" ON public.user_roles
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS: profiles
CREATE POLICY "Own or admin can select profiles" ON public.profiles
  FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own or admin can update profiles" ON public.profiles
  FOR UPDATE USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete profiles" ON public.profiles
  FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

-- RLS: body_compositions
CREATE POLICY "Own or admin can access body_compositions" ON public.body_compositions
  FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Own can insert body_compositions" ON public.body_compositions
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own or admin can update body_compositions" ON public.body_compositions
  FOR UPDATE USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Own or admin can delete body_compositions" ON public.body_compositions
  FOR DELETE USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- RLS: exercises (public read, admin write)
CREATE POLICY "Anyone can read exercises" ON public.exercises
  FOR SELECT USING (true);
CREATE POLICY "Admins can manage exercises" ON public.exercises
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS: workout_logs
CREATE POLICY "Own or admin can access workout_logs" ON public.workout_logs
  FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Own can insert workout_logs" ON public.workout_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own or admin can update workout_logs" ON public.workout_logs
  FOR UPDATE USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Own or admin can delete workout_logs" ON public.workout_logs
  FOR DELETE USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- RLS: workout_sets (via workout_log ownership)
CREATE POLICY "Own or admin can access workout_sets" ON public.workout_sets
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.workout_logs WHERE id = workout_log_id AND (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin')))
  );
CREATE POLICY "Own can insert workout_sets" ON public.workout_sets
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.workout_logs WHERE id = workout_log_id AND user_id = auth.uid())
  );
CREATE POLICY "Own or admin can update workout_sets" ON public.workout_sets
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.workout_logs WHERE id = workout_log_id AND (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin')))
  );
CREATE POLICY "Own or admin can delete workout_sets" ON public.workout_sets
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.workout_logs WHERE id = workout_log_id AND (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin')))
  );

-- RLS: menstrual_cycles (female owner or admin)
CREATE POLICY "Female owner or admin can access menstrual_cycles" ON public.menstrual_cycles
  FOR SELECT USING (
    (auth.uid() = user_id AND public.is_female(auth.uid())) OR public.has_role(auth.uid(), 'admin')
  );
CREATE POLICY "Female owner can insert menstrual_cycles" ON public.menstrual_cycles
  FOR INSERT WITH CHECK (auth.uid() = user_id AND public.is_female(auth.uid()));
CREATE POLICY "Female owner or admin can update menstrual_cycles" ON public.menstrual_cycles
  FOR UPDATE USING (
    (auth.uid() = user_id AND public.is_female(auth.uid())) OR public.has_role(auth.uid(), 'admin')
  );
CREATE POLICY "Female owner or admin can delete menstrual_cycles" ON public.menstrual_cycles
  FOR DELETE USING (
    (auth.uid() = user_id AND public.is_female(auth.uid())) OR public.has_role(auth.uid(), 'admin')
  );

-- RLS: user_settings
CREATE POLICY "Own or admin can access user_settings" ON public.user_settings
  FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Own can insert user_settings" ON public.user_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own or admin can update user_settings" ON public.user_settings
  FOR UPDATE USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Own or admin can delete user_settings" ON public.user_settings
  FOR DELETE USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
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
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_user_settings_updated_at
  BEFORE UPDATE ON public.user_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
