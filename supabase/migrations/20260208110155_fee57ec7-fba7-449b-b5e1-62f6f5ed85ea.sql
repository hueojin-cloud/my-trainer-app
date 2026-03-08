
-- Add detailed columns to exercises table for full guide support
ALTER TABLE public.exercises ADD COLUMN IF NOT EXISTS target_muscle TEXT DEFAULT '';
ALTER TABLE public.exercises ADD COLUMN IF NOT EXISTS difficulty TEXT DEFAULT '초급';
ALTER TABLE public.exercises ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '';
ALTER TABLE public.exercises ADD COLUMN IF NOT EXISTS steps TEXT[] DEFAULT '{}';
ALTER TABLE public.exercises ADD COLUMN IF NOT EXISTS tips TEXT[] DEFAULT '{}';
