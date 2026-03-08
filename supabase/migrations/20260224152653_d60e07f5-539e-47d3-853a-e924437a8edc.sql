
-- 1. Fix attendance_logs INSERT RLS to allow admin
DROP POLICY IF EXISTS "Own can insert attendance" ON attendance_logs;
CREATE POLICY "Own or admin can insert attendance" ON attendance_logs
FOR INSERT WITH CHECK (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role));

-- 2. Fix xp_logs INSERT RLS to allow admin
DROP POLICY IF EXISTS "Own can insert xp_logs" ON xp_logs;
CREATE POLICY "Own or admin can insert xp_logs" ON xp_logs
FOR INSERT WITH CHECK (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role));

-- 3. Add character_type and last_character_change to user_levels
ALTER TABLE user_levels ADD COLUMN IF NOT EXISTS character_type TEXT NOT NULL DEFAULT 'quokka';
ALTER TABLE user_levels ADD COLUMN IF NOT EXISTS last_character_change TIMESTAMPTZ;

-- 4. Update calculate_level function for 15 levels
CREATE OR REPLACE FUNCTION public.calculate_level(xp integer)
RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO 'public'
AS $function$
BEGIN
  IF xp >= 42000 THEN RETURN 15;
  ELSIF xp >= 34000 THEN RETURN 14;
  ELSIF xp >= 27000 THEN RETURN 13;
  ELSIF xp >= 21000 THEN RETURN 12;
  ELSIF xp >= 16000 THEN RETURN 11;
  ELSIF xp >= 12000 THEN RETURN 10;
  ELSIF xp >= 9000 THEN RETURN 9;
  ELSIF xp >= 6500 THEN RETURN 8;
  ELSIF xp >= 4500 THEN RETURN 7;
  ELSIF xp >= 3000 THEN RETURN 6;
  ELSIF xp >= 2000 THEN RETURN 5;
  ELSIF xp >= 1200 THEN RETURN 4;
  ELSIF xp >= 700 THEN RETURN 3;
  ELSIF xp >= 300 THEN RETURN 2;
  ELSE RETURN 1;
  END IF;
END;
$function$;
