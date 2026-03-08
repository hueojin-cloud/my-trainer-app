import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Activity } from "lucide-react";
import { getMuscleGroup, GROUP_COLORS, DISPLAY_GROUPS, GROUP_EMOJI } from "@/lib/muscleGroups";

interface GroupVolume {
  group: string;
  volume: number;    // sets × reps × weight
  sets: number;
  exercises: string[];
}

const MuscleHeatmap = ({ userId }: { userId: string }) => {
  const [groupVolumes, setGroupVolumes] = useState<GroupVolume[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<"week" | "month">("week");

  useEffect(() => {
    const fetchVolume = async () => {
      setLoading(true);
      const now = new Date();
      const daysBack = period === "week" ? 7 : 30;
      const from = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000);
      const fromStr = from.toISOString().slice(0, 10);

      const { data: logs } = await supabase
        .from("workout_logs").select("id")
        .eq("user_id", userId)
        .gte("log_date", fromStr);

      if (!logs?.length) {
        setGroupVolumes(DISPLAY_GROUPS.map((g) => ({ group: g, volume: 0, sets: 0, exercises: [] })));
        setLoading(false);
        return;
      }

      const logIds = logs.map((l: any) => l.id);
      const { data: sets } = await supabase
        .from("workout_sets").select("exercise_name, reps, weight")
        .in("workout_log_id", logIds);

      // 운동방법 DB에서 target_muscle 가져오기 (그룹 오버라이드 인식)
      const { data: exerciseGuide } = await supabase.from("exercises").select("name, target_muscle");
      const guideMap = new Map<string, string>(
        (exerciseGuide || []).map((e: any) => [e.name, e.target_muscle || ""])
      );

      const volumeMap = new Map<string, GroupVolume>();
      DISPLAY_GROUPS.forEach((g) => volumeMap.set(g, { group: g, volume: 0, sets: 0, exercises: [] }));

      (sets || []).forEach((s: any) => {
        const w = Number(s.weight) || 0;
        const r = Number(s.reps) || 0;
        if (w <= 0) return; // 유산소 제외
        const targetMuscle = guideMap.get(s.exercise_name);
        const group = getMuscleGroup(s.exercise_name, targetMuscle);
        if (!volumeMap.has(group)) return;
        const entry = volumeMap.get(group)!;
        entry.volume += w * r;
        entry.sets += 1;
        if (!entry.exercises.includes(s.exercise_name)) entry.exercises.push(s.exercise_name);
      });

      setGroupVolumes(Array.from(volumeMap.values()));
      setLoading(false);
    };
    fetchVolume();
  }, [userId, period]);

  const maxVolume = Math.max(...groupVolumes.map((g) => g.volume), 1);

  // 강도 레벨 (0~4)
  const getIntensity = (volume: number): number => {
    if (volume === 0) return 0;
    const ratio = volume / maxVolume;
    if (ratio < 0.2) return 1;
    if (ratio < 0.45) return 2;
    if (ratio < 0.7) return 3;
    return 4;
  };

  const intensityLabels = ["미훈련", "가벼움", "보통", "강함", "최고"];

  if (loading) return <div className="glass-card p-5 text-center text-muted-foreground text-sm">로딩 중...</div>;

  return (
    <div className="glass-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-primary" />
          <h3 className="font-display font-semibold text-foreground">부위별 운동량</h3>
        </div>
        <div className="flex gap-1 p-0.5 bg-secondary rounded-lg">
          {(["week", "month"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`text-xs px-2.5 py-1 rounded-md transition-all ${period === p ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
            >
              {p === "week" ? "7일" : "30일"}
            </button>
          ))}
        </div>
      </div>

      {/* 히트맵 그리드 */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        {groupVolumes.map(({ group, volume, sets, exercises }) => {
          const intensity = getIntensity(volume);
          const color = GROUP_COLORS[group] || "#9CA3AF";
          const opacity = intensity === 0 ? 0.08 : 0.15 + intensity * 0.18;
          return (
            <div
              key={group}
              className="relative rounded-xl p-3 border transition-all"
              style={{
                backgroundColor: `${color}${Math.round(opacity * 255).toString(16).padStart(2, "0")}`,
                borderColor: intensity > 0 ? `${color}40` : "hsl(220, 15%, 18%)",
              }}
            >
              <div className="text-xl mb-1">{GROUP_EMOJI[group]}</div>
              <div className="text-xs font-bold text-foreground">{group}</div>
              {intensity > 0 ? (
                <>
                  <div className="text-[10px] text-muted-foreground mt-0.5">{sets}세트</div>
                  <div className="text-[10px] text-muted-foreground">{exercises.length}종목</div>
                  {/* 강도 바 */}
                  <div className="mt-2 flex gap-0.5">
                    {[1, 2, 3, 4].map((lvl) => (
                      <div
                        key={lvl}
                        className="flex-1 h-1.5 rounded-full"
                        style={{ backgroundColor: lvl <= intensity ? color : "hsl(220, 15%, 20%)" }}
                      />
                    ))}
                  </div>
                  <div className="text-[9px] mt-0.5 font-medium" style={{ color }}>
                    {intensityLabels[intensity]}
                  </div>
                </>
              ) : (
                <div className="text-[10px] text-muted-foreground mt-1">기록 없음</div>
              )}
            </div>
          );
        })}
      </div>

      {/* 훈련 안된 부위 경고 */}
      {groupVolumes.some((g) => g.volume === 0) && (
        <div className="rounded-lg bg-yellow-500/10 border border-yellow-500/20 p-3">
          <p className="text-xs text-yellow-600 dark:text-yellow-400 font-medium">
            💡 {groupVolumes.filter((g) => g.volume === 0).map((g) => g.group).join(", ")} 부위 훈련이 부족합니다. 균형 잡힌 루틴을 추천받아 보세요!
          </p>
        </div>
      )}
    </div>
  );
};

export default MuscleHeatmap;
