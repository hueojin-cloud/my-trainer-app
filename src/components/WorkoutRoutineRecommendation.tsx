import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dumbbell, Sparkles, Loader2 } from "lucide-react";

interface RoutineExercise {
  name: string;
  sets: number;
  reps: string;
  note?: string;
}

interface RoutineDay {
  day: string;
  focus: string;
  exercises: RoutineExercise[];
}

interface RoutineResult {
  level: string;
  frequency: string;
  days: RoutineDay[];
  advice: string;
}

const WorkoutRoutineRecommendation = ({ userId }: { userId: string }) => {
  const [routine, setRoutine] = useState<RoutineResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generateRoutine = async () => {
    setLoading(true);
    setError("");
    try {
      const { data, error: fnError } = await supabase.functions.invoke("generate-routine", {
        body: { userId },
      });
      if (fnError) throw fnError;
      if (data?.error) throw new Error(data.error);
      setRoutine(data);
    } catch (e: any) {
      setError("루틴 생성에 실패했습니다. 다시 시도해주세요.");
      console.error(e);
    }
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      {!routine && !loading && (
        <div className="glass-card p-8 text-center space-y-4">
          <Sparkles className="w-10 h-10 text-primary mx-auto" />
          <div>
            <h3 className="font-display font-semibold text-foreground text-lg">AI 맞춤 루틴 추천</h3>
            <p className="text-sm text-muted-foreground mt-1">
              최근 운동 기록을 분석하여 맞춤 루틴을 생성합니다
            </p>
          </div>
          <button
            onClick={generateRoutine}
            className="px-6 py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors flex items-center gap-2 mx-auto"
          >
            <Sparkles className="w-4 h-4" /> 루틴 추천 받기
          </button>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      )}

      {loading && (
        <div className="glass-card p-12 text-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">운동 기록을 분석하고 루틴을 생성 중...</p>
        </div>
      )}

      {routine && (
        <div className="space-y-4">
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                <h3 className="font-display font-semibold text-foreground">AI 맞춤 루틴</h3>
              </div>
              <button onClick={generateRoutine}
                className="text-xs px-3 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors">
                다시 추천
              </button>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-lg bg-primary/5 border border-primary/10 mb-1">
              <span className="text-xs px-2 py-1 rounded-full bg-primary/10 text-primary font-medium">{routine.level}</span>
              <span className="text-sm text-foreground font-medium">{routine.frequency}</span>
            </div>
          </div>

          {routine.days.map((day) => (
            <div key={day.day} className="glass-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <Dumbbell className="w-4 h-4 text-primary" />
                <span className="font-semibold text-foreground">{day.day}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">{day.focus}</span>
              </div>
              <div className="space-y-2">
                {day.exercises.map((ex, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
                    <div className="flex-1">
                      <span className="text-sm font-medium text-foreground">{ex.name}</span>
                      {ex.note && <p className="text-xs text-muted-foreground mt-0.5">{ex.note}</p>}
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0 ml-3">
                      {ex.sets}세트 × {ex.reps}회
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {routine.advice && (
            <div className="glass-card p-4 bg-primary/5 border-primary/10">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold text-foreground">트레이너 조언</span>
              </div>
              <p className="text-sm text-foreground/80 leading-relaxed">{routine.advice}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default WorkoutRoutineRecommendation;
