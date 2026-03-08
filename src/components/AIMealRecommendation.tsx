import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Sparkles, Loader2, UtensilsCrossed } from "lucide-react";
import { toast } from "sonner";

interface MenuItem {
  name: string;
  portion: string;
  calories: number;
  carbs: number;
  protein: number;
  fat: number;
}

interface MealRecommendation {
  meal_type: string;
  menu: MenuItem[];
  total_calories: number;
  advice: string;
}

const AIMealRecommendation = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [recommendation, setRecommendation] = useState<MealRecommendation | null>(null);

  const fetchRecommendation = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("recommend-meal", {
        body: { userId: user.id },
      });
      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
        return;
      }
      setRecommendation(data);
    } catch (e: any) {
      toast.error("AI 추천 실패: " + (e.message || "알 수 없는 오류"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-card p-5">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="w-5 h-5 text-primary" />
        <h3 className="font-display font-semibold text-foreground">AI 식단 추천</h3>
      </div>

      {!recommendation ? (
        <button
          onClick={fetchRecommendation}
          disabled={loading}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-primary/80 to-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> AI가 분석 중...</>
          ) : (
            <><Sparkles className="w-4 h-4" /> 오늘의 다음 식사 추천받기</>
          )}
        </button>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm">
            <UtensilsCrossed className="w-4 h-4 text-primary" />
            <span className="font-semibold text-foreground">
              추천 {recommendation.meal_type}
            </span>
            <span className="text-xs text-muted-foreground ml-auto">
              총 {recommendation.total_calories}kcal
            </span>
          </div>

          <div className="space-y-2">
            {recommendation.menu.map((item, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-secondary/50 border border-border/50">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-foreground text-sm">{item.name}</span>
                  <span className="text-xs text-muted-foreground">{item.portion}</span>
                </div>
                <div className="flex gap-3 mt-1.5 text-xs text-muted-foreground">
                  <span>{item.calories}kcal</span>
                  <span>탄 {item.carbs}g</span>
                  <span>단 {item.protein}g</span>
                  <span>지 {item.fat}g</span>
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-primary/5 border border-primary/20">
            <p className="text-sm text-foreground">💡 {recommendation.advice}</p>
          </div>

          <button
            onClick={() => { setRecommendation(null); fetchRecommendation(); }}
            disabled={loading}
            className="w-full py-2.5 rounded-xl border border-primary/30 text-primary text-sm font-medium hover:bg-primary/5 transition-colors flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            다시 추천받기
          </button>
        </div>
      )}
    </div>
  );
};

export default AIMealRecommendation;
