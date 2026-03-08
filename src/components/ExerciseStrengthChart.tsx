import { useState, useEffect, useMemo } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { TrendingUp, Target, ChevronRight } from "lucide-react";
import { getMuscleGroup, GROUP_COLORS, DISPLAY_GROUPS, GROUP_EMOJI } from "@/lib/muscleGroups";

interface ChartData { date: string; maxWeight: number; }
interface ExerciseGrowth { name: string; group: string; growth: number; first: number; last: number; }

const ExerciseStrengthChart = ({ userId }: { userId: string }) => {
  const [allExerciseData, setAllExerciseData] = useState<Map<string, ChartData[]>>(new Map());
  const [loading, setLoading] = useState(true);
  const [selectedGroup, setSelectedGroup] = useState<string>("전체");
  const [selectedExercise, setSelectedExercise] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      const { data: logs } = await supabase
        .from("workout_logs").select("id, log_date")
        .eq("user_id", userId).order("log_date", { ascending: true });
      if (!logs?.length) { setLoading(false); return; }

      const logIds = logs.map((l: any) => l.id);
      const { data: sets } = await supabase
        .from("workout_sets").select("exercise_name, workout_log_id, weight")
        .in("workout_log_id", logIds);
      if (!sets) { setLoading(false); return; }

      const logDateMap = new Map(logs.map((l: any) => [l.id, l.log_date]));
      const names = [...new Set(sets.map((s: any) => s.exercise_name as string))];

      const allData = new Map<string, ChartData[]>();
      names.forEach((name) => {
        const dateMax = new Map<string, number>();
        sets.filter((s: any) => s.exercise_name === name).forEach((s: any) => {
          const date = logDateMap.get(s.workout_log_id);
          if (date) dateMax.set(date, Math.max(dateMax.get(date) || 0, Number(s.weight)));
        });
        allData.set(name, Array.from(dateMax.entries())
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([date, maxWeight]) => ({ date: date.slice(5), maxWeight })));
      });
      setAllExerciseData(allData);
      setLoading(false);
    };
    fetchData();
  }, [userId]);

  // 운동별 성장률 계산
  const exerciseGrowths = useMemo<ExerciseGrowth[]>(() => {
    const result: ExerciseGrowth[] = [];
    allExerciseData.forEach((data, name) => {
      if (data.length >= 2) {
        const first = data[0].maxWeight;
        const last = data[data.length - 1].maxWeight;
        if (first > 0) {
          result.push({ name, group: getMuscleGroup(name), growth: ((last - first) / first) * 100, first, last });
        }
      }
    });
    return result.sort((a, b) => b.growth - a.growth);
  }, [allExerciseData]);

  // 근육군별 평균 성장률
  const groupStats = useMemo(() => {
    const map = new Map<string, { growths: number[]; count: number }>();
    DISPLAY_GROUPS.forEach((g) => map.set(g, { growths: [], count: 0 }));
    allExerciseData.forEach((_, name) => {
      const g = getMuscleGroup(name);
      if (map.has(g)) map.get(g)!.count++;
    });
    exerciseGrowths.forEach(({ group, growth }) => {
      if (map.has(group)) map.get(group)!.growths.push(growth);
    });
    return DISPLAY_GROUPS.map((g) => {
      const s = map.get(g)!;
      const avg = s.growths.length ? s.growths.reduce((a, b) => a + b, 0) / s.growths.length : 0;
      return { group: g, avgGrowth: avg, exerciseCount: s.count };
    });
  }, [exerciseGrowths, allExerciseData]);

  // 레이더 차트용 데이터 (0~100 스케일)
  const radarData = useMemo(() => {
    return groupStats.map(({ group, avgGrowth }) => ({
      group,
      value: Math.max(0, Math.min(100, 50 + avgGrowth)), // 0% 성장 = 50점 기준
    }));
  }, [groupStats]);

  // 현재 탭에 맞는 운동 목록
  const filteredExercises = useMemo(() => {
    if (selectedGroup === "전체") return exerciseGrowths;
    return exerciseGrowths.filter((e) => e.group === selectedGroup);
  }, [exerciseGrowths, selectedGroup]);

  const chartData = selectedExercise && allExerciseData.has(selectedExercise)
    ? allExerciseData.get(selectedExercise)!
    : [];

  if (loading) return <div className="glass-card p-6 text-center text-muted-foreground">로딩 중...</div>;
  if (allExerciseData.size === 0) return (
    <div className="glass-card p-8 text-center">
      <p className="text-muted-foreground text-sm">운동 기록이 없습니다.<br/>일지를 기록하면 근육군별 성장 그래프가 표시됩니다.</p>
    </div>
  );

  // 성장률 최대값 (바 스케일용)
  const maxAbsGrowth = Math.max(...groupStats.map((g) => Math.abs(g.avgGrowth)), 1);

  return (
    <div className="space-y-4">
      {/* 근육군별 성장률 바 차트 */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-primary" />
          <h3 className="font-display font-semibold text-foreground">부위별 성장률</h3>
          <span className="text-xs text-muted-foreground ml-auto">운동 기록 전체 기간</span>
        </div>
        <div className="space-y-3">
          {groupStats
            .filter((g) => g.exerciseCount > 0)
            .sort((a, b) => b.avgGrowth - a.avgGrowth)
            .map(({ group, avgGrowth, exerciseCount }) => {
              const color = GROUP_COLORS[group] || "#9CA3AF";
              const barPct = Math.min(100, (Math.abs(avgGrowth) / maxAbsGrowth) * 100);
              const isPositive = avgGrowth >= 0;
              return (
                <button
                  key={group}
                  onClick={() => { setSelectedGroup(selectedGroup === group ? "전체" : group); setSelectedExercise(null); }}
                  className={`w-full text-left p-3 rounded-xl border transition-all ${selectedGroup === group ? "border-primary/50 bg-primary/5" : "border-border/50 hover:border-primary/30 bg-secondary/20"}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-base">{GROUP_EMOJI[group]}</span>
                      <span className="text-sm font-semibold text-foreground">{group}</span>
                      <span className="text-[10px] text-muted-foreground">{exerciseCount}종목</span>
                    </div>
                    <span
                      className={`text-sm font-bold px-2 py-0.5 rounded-full`}
                      style={{ backgroundColor: color + "22", color }}
                    >
                      {isPositive ? "+" : ""}{avgGrowth.toFixed(1)}%
                    </span>
                  </div>
                  {/* 성장률 바 */}
                  <div className="h-2 rounded-full bg-secondary overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${barPct}%`,
                        backgroundColor: color,
                        opacity: isPositive ? 1 : 0.5,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          {groupStats.every((g) => g.exerciseCount === 0) && (
            <p className="text-sm text-muted-foreground text-center py-4">운동 기록이 없습니다</p>
          )}
        </div>
      </div>

      {/* 레이더 차트 (밸런스) */}
      {radarData.some((d) => d.value !== 50) && (
        <div className="glass-card p-5">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="w-5 h-5 text-primary" />
            <h3 className="font-display font-semibold text-foreground">근육군 밸런스</h3>
          </div>
          <p className="text-xs text-muted-foreground mb-3">부위별 훈련 강도 분포</p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="hsl(220, 15%, 20%)" />
                <PolarAngleAxis dataKey="group" tick={{ fill: "hsl(220, 10%, 65%)", fontSize: 12 }} />
                <Radar dataKey="value" stroke="hsl(82, 85%, 55%)" fill="hsl(82, 85%, 55%)" fillOpacity={0.25} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 운동별 상세 목록 */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Target className="w-5 h-5 text-primary" />
          <h3 className="font-display font-semibold text-foreground">운동별 중량 성장</h3>
          <span className="text-xs text-muted-foreground ml-1">— 부위를 눌러 필터</span>
        </div>

        {/* 탭 */}
        <div className="flex gap-1.5 flex-wrap mb-4">
          {["전체", ...DISPLAY_GROUPS].map((g) => (
            <button
              key={g}
              onClick={() => { setSelectedGroup(g); setSelectedExercise(null); }}
              className={`text-xs px-3 py-1.5 rounded-full border transition-all font-medium ${
                selectedGroup === g
                  ? "text-white border-transparent"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
              style={selectedGroup === g
                ? { backgroundColor: g === "전체" ? "hsl(82, 85%, 45%)" : GROUP_COLORS[g] }
                : {}}
            >
              {g === "전체" ? "전체" : `${GROUP_EMOJI[g]} ${g}`}
            </button>
          ))}
        </div>

        {/* 운동 목록 */}
        {filteredExercises.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            {selectedGroup} 부위의 운동 기록이 없습니다
          </p>
        ) : (
          <div className="space-y-1.5 max-h-64 overflow-y-auto">
            {filteredExercises.map((ex) => (
              <button
                key={ex.name}
                onClick={() => setSelectedExercise(selectedExercise === ex.name ? null : ex.name)}
                className={`w-full flex items-center justify-between p-2.5 rounded-lg border transition-all ${
                  selectedExercise === ex.name
                    ? "border-primary/50 bg-primary/5"
                    : "border-border/50 hover:border-primary/30 bg-secondary/30"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: GROUP_COLORS[ex.group] || "#9CA3AF" }}
                  />
                  <span className="text-sm text-foreground truncate">{ex.name}</span>
                  <span className="text-[10px] text-muted-foreground flex-shrink-0 hidden sm:block">{ex.group}</span>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <div className="text-right">
                    <span className={`text-xs font-bold ${ex.growth >= 0 ? "text-primary" : "text-destructive"}`}>
                      {ex.growth >= 0 ? "+" : ""}{ex.growth.toFixed(0)}%
                    </span>
                    <div className="text-[10px] text-muted-foreground">{ex.first}→{ex.last}kg</div>
                  </div>
                  <ChevronRight className={`w-3 h-3 text-muted-foreground transition-transform ${selectedExercise === ex.name ? "rotate-90" : ""}`} />
                </div>
              </button>
            ))}
          </div>
        )}

        {/* 선택된 운동 라인 차트 */}
        {selectedExercise && chartData.length > 0 && (
          <div className="mt-4 pt-4 border-t border-border animate-in fade-in slide-in-from-top-2 duration-200">
            <p className="text-xs font-semibold text-foreground mb-2">{selectedExercise} 중량 추이</p>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 15%, 18%)" />
                  <XAxis dataKey="date" stroke="hsl(220, 10%, 55%)" fontSize={11} />
                  <YAxis stroke="hsl(220, 10%, 55%)" fontSize={11} unit="kg" />
                  <Tooltip
                    contentStyle={{ backgroundColor: "hsl(220, 18%, 10%)", border: "1px solid hsl(220, 15%, 18%)", borderRadius: "0.75rem", fontSize: "12px", color: "hsl(0, 0%, 95%)" }}
                    formatter={(v: number) => [`${v}kg`, "최대중량"]}
                  />
                  <Line
                    type="monotone" dataKey="maxWeight"
                    stroke={GROUP_COLORS[getMuscleGroup(selectedExercise)] || "hsl(82, 85%, 55%)"}
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: GROUP_COLORS[getMuscleGroup(selectedExercise)] || "hsl(82, 85%, 55%)" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExerciseStrengthChart;
