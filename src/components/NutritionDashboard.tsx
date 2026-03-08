import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Progress } from "@/components/ui/progress";
import { calculateGoals, type NutritionGoals } from "@/components/NutritionGoalSettings";
import { Flame, Wheat, Beef, Droplets } from "lucide-react";

const NutritionDashboard = () => {
  const { user } = useAuth();
  const [goals, setGoals] = useState<NutritionGoals | null>(null);
  const [todayIntake, setTodayIntake] = useState({ calories: 0, carbs: 0, protein: 0, fat: 0 });

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      // Fetch goals
      const { data: settings } = await supabase
        .from("user_settings")
        .select("preferences")
        .eq("user_id", user.id)
        .maybeSingle();
      const prefs = settings?.preferences as any;
      if (prefs?.nutritionGoals?.bmr) {
        const ng = prefs.nutritionGoals;
        setGoals(calculateGoals(ng.bmr, ng.activityLevel || 1.55, ng.goalType || "maintain", ng.age, ng.weight, ng.gender));
      }

      // Fetch today's intake
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
      const { data: meals } = await supabase
        .from("meal_logs")
        .select("calories, carbs, protein, fat")
        .eq("user_id", user.id)
        .eq("log_date", today);

      if (meals) {
        setTodayIntake({
          calories: meals.reduce((s, m) => s + (m.calories || 0), 0),
          carbs: meals.reduce((s, m) => s + (m.carbs || 0), 0),
          protein: meals.reduce((s, m) => s + (m.protein || 0), 0),
          fat: meals.reduce((s, m) => s + (m.fat || 0), 0),
        });
      }
    };
    fetchData();
  }, [user]);

  if (!goals) return null;

  const calPct = Math.min(Math.round((todayIntake.calories / goals.targetCalories) * 100), 100);
  const carbPct = Math.min(Math.round((todayIntake.carbs / goals.targetCarbs) * 100), 100);
  const protPct = Math.min(Math.round((todayIntake.protein / goals.targetProtein) * 100), 100);
  const fatPct = Math.min(Math.round((todayIntake.fat / goals.targetFat) * 100), 100);

  const gauges = [
    { label: "칼로리", icon: <Flame className="w-4 h-4" />, current: todayIntake.calories, target: goals.targetCalories, unit: "kcal", pct: calPct, color: "bg-primary" },
    { label: "탄수화물", icon: <Wheat className="w-4 h-4" />, current: todayIntake.carbs, target: goals.targetCarbs, unit: "g", pct: carbPct, color: "bg-[hsl(45,93%,47%)]" },
    { label: "단백질", icon: <Beef className="w-4 h-4" />, current: todayIntake.protein, target: goals.targetProtein, unit: "g", pct: protPct, color: "bg-[hsl(199,89%,48%)]" },
    { label: "지방", icon: <Droplets className="w-4 h-4" />, current: todayIntake.fat, target: goals.targetFat, unit: "g", pct: fatPct, color: "bg-[hsl(0,72%,51%)]" },
  ];

  return (
    <div className="glass-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <Flame className="w-5 h-5 text-primary" />
        <h3 className="font-display font-semibold text-foreground">오늘의 영양 섭취</h3>
      </div>
      <div className="space-y-4">
        {gauges.map((g) => (
          <div key={g.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                {g.icon}
                <span>{g.label}</span>
              </div>
              <span className="text-foreground font-medium">
                {Math.round(g.current)} <span className="text-muted-foreground">/ {g.target}{g.unit}</span>
              </span>
            </div>
            <Progress value={g.pct} className="h-2.5" />
            <div className="text-right text-xs text-muted-foreground">{g.pct}%</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default NutritionDashboard;
