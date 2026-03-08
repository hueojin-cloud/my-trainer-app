
-- Add macronutrient columns to meal_logs
ALTER TABLE public.meal_logs ADD COLUMN IF NOT EXISTS carbs numeric DEFAULT 0;
ALTER TABLE public.meal_logs ADD COLUMN IF NOT EXISTS protein numeric DEFAULT 0;
ALTER TABLE public.meal_logs ADD COLUMN IF NOT EXISTS fat numeric DEFAULT 0;
