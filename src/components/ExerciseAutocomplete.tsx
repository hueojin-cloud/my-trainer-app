import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getMuscleGroup, GROUP_COLORS } from "@/lib/muscleGroups";
import { Search } from "lucide-react";

interface ExerciseItem {
  name: string;
  targetMuscle?: string;
}

interface Props {
  value: string;
  onChange: (val: string) => void;
  userId?: string;
  placeholder?: string;
}

const ExerciseAutocomplete = ({ value, onChange, userId, placeholder = "운동 이름" }: Props) => {
  const [suggestions, setSuggestions] = useState<ExerciseItem[]>([]);
  const [allExercises, setAllExercises] = useState<ExerciseItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchNames = async () => {
      // 운동 방법 목록 (이름 + 타겟 근육 포함)
      const { data: exercises } = await supabase.from("exercises").select("name, target_muscle");
      const guideItems: ExerciseItem[] = (exercises || []).map((e: any) => ({
        name: e.name,
        targetMuscle: e.target_muscle || "",
      }));

      // 과거 운동 기록에서 이름 추출
      let historyItems: ExerciseItem[] = [];
      if (userId) {
        const { data: logs } = await supabase.from("workout_logs").select("id").eq("user_id", userId);
        if (logs && logs.length > 0) {
          const { data: sets } = await supabase
            .from("workout_sets").select("exercise_name")
            .in("workout_log_id", logs.map((l: any) => l.id));
          if (sets) {
            const historyNames = [...new Set(sets.map((s: any) => s.exercise_name as string))];
            const guideNames = new Set(guideItems.map((g) => g.name));
            historyItems = historyNames
              .filter((n) => !guideNames.has(n))
              .map((n) => ({ name: n }));
          }
        }
      }

      const combined = [...guideItems, ...historyItems];
      // 중복 제거 (이름 기준)
      const seen = new Set<string>();
      const deduped = combined.filter((e) => {
        if (seen.has(e.name)) return false;
        seen.add(e.name);
        return true;
      });
      setAllExercises(deduped.sort((a, b) => a.name.localeCompare(b.name)));
    };
    fetchNames();
  }, [userId]);

  useEffect(() => {
    if (!showSuggestions) { setSuggestions([]); return; }
    if (!value.trim()) {
      // 빈 입력 시 전체 목록 표시 (최대 50개)
      setSuggestions(allExercises.slice(0, 50));
    } else {
      const q = value.toLowerCase();
      const matched = allExercises.filter((e) => e.name.toLowerCase().includes(q)).slice(0, 15);
      setSuggestions(matched);
    }
  }, [value, allExercises, showSuggestions]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setShowSuggestions(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div ref={ref} className="relative flex-1">
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
        <input
          type="text"
          value={value}
          onChange={(e) => { onChange(e.target.value); setShowSuggestions(true); }}
          onFocus={() => setShowSuggestions(true)}
          placeholder={placeholder}
          className="w-full pl-8 pr-3 py-2 rounded-lg bg-card border border-border text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </div>
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-card border border-border rounded-lg shadow-xl max-h-56 overflow-y-auto">
          {!value.trim() && (
            <div className="px-3 py-1.5 border-b border-border/50">
              <span className="text-[10px] text-muted-foreground">전체 운동 목록 ({allExercises.length}개) — 스크롤해서 찾기</span>
            </div>
          )}
          {suggestions.map((item) => {
            const group = getMuscleGroup(item.name, item.targetMuscle);
            const color = GROUP_COLORS[group] || "#9CA3AF";
            return (
              <button
                key={item.name}
                onClick={() => { onChange(item.name); setShowSuggestions(false); }}
                className="w-full flex items-center justify-between px-3 py-2 text-sm text-foreground hover:bg-secondary/50 transition-colors first:rounded-t-lg last:rounded-b-lg"
              >
                <span className="truncate">{item.name}</span>
                <span
                  className="ml-2 text-[10px] px-1.5 py-0.5 rounded-full flex-shrink-0 font-medium"
                  style={{ backgroundColor: color + "22", color }}
                >
                  {group}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ExerciseAutocomplete;
