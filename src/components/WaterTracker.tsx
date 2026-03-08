import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Droplets, Plus, Minus } from "lucide-react";
import { toast } from "sonner";

const GLASS_ML = 250;

const WaterTracker = () => {
  const { user } = useAuth();
  const [todayMl, setTodayMl] = useState(0);
  const [recommendedMl, setRecommendedMl] = useState(2000);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;

      // Fetch today's water intake
      const { data: waterLog } = await supabase
        .from("water_logs")
        .select("amount_ml")
        .eq("user_id", user.id)
        .eq("log_date", today)
        .maybeSingle();
      if (waterLog) setTodayMl(waterLog.amount_ml);

      // Fetch latest weight for recommendation
      const { data: body } = await supabase
        .from("body_compositions")
        .select("weight")
        .eq("user_id", user.id)
        .order("measurement_date", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (body?.weight) {
        setRecommendedMl(Math.round(Number(body.weight) * 33));
      }

      setLoading(false);
    };
    fetchData();
  }, [user]);

  const updateWater = async (delta: number) => {
    if (!user) return;
    const newAmount = Math.max(0, todayMl + delta);
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;

    const { error } = await supabase
      .from("water_logs")
      .upsert(
        { user_id: user.id, log_date: today, amount_ml: newAmount },
        { onConflict: "user_id,log_date" }
      );

    if (error) {
      toast.error("물 기록 저장 실패");
      return;
    }
    setTodayMl(newAmount);
  };

  if (loading) return null;

  const pct = Math.min(Math.round((todayMl / recommendedMl) * 100), 100);
  const glasses = Math.round(todayMl / GLASS_ML);

  return (
    <div className="glass-card p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Droplets className="w-5 h-5 text-[hsl(199,89%,48%)]" />
          <h3 className="font-display font-semibold text-foreground">물 섭취</h3>
        </div>
        <span className="text-xs text-muted-foreground">
          목표 {(recommendedMl / 1000).toFixed(1)}L
        </span>
      </div>

      <div className="flex items-center gap-4">
        <button
          onClick={() => updateWater(-GLASS_ML)}
          disabled={todayMl <= 0}
          className="w-10 h-10 rounded-full bg-secondary border border-border flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-30 transition-all"
        >
          <Minus className="w-4 h-4" />
        </button>

        <div className="flex-1">
          <div className="flex items-end justify-center gap-1 mb-2">
            <span className="text-3xl font-bold text-foreground">{glasses}</span>
            <span className="text-sm text-muted-foreground pb-1">잔</span>
            <span className="text-xs text-muted-foreground pb-1 ml-1">({todayMl}ml)</span>
          </div>
          <div className="relative h-3 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-[hsl(199,89%,48%)] transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="text-right text-xs text-muted-foreground mt-1">{pct}%</div>
        </div>

        <button
          onClick={() => updateWater(GLASS_ML)}
          className="w-10 h-10 rounded-full bg-[hsl(199,89%,48%)]/10 border border-[hsl(199,89%,48%)]/30 flex items-center justify-center text-[hsl(199,89%,48%)] hover:bg-[hsl(199,89%,48%)]/20 transition-all"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default WaterTracker;
