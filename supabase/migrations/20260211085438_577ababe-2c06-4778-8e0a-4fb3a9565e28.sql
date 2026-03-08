
-- Create member notifications table for notifying members when trainer logs something
CREATE TABLE public.member_notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type TEXT NOT NULL DEFAULT 'trainer_log',
  message TEXT NOT NULL DEFAULT '',
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.member_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own member_notifications" ON public.member_notifications
FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own member_notifications" ON public.member_notifications
FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Admins can insert member_notifications" ON public.member_notifications
FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can delete own member_notifications" ON public.member_notifications
FOR DELETE USING (auth.uid() = user_id);

-- Function to notify member when admin logs workout for them
CREATE OR REPLACE FUNCTION public.notify_member_on_admin_workout()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Only notify if the inserter is an admin and the log is for a different user
  IF has_role(auth.uid(), 'admin'::app_role) AND NEW.user_id != auth.uid() THEN
    INSERT INTO member_notifications (user_id, type, message)
    VALUES (NEW.user_id, 'trainer_workout', '트레이너가 운동 일지를 기록했습니다 💪');
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notify_member_on_admin_workout
AFTER INSERT ON public.workout_logs
FOR EACH ROW
EXECUTE FUNCTION public.notify_member_on_admin_workout();

-- Function to notify member when admin logs meal for them
CREATE OR REPLACE FUNCTION public.notify_member_on_admin_meal()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF has_role(auth.uid(), 'admin'::app_role) AND NEW.user_id != auth.uid() THEN
    INSERT INTO member_notifications (user_id, type, message)
    VALUES (NEW.user_id, 'trainer_meal', '트레이너가 식단을 기록했습니다 🍽️');
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notify_member_on_admin_meal
AFTER INSERT ON public.meal_logs
FOR EACH ROW
EXECUTE FUNCTION public.notify_member_on_admin_meal();
