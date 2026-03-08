import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Trash2, Save, Dumbbell, Camera, X, RotateCcw, Timer } from "lucide-react";
import ExerciseAutocomplete from "./ExerciseAutocomplete";
import { useGamification } from "@/hooks/useGamification";

interface SetInput { reps: string; weight: string; }
interface ExerciseInput { name: string; sets: SetInput[]; }
interface CardioInput { name: string; duration: string; }

const CARDIO_OPTIONS = ["런닝머신", "천국의 계단", "싸이클"];

const DRAFT_KEY = "workout_log_draft";

interface DraftData {
  exercises: ExerciseInput[];
  cardio: CardioInput[];
  notes: string;
  logDate: string;
  savedAt: number;
}

const WorkoutLogInput = ({ onSaved, targetUserId }: { onSaved?: () => void; targetUserId?: string }) => {
  const { user } = useAuth();
  const { recordWorkoutAttendance } = useGamification();
  const [exercises, setExercises] = useState<ExerciseInput[]>([{ name: "", sets: [{ reps: "", weight: "" }] }]);
  const [cardio, setCardio] = useState<CardioInput[]>([]);
  const [notes, setNotes] = useState("");
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [mediaPreviews, setMediaPreviews] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  const [logDate, setLogDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
  });
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const userId = targetUserId || user?.id;
  const draftKey = `${DRAFT_KEY}_${userId || "anon"}`;

  // Load draft on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const draft: DraftData = JSON.parse(raw);
        if (Date.now() - draft.savedAt < 24 * 60 * 60 * 1000) {
          const hasContent = draft.exercises.some(e => e.name.trim() || e.sets.some(s => s.reps || s.weight)) || (draft.cardio && draft.cardio.some(c => c.name && c.duration));
          if (hasContent) {
            setHasDraft(true);
          }
        } else {
          localStorage.removeItem(draftKey);
        }
      }
    } catch {}
  }, [draftKey]);

  // Auto-save draft on changes
  useEffect(() => {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      const hasContent = exercises.some(e => e.name.trim() || e.sets.some(s => s.reps || s.weight)) || notes.trim() || cardio.some(c => c.name && c.duration);
      if (hasContent) {
        const draft: DraftData = { exercises, cardio, notes, logDate, savedAt: Date.now() };
        localStorage.setItem(draftKey, JSON.stringify(draft));
      }
    }, 1000);
    return () => { if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current); };
  }, [exercises, cardio, notes, logDate, draftKey]);

  const restoreDraft = () => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const draft: DraftData = JSON.parse(raw);
        setExercises(draft.exercises);
        setCardio(draft.cardio || []);
        setNotes(draft.notes);
        setLogDate(draft.logDate);
        setHasDraft(false);
        toast.success("임시저장된 내용을 복원했습니다");
      }
    } catch {
      toast.error("복원 실패");
    }
  };

  const dismissDraft = () => {
    localStorage.removeItem(draftKey);
    setHasDraft(false);
  };

  const clearDraft = () => {
    localStorage.removeItem(draftKey);
  };

  const addExercise = () => setExercises([...exercises, { name: "", sets: [{ reps: "", weight: "" }] }]);
  const removeExercise = (idx: number) => setExercises(exercises.filter((_, i) => i !== idx));
  const updateExercise = (idx: number, name: string) => { const copy = [...exercises]; copy[idx].name = name; setExercises(copy); };
  const addSet = (exIdx: number) => { const copy = [...exercises]; copy[exIdx].sets.push({ reps: "", weight: "" }); setExercises(copy); };
  const removeSet = (exIdx: number, setIdx: number) => { const copy = [...exercises]; copy[exIdx].sets = copy[exIdx].sets.filter((_, i) => i !== setIdx); setExercises(copy); };
  const updateSet = (exIdx: number, setIdx: number, field: "reps" | "weight", value: string) => { const copy = [...exercises]; copy[exIdx].sets[setIdx][field] = value; setExercises(copy); };

  // Cardio handlers
  const addCardio = () => setCardio([...cardio, { name: CARDIO_OPTIONS[0], duration: "" }]);
  const removeCardio = (idx: number) => setCardio(cardio.filter((_, i) => i !== idx));
  const updateCardio = (idx: number, field: "name" | "duration", value: string) => {
    const copy = [...cardio]; copy[idx][field] = value; setCardio(copy);
  };

  const handleMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setMediaFiles((prev) => [...prev, ...files]);
    setMediaPreviews((prev) => [...prev, ...files.map((f) => URL.createObjectURL(f))]);
  };
  const removeMedia = (idx: number) => {
    setMediaFiles((prev) => prev.filter((_, i) => i !== idx));
    setMediaPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    if (!userId) return;
    const validExercises = exercises.filter((e) => e.name.trim());
    const validCardio = cardio.filter((c) => c.name && c.duration);
    if (validExercises.length === 0 && validCardio.length === 0) { toast.error("최소 1개 운동을 입력해주세요"); return; }
    setSaving(true);

    const uploadedUrls: string[] = [];
    for (const file of mediaFiles) {
      const ext = file.name.split(".").pop();
      const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: uploadErr } = await supabase.storage.from("workout-media").upload(path, file);
      if (!uploadErr) {
        const { data: urlData } = supabase.storage.from("workout-media").getPublicUrl(path);
        uploadedUrls.push(urlData.publicUrl);
      }
    }

    // Build notes with cardio info
    const cardioNote = validCardio.map(c => `[유산소] ${c.name} ${c.duration}분`).join(", ");
    const combinedNotes = [notes, cardioNote].filter(Boolean).join(" | ");

    const { data: log, error: logErr } = await supabase
      .from("workout_logs")
      .insert({ user_id: userId, notes: combinedNotes, log_date: logDate, video_url: uploadedUrls.join(",") })
      .select("id").single();

    if (logErr || !log) { toast.error("일지 저장 실패"); setSaving(false); return; }

    const setsToInsert = validExercises.flatMap((ex) =>
      ex.sets.filter((s) => s.reps && s.weight).map((s, i) => ({
        workout_log_id: log.id, exercise_name: ex.name, set_number: i + 1,
        reps: parseInt(s.reps), weight: parseFloat(s.weight),
      }))
    );

    // Add cardio as sets (weight=0, reps=duration in minutes)
    validCardio.forEach((c) => {
      setsToInsert.push({
        workout_log_id: log.id,
        exercise_name: `🏃 ${c.name}`,
        set_number: 1,
        reps: parseInt(c.duration),
        weight: 0,
      });
    });

    if (setsToInsert.length > 0) {
      const { error } = await supabase.from("workout_sets").insert(setsToInsert);
      if (error) { toast.error("세트 저장 실패"); setSaving(false); return; }
    }

    toast.success("운동 일지가 저장되었습니다! 💪");

    // PR(개인 최고 기록) 감지: 이번 세션 최대중량 vs 이전 기록 비교
    const prExercises: string[] = [];
    for (const ex of validExercises) {
      if (!ex.name.trim()) continue;
      const sessionMax = Math.max(...ex.sets.filter((s) => s.weight).map((s) => parseFloat(s.weight) || 0));
      if (sessionMax <= 0) continue;
      // 이전 최고 기록 조회 (방금 저장한 log 제외)
      const { data: prevLogs } = await supabase
        .from("workout_logs").select("id")
        .eq("user_id", userId)
        .neq("id", log.id);
      if (prevLogs && prevLogs.length > 0) {
        const { data: prevSets } = await supabase
          .from("workout_sets").select("weight")
          .in("workout_log_id", prevLogs.map((l: any) => l.id))
          .eq("exercise_name", ex.name);
        const prevMax = prevSets ? Math.max(0, ...prevSets.map((s: any) => Number(s.weight) || 0)) : 0;
        if (prevMax > 0 && sessionMax > prevMax) {
          prExercises.push(`${ex.name} ${sessionMax}kg`);
        }
      }
    }
    if (prExercises.length > 0) {
      setTimeout(() => {
        toast.success(`🏆 신기록 달성! ${prExercises.join(", ")} — PR 갱신! +50 XP 보너스!`, { duration: 6000 });
      }, 800);
    }

    // Record attendance and give XP for the target user
    await recordWorkoutAttendance(log.id, userId);

    clearDraft();
    setExercises([{ name: "", sets: [{ reps: "", weight: "" }] }]);
    setCardio([]);
    setNotes(""); setMediaFiles([]); setMediaPreviews([]); setSaving(false);
    onSaved?.();
  };

  return (
    <div className="glass-card p-4 sm:p-5">
      <div className="flex items-center gap-2 mb-4">
        <Dumbbell className="w-5 h-5 text-primary" />
        <h3 className="font-display font-semibold text-foreground">운동 일지 입력</h3>
      </div>

      {/* Draft restore banner */}
      {hasDraft && (
        <div className="mb-4 p-3 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm text-foreground">
            <RotateCcw className="w-4 h-4 text-primary" />
            <span>작성 중이던 내용이 있습니다</span>
          </div>
          <div className="flex gap-2">
            <button onClick={restoreDraft} className="text-xs px-3 py-1.5 rounded-lg bg-primary text-primary-foreground font-medium">
              복원
            </button>
            <button onClick={dismissDraft} className="text-xs px-3 py-1.5 rounded-lg bg-secondary text-muted-foreground">
              무시
            </button>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {/* Date selector */}
        <div>
          <label className="text-xs text-muted-foreground block mb-1">기록 날짜</label>
          <input
            type="date"
            value={logDate}
            onChange={(e) => setLogDate(e.target.value)}
            className="w-full px-3 py-2.5 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>

        {/* Weight exercises */}
        {exercises.map((ex, exIdx) => (
          <div key={exIdx} className="p-3 sm:p-4 rounded-lg bg-secondary/50 border border-border/50 space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <ExerciseAutocomplete value={ex.name} onChange={(name) => updateExercise(exIdx, name)} userId={userId} placeholder="운동 이름 (예: 벤치프레스)" />
              </div>
              {exercises.length > 1 && (
                <button onClick={() => removeExercise(exIdx)} className="text-muted-foreground hover:text-destructive shrink-0"><Trash2 className="w-4 h-4" /></button>
              )}
            </div>
            <div className="space-y-2">
              {ex.sets.map((set, setIdx) => (
                <div key={setIdx} className="flex items-center gap-1.5 sm:gap-2">
                  <span className="text-xs text-muted-foreground w-7 shrink-0">{setIdx + 1}세트</span>
                  <input type="number" inputMode="decimal" value={set.weight} onChange={(e) => updateSet(exIdx, setIdx, "weight", e.target.value)} placeholder="kg"
                    className="flex-1 min-w-0 px-2 py-1.5 rounded-md bg-card border border-border text-foreground text-[16px] sm:text-sm text-center focus:outline-none focus:ring-2 focus:ring-primary/30" />
                  <span className="text-xs text-muted-foreground shrink-0">×</span>
                  <input type="number" inputMode="numeric" value={set.reps} onChange={(e) => updateSet(exIdx, setIdx, "reps", e.target.value)} placeholder="회"
                    className="w-14 sm:w-16 min-w-0 px-2 py-1.5 rounded-md bg-card border border-border text-foreground text-[16px] sm:text-sm text-center focus:outline-none focus:ring-2 focus:ring-primary/30" />
                  {ex.sets.length > 1 && (
                    <button onClick={() => removeSet(exIdx, setIdx)} className="text-muted-foreground hover:text-destructive shrink-0"><Trash2 className="w-3 h-3" /></button>
                  )}
                </div>
              ))}
            </div>
            <button onClick={() => addSet(exIdx)} className="text-xs text-primary hover:text-primary/80 flex items-center gap-1">
              <Plus className="w-3 h-3" /> 세트 추가
            </button>
          </div>
        ))}

        <button onClick={addExercise} className="w-full py-2 rounded-lg border border-dashed border-border text-muted-foreground hover:text-foreground hover:border-primary/30 transition-colors text-sm flex items-center justify-center gap-1">
          <Plus className="w-4 h-4" /> 운동 추가
        </button>

        {/* Cardio section */}
        {cardio.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Timer className="w-4 h-4 text-chart-strength" />
              <span className="text-sm font-semibold text-foreground">유산소 운동</span>
            </div>
            {cardio.map((c, idx) => (
              <div key={idx} className="p-3 rounded-lg bg-chart-strength/5 border border-chart-strength/20 flex items-center gap-2">
                <select
                  value={c.name}
                  onChange={(e) => updateCardio(idx, "name", e.target.value)}
                  className="flex-1 min-w-0 px-2 py-1.5 rounded-md bg-card border border-border text-foreground text-[16px] sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  {CARDIO_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
                <input
                  type="number"
                  inputMode="numeric"
                  value={c.duration}
                  onChange={(e) => updateCardio(idx, "duration", e.target.value)}
                  placeholder="분"
                  className="w-16 px-2 py-1.5 rounded-md bg-card border border-border text-foreground text-[16px] sm:text-sm text-center focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
                <span className="text-xs text-muted-foreground shrink-0">분</span>
                <button onClick={() => removeCardio(idx)} className="text-muted-foreground hover:text-destructive shrink-0"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        )}

        <button onClick={addCardio} className="w-full py-2 rounded-lg border border-dashed border-chart-strength/30 text-chart-strength hover:text-chart-strength/80 hover:border-chart-strength/50 transition-colors text-sm flex items-center justify-center gap-1">
          <Timer className="w-4 h-4" /> 유산소 추가
        </button>

        {mediaPreviews.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {mediaPreviews.map((p, i) => (
              <div key={i} className="relative">
                {mediaFiles[i]?.type?.startsWith("video") ? <video src={p} className="w-20 h-20 rounded-lg object-cover" /> : <img src={p} alt="" className="w-20 h-20 rounded-lg object-cover" />}
                <button onClick={() => removeMedia(i)} className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center text-xs"><X className="w-3 h-3" /></button>
              </div>
            ))}
          </div>
        )}
        <label className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-dashed border-border text-muted-foreground hover:text-foreground hover:border-primary/30 transition-colors cursor-pointer text-sm">
          <Camera className="w-4 h-4" /> 사진/영상 추가
          <input type="file" accept="image/*,video/*" multiple onChange={handleMediaChange} className="hidden" />
        </label>
        <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="오늘의 메모 (선택)"
          className="w-full px-3 py-2.5 rounded-lg bg-secondary border border-border text-foreground text-[16px] sm:text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
        <button onClick={handleSave} disabled={saving}
          className="w-full py-3 rounded-xl gradient-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2">
          <Save className="w-4 h-4" /> {saving ? "저장 중..." : "일지 저장"}
        </button>
      </div>
    </div>
  );
};

export default WorkoutLogInput;