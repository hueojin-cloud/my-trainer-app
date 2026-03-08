
-- Fix: Allow admin to INSERT workout_logs for members
DROP POLICY IF EXISTS "Own can insert workout_logs" ON public.workout_logs;
CREATE POLICY "Own or admin can insert workout_logs"
ON public.workout_logs FOR INSERT
WITH CHECK (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role));

-- Fix: Allow admin to INSERT workout_sets for members
DROP POLICY IF EXISTS "Own can insert workout_sets" ON public.workout_sets;
CREATE POLICY "Own or admin can insert workout_sets"
ON public.workout_sets FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM workout_logs
    WHERE workout_logs.id = workout_sets.workout_log_id
    AND (workout_logs.user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role))
  )
);

-- Fix: Allow admin to INSERT meal_logs for members
DROP POLICY IF EXISTS "Own can insert meal_logs" ON public.meal_logs;
CREATE POLICY "Own or admin can insert meal_logs"
ON public.meal_logs FOR INSERT
WITH CHECK (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role));

-- Create notifications table
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_user_id UUID NOT NULL,
  member_user_id UUID NOT NULL,
  member_name TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT 'workout',
  message TEXT NOT NULL DEFAULT '',
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can read own notifications"
ON public.notifications FOR SELECT
USING (admin_user_id = auth.uid());

CREATE POLICY "Admin can update own notifications"
ON public.notifications FOR UPDATE
USING (admin_user_id = auth.uid());

CREATE POLICY "System can insert notifications"
ON public.notifications FOR INSERT
WITH CHECK (true);

-- Function to notify admins when a member logs workout
CREATE OR REPLACE FUNCTION public.notify_admin_on_workout_log()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _member_name TEXT;
BEGIN
  -- Skip if the user is an admin themselves
  IF has_role(NEW.user_id, 'admin'::app_role) THEN
    RETURN NEW;
  END IF;

  SELECT name INTO _member_name FROM profiles WHERE user_id = NEW.user_id;

  INSERT INTO notifications (admin_user_id, member_user_id, member_name, type, message)
  SELECT ur.user_id, NEW.user_id, COALESCE(_member_name, '회원'),
    'workout', COALESCE(_member_name, '회원') || '님이 운동 일지를 기록했습니다 💪'
  FROM user_roles ur WHERE ur.role = 'admin';

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_workout_log_notify
AFTER INSERT ON public.workout_logs
FOR EACH ROW
EXECUTE FUNCTION public.notify_admin_on_workout_log();

-- Function to notify admins when a member logs meal
CREATE OR REPLACE FUNCTION public.notify_admin_on_meal_log()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _member_name TEXT;
BEGIN
  IF has_role(NEW.user_id, 'admin'::app_role) THEN
    RETURN NEW;
  END IF;

  SELECT name INTO _member_name FROM profiles WHERE user_id = NEW.user_id;

  INSERT INTO notifications (admin_user_id, member_user_id, member_name, type, message)
  SELECT ur.user_id, NEW.user_id, COALESCE(_member_name, '회원'),
    'meal', COALESCE(_member_name, '회원') || '님이 식단을 기록했습니다 🍽️'
  FROM user_roles ur WHERE ur.role = 'admin';

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_meal_log_notify
AFTER INSERT ON public.meal_logs
FOR EACH ROW
EXECUTE FUNCTION public.notify_admin_on_meal_log();
