import { useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { Flame, Sparkles, Loader2 } from "lucide-react";

interface WeeklyCalorieChartProps {
  userId: string;
}

const DAY_LABELS = ["월", "화", "수", "목", "금", "토", "일"];

function getMonday(d: Date): Date {
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.getFullYear(), d.getMonth(), diff);
}

function formatDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const WeeklyCalorieChart = ({ userId }: WeeklyCalorieChartProps) => {
  const [chartData, setChartData] = useState<{ day: string; calories: number; date: string }[]>([]);
  const [weekLabel, setWeekLabel] = useState("");
  const [loading, setLoading] = useState(true);
  const [aiSummary, setAiSummary] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);

  useEffect(() => {
    const fetchWeeklyData = async () => {
      setLoading(true);
      const now = new Date();
      const baseMonday = getMonday(now);
      baseMonday.setDate(baseMonday.getDate() + weekOffset * 7);
      const sunday = new Date(baseMonday);
      sunday.setDate(sunday.getDate() + 6);

      setWeekLabel(`${formatDate(baseMonday)} ~ ${formatDate(sunday)}`);

      const { data: meals } = await supabase
        .from("meal_logs")
        .select("log_date, calories")
        .eq("user_id", userId)
        .gte("log_date", formatDate(baseMonday))
        .lte("log_date", formatDate(sunday));

      const dayCalories = new Map<string, number>();
      const dates: string[] = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(baseMonday);
        d.setDate(d.getDate() + i);
        const ds = formatDate(d);
        dates.push(ds);
        dayCalories.set(ds, 0);
      }

      (meals || []).forEach((m: any) => {
        const existing = dayCalories.get(m.log_date) || 0;
        dayCalories.set(m.log_date, existing + (m.calories || 0));
      });

      const data = dates.map((date, i) => ({
        day: DAY_LABELS[i],
        calories: dayCalories.get(date) || 0,
        date,
      }));
      setChartData(data);
      setLoading(false);
    };
    fetchWeeklyData();
  }, [userId, weekOffset]);

  const fetchAiSummary = async () => {
    setAiLoading(true);
    try {
      const monday = getMonday(new Date());
      monday.setDate(monday.getDate() + weekOffset * 7);
      const sunday = new Date(monday);
      sunday.setDate(sunday.getDate() + 6);

      // Fetch meals
      const { data: meals } = await supabase
        .from("meal_logs")
        .select("log_date, food_name, calories, carbs, protein, fat, meal_type")
        .eq("user_id", userId)
        .gte("log_date", formatDate(monday))
        .lte("log_date", formatDate(sunday))
        .order("log_date", { ascending: true });

      // Fetch workout logs for frequency
      const { data: workouts } = await supabase
        .from("workout_logs")
        .select("log_date")
        .eq("user_id", userId)
        .gte("log_date", formatDate(monday))
        .lte("log_date", formatDate(sunday));

      // Fetch user goal from settings
      const { data: settings } = await supabase
        .from("user_settings")
        .select("preferences")
        .eq("user_id", userId)
        .maybeSingle();
      const prefs = settings?.preferences as any;
      const userGoal = prefs?.nutritionGoals?.goalType || "maintain";

      const mealSummary = meals && meals.length > 0
        ? meals.map((m: any) => `${m.log_date} ${m.meal_type}: ${m.food_name} (${m.calories}kcal, 탄${m.carbs || 0}g 단${m.protein || 0}g 지${m.fat || 0}g)`).join("\n")
        : "이번 주 식단 기록 없음";

      const workoutDays = workouts ? [...new Set(workouts.map((w: any) => w.log_date))] : [];
      const workoutSummary = workoutDays.length > 0
        ? `이번 주 운동 ${workoutDays.length}회 (${workoutDays.join(", ")})`
        : "이번 주 운동 기록 없음";

      const resp = await supabase.functions.invoke("estimate-calories", {
        body: { weekSummary: true, mealData: mealSummary, workoutData: workoutSummary, userGoal },
      });

      if (resp.data?.summary) {
        setAiSummary(resp.data.summary);
      } else {
        setAiSummary("분석을 완료하지 못했습니다.");
      }
    } catch {
      setAiSummary("AI 분석 중 오류가 발생했습니다.");
    }
    setAiLoading(false);
  };

  if (loading) return <div className="glass-card p-6 text-center text-muted-foreground">로딩 중...</div>;

  const totalWeek = chartData.reduce((s, d) => s + d.calories, 0);
  const avgDaily = chartData.filter((d) => d.calories > 0).length > 0
    ? Math.round(totalWeek / chartData.filter((d) => d.calories > 0).length)
    : 0;

  return (
    <div className="glass-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Flame className="w-5 h-5 text-primary" />
          <h3 className="font-display font-semibold text-foreground">주간 칼로리 섭취</h3>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setWeekOffset((p) => p - 1)} className="text-xs px-2 py-1 rounded-lg bg-secondary text-muted-foreground hover:text-foreground transition-colors">◀</button>
          <span className="text-xs text-muted-foreground">{weekLabel}</span>
          <button onClick={() => setWeekOffset((p) => Math.min(p + 1, 0))} disabled={weekOffset >= 0}
            className="text-xs px-2 py-1 rounded-lg bg-secondary text-muted-foreground hover:text-foreground transition-colors disabled:opacity-30">▶</button>
        </div>
      </div>

      <div className="flex gap-4 text-sm">
        <div>
          <span className="text-muted-foreground">주간 총합: </span>
          <span className="font-bold text-primary">{totalWeek.toLocaleString()} kcal</span>
        </div>
        <div>
          <span className="text-muted-foreground">일 평균: </span>
          <span className="font-bold text-foreground">{avgDaily.toLocaleString()} kcal</span>
        </div>
      </div>

      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 15%, 18%)" />
            <XAxis dataKey="day" stroke="hsl(220, 10%, 55%)" fontSize={12} />
            <YAxis stroke="hsl(220, 10%, 55%)" fontSize={12} />
            <Tooltip
              contentStyle={{ backgroundColor: "hsl(220, 18%, 10%)", border: "1px solid hsl(220, 15%, 18%)", borderRadius: "0.75rem", color: "hsl(0, 0%, 95%)", fontSize: "13px" }}
              formatter={(value: number) => [`${value} kcal`, "칼로리"]}
            />
            <Bar dataKey="calories" fill="hsl(82, 85%, 55%)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* AI Weekly Summary */}
      <div className="pt-2 border-t border-border/50">
        {!aiSummary && !aiLoading && (
          <button onClick={fetchAiSummary}
            className="w-full py-2.5 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 transition-colors flex items-center justify-center gap-2 text-sm font-medium">
            <Sparkles className="w-4 h-4" /> AI 주간 종합 리포트 받기
          </button>
        )}
        {aiLoading && (
          <div className="flex items-center justify-center gap-2 py-3 text-muted-foreground text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> AI 분석 중...
          </div>
        )}
        {aiSummary && (
          <div className="p-4 rounded-xl bg-primary/5 border border-primary/10">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">AI 주간 종합 리포트</span>
            </div>
            <p className="text-sm text-foreground/80 whitespace-pre-line leading-relaxed">{aiSummary}</p>
            <button onClick={() => { setAiSummary(""); fetchAiSummary(); }}
              className="mt-2 text-xs text-primary hover:underline">다시 분석</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default WeeklyCalorieChart;
