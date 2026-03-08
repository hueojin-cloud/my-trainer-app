import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import Layout from "@/components/Layout";
import BodyStatsChart from "@/components/BodyStatsChart";
import ExerciseStrengthChart from "@/components/ExerciseStrengthChart";
import WeeklyCalorieChart from "@/components/WeeklyCalorieChart";
import MuscleHeatmap from "@/components/MuscleHeatmap";
import WorkoutRoutineRecommendation from "@/components/WorkoutRoutineRecommendation";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { ArrowUp, ArrowDown, FileText } from "lucide-react";
import { BodyStats } from "@/types/fitness";

const Report = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [bodyStats, setBodyStats] = useState<BodyStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      const userId = id === "me" ? user.id : id;

      const { data: prof } = await supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle();
      setProfile(prof);

      const { data: comps } = await supabase
        .from("body_compositions")
        .select("*")
        .eq("user_id", userId)
        .order("measurement_date", { ascending: true });

      if (comps) {
        setBodyStats(comps.map((c: any) => ({
          date: c.measurement_date,
          weight: Number(c.weight) || 0,
          muscleMass: Number(c.skeletal_muscle_mass) || 0,
          bodyFat: Number(c.body_fat) || 0,
          benchPress: Number(c.bench_press) || 0,
          squat: Number(c.squat) || 0,
          deadlift: Number(c.deadlift) || 0,
          bmr: Number(c.bmr) || 0,
        })));
      }
      setLoading(false);
    };
    fetchData();
  }, [user, id]);

  if (loading) return <Layout><div className="text-center text-muted-foreground py-12">로딩 중...</div></Layout>;

  const userId = id === "me" ? user?.id : id;
  const displayName = profile?.name || "회원";
  const recentStats = bodyStats.slice(-2);
  const hasData = recentStats.length >= 2;
  const first = hasData ? recentStats[0] : null;
  const last = hasData ? recentStats[recentStats.length - 1] : null;

  const changes = hasData && first && last ? [
    { label: "체중", value: (last.weight - first.weight).toFixed(1), unit: "kg", good: last.weight <= first.weight },
    { label: "근육량", value: (last.muscleMass - first.muscleMass).toFixed(1), unit: "kg", good: last.muscleMass >= first.muscleMass },
    { label: "체지방", value: (last.bodyFat - first.bodyFat).toFixed(1), unit: "%", good: last.bodyFat <= first.bodyFat },
  ] : [];

  return (
    <Layout>
      <div className="mb-8 flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
          <FileText className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">{displayName}님 리포트</h1>
          <p className="text-muted-foreground text-sm">
            {hasData ? `${first!.date} ~ ${last!.date} (2주 리포트)` : "데이터를 기록해주세요"}
          </p>
        </div>
      </div>

      {hasData && (
        <div className="grid grid-cols-3 gap-4 mb-8">
          {changes.map((c) => (
            <div key={c.label} className="glass-card p-5 animate-fade-in">
              <p className="text-sm text-muted-foreground mb-2">{c.label}</p>
              <div className="flex items-center gap-2">
                <span className={`text-2xl font-display font-bold ${c.good ? "text-primary" : "text-destructive"}`}>
                  {Number(c.value) >= 0 ? "+" : ""}{c.value}{c.unit}
                </span>
                {c.good ? <ArrowUp className="w-5 h-5 text-primary" /> : <ArrowDown className="w-5 h-5 text-destructive" />}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-6">
        {/* 부위별 운동량 히트맵 */}
        {userId && <MuscleHeatmap userId={userId} />}

        {/* 체성분 변화 그래프 */}
        {bodyStats.length > 0 && <BodyStatsChart data={bodyStats} type="composition" />}

        {/* 체성분 데이터 표 */}
        {bodyStats.length > 0 && (
          <div className="glass-card p-6">
            <h3 className="font-display font-semibold text-foreground mb-4">체성분 기록 표</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 px-3 text-muted-foreground font-medium">날짜</th>
                    <th className="text-right py-2 px-3 text-muted-foreground font-medium">체중(kg)</th>
                    <th className="text-right py-2 px-3 text-muted-foreground font-medium">골격근량(kg)</th>
                    <th className="text-right py-2 px-3 text-muted-foreground font-medium">체지방량(kg)</th>
                    <th className="text-right py-2 px-3 text-muted-foreground font-medium">체지방률(%)</th>
                    <th className="text-right py-2 px-3 text-muted-foreground font-medium">BMR(kcal)</th>
                  </tr>
                </thead>
                <tbody>
                  {bodyStats.map((s, i) => {
                    const fatMass = s.weight && s.bodyFat ? ((s.weight * s.bodyFat) / 100).toFixed(1) : "-";
                    return (
                      <tr key={i} className="border-b border-border/50 hover:bg-secondary/30">
                        <td className="py-2 px-3 text-foreground">{s.date}</td>
                        <td className="py-2 px-3 text-right text-foreground">{s.weight || "-"}</td>
                        <td className="py-2 px-3 text-right text-foreground">{s.muscleMass || "-"}</td>
                        <td className="py-2 px-3 text-right text-foreground">{fatMass}</td>
                        <td className="py-2 px-3 text-right text-foreground">{s.bodyFat || "-"}</td>
                        <td className="py-2 px-3 text-right text-foreground">{(s as any).bmr || "-"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 주간 칼로리 그래프 */}
        {userId && <WeeklyCalorieChart userId={userId} />}

        {/* 근육군별 성장 그래프 */}
        {userId && <ExerciseStrengthChart userId={userId} />}

        {/* AI 맞춤 운동 루틴 추천 */}
        {userId && <WorkoutRoutineRecommendation userId={userId} />}

        {!hasData && bodyStats.length === 0 && (
          <div className="glass-card p-12 text-center">
            <p className="text-muted-foreground">체성분 데이터가 부족합니다. 설정에서 최소 2회 이상 기록해주세요.</p>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Report;
