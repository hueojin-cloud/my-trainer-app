
-- Monthly ranking prizes table
CREATE TABLE public.ranking_prizes (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  month_key text NOT NULL DEFAULT to_char(CURRENT_DATE, 'YYYY-MM'),
  rank_position integer NOT NULL CHECK (rank_position BETWEEN 1 AND 3),
  prize_name text NOT NULL DEFAULT '',
  prize_image_url text DEFAULT '',
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  UNIQUE(month_key, rank_position)
);

ALTER TABLE public.ranking_prizes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can read prizes"
  ON public.ranking_prizes FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admin can insert prizes"
  ON public.ranking_prizes FOR INSERT
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admin can update prizes"
  ON public.ranking_prizes FOR UPDATE
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admin can delete prizes"
  ON public.ranking_prizes FOR DELETE
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Insert default prizes for current month
INSERT INTO public.ranking_prizes (rank_position, prize_name) VALUES
  (1, '5만원 랭킹닭컴 쿠폰'),
  (2, 'HDEX 젝시믹스 운동복'),
  (3, '스트랩');
