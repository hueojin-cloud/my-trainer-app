import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import MealLogInput from "@/components/MealLogInput";
import MealLogList from "@/components/MealLogList";
import NutritionRecommendation from "@/components/NutritionRecommendation";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import QuickPhotoMealAdd from "@/components/QuickPhotoMealAdd";
import { Utensils, Plus } from "lucide-react";

const DietLog = () => {
  const { user } = useAuth();
  const [mealLogs, setMealLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInput, setShowInput] = useState(false);

  const fetchMeals = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("meal_logs")
      .select("*")
      .eq("user_id", user.id)
      .order("log_date", { ascending: false })
      .limit(50);
    setMealLogs(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchMeals();
  }, [user]);

  if (loading)
    return (
      <Layout>
        <div className="text-center text-muted-foreground py-12">로딩 중...</div>
      </Layout>
    );

  return (
    <Layout>
      <div className="mb-8 flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
          <Utensils className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground">식단 일지</h1>
          <p className="text-muted-foreground text-sm">오늘의 식단을 기록하세요</p>
        </div>
      </div>

      <div className="space-y-6 max-w-2xl">
        <QuickPhotoMealAdd targetUserId={user?.id || ""} onSaved={fetchMeals} />
        {!showInput ? (
          <button
            onClick={() => setShowInput(true)}
            className="w-full py-3 rounded-xl border border-dashed border-primary/30 text-primary hover:bg-primary/5 transition-colors flex items-center justify-center gap-2 text-sm font-medium"
          >
            <Plus className="w-4 h-4" /> 식단 기록하기
          </button>
        ) : (
          <MealLogInput
            onSaved={() => {
              setShowInput(false);
              fetchMeals();
            }}
          />
        )}
        <MealLogList meals={mealLogs} onRefresh={fetchMeals} />
        <NutritionRecommendation />
      </div>
    </Layout>
  );
};

export default DietLog;
