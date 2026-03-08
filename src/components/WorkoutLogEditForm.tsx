import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Save, Trash2, Plus, Dumbbell, X, Check, Camera, Timer } from "lucide-react";
import ExerciseAutocomplete from "./ExerciseAutocomplete";
import { WorkoutLog } from "@/types/fitness";

interface SetInput { reps: string; weight: string; }
interface ExerciseInput { name: string; sets: SetInput[]; }
interface CardioInput { name: string; duration: string; }

const CARDIO_OPTIONS = ["런닝머신", "천국의 계단", "싸이클"];

const WorkoutLogEditForm = ({ log, onSaved, onCancel }: { log: WorkoutLog; onSaved: () => void; onCancel: () => void }) => {
  const { user } = useAuth();

  // Separate cardio exercises (prefixed with 🏃) from weight exercises
  const initialExercises: ExerciseInput[] = [];
  const initialCardio: CardioInput[] = [];
  log.exercises.forEach(ex => {
    if (ex.name.startsWith("🏃 ")) {
      const cardioName = ex.name.replace("🏃 ", "");
      const duration = ex.sets[0]?.reps?.toString() || "";
      initialCardio.push({ name: cardioName, duration });
    } else {
      initialExercises.push({
        name: ex.name,
        sets: ex.sets.map(s => ({ reps: String(s.reps), weight: String(s.weight) }))
      });
    }
  });

  const [exercises, setExercises] = useState<ExerciseInput[]>(
    initialExercises.length > 0 ? initialExercises : [{ name: "", sets: [{ reps: "", weight: "" }] }]
  );
  const [cardio, setCardio] = useState<CardioInput[]>(initialCardio);
  const [notes, setNotes] = useState(log.notes || "");
  const [logDate, setLogDate] = useState(log.date);
  const [saving, setSaving] = useState(false);
  const existingUrls = log.videoUrl ? log.videoUrl.split(",").filter(Boolean) : [];
  const [keepExistingMedia, setKeepExistingMedia] = useState(true);
  const [newMediaFiles, setNewMediaFiles] = useState<File[]>([]);
  const [newMediaPreviews, setNewMediaPreviews] = useState<string[]>([]);

  const addExercise = () => setExercises([...exercises, { name: "", sets: [{ reps: "", weight: "" }] }]);
  const removeExercise = (idx: number) => setExercises(exercises.filter((_, i) => i !== idx));
  const updateExercise = (idx: number, name: string) => { const copy = [...exercises]; copy[idx].name = name; setExercises(copy); };
  const addSet = (exIdx: number) => { const copy = [...exercises]; copy[exIdx].sets.push({ reps: "", weight: "" }); setExercises(copy); };
  const removeSet = (exIdx: number, setIdx: number) => { const copy = [...exercises]; copy[exIdx].sets = copy[exIdx].sets.filter((_, i) => i !== setIdx); setExercises(copy); };
  const updateSet = (exIdx: number, setIdx: number, field: "reps" | "weight", value: string) => { const copy = [...exercises]; copy[exIdx].sets[setIdx][field] = value; setExercises(copy); };

  const addCardio = () => setCardio([...cardio, { name: CARDIO_OPTIONS[0], duration: "" }]);
  const removeCardio = (idx: number) => setCardio(cardio.filter((_, i) => i !== idx));
  const updateCardio = (idx: number, field: "name" | "duration", value: string) => {
    const copy = [...cardio]; copy[idx][field] = value; setCardio(copy);
  };

  const handleMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setNewMediaFiles(prev => [...prev, ...files]);
    setNewMediaPreviews(prev => [...prev, ...files.map(f => URL.createObjectURL(f))]);
  };
  const removeNewMedia = (idx: number) => {
    setNewMediaFiles(prev => prev.filter((_, i) => i !== idx));
    setNewMediaPreviews(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    const validExercises = exercises.filter((e) => e.name.trim());
    const validCardio = cardio.filter((c) => c.name && c.duration);
    if (validExercises.length === 0 && validCardio.length === 0) { toast.error("최소 1개 운동을 입력해주세요"); return; }
    setSaving(true);

    const uploadedUrls: string[] = [];
    for (const file of newMediaFiles) {
      const ext = file.name.split(".").pop();
      const path = `${user?.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: uploadErr } = await supabase.storage.from("workout-media").upload(path, file);
      if (!uploadErr) {
        const { data: urlData } = supabase.storage.from("workout-media").getPublicUrl(path);
        uploadedUrls.push(urlData.publicUrl);
      }
    }

    const allUrls = [...(keepExistingMedia ? existingUrls : []), ...uploadedUrls];

    const { error: logErr } = await supabase.from("workout_logs").update({
      notes,
      log_date: logDate,
      video_url: allUrls.join(","),
    }).eq("id", log.id);
    if (logErr) { toast.error("수정 실패"); setSaving(false); return; }

    await supabase.from("workout_sets").delete().eq("workout_log_id", log.id);

    const setsToInsert = validExercises.flatMap((ex) =>
      ex.sets.filter((s) => s.reps && s.weight).map((s, i) => ({
        workout_log_id: log.id, exercise_name: ex.name, set_number: i + 1,
        reps: parseInt(s.reps), weight: parseFloat(s.weight),
      }))
    );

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

    toast.success("운동 일지가 수정되었습니다! ✅");
    setSaving(false);
    onSaved();
  };

  return (
    <div className="glass-card p-4 sm:p-5 border-primary/30 border-2">
      <div className="flex items-center gap-2 mb-4">
        <Dumbbell className="w-5 h-5 text-primary" />
        <h3 className="font-display font-semibold text-foreground">운동 일지 수정</h3>
      </div>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <label className="text-xs text-muted-foreground">날짜:</label>
          <input type="date" value={logDate} onChange={(e) => setLogDate(e.target.value)}
            className="px-3 py-2 rounded-lg bg-card border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
        </div>

        {exercises.map((ex, exIdx) => (
          <div key={exIdx} className="p-3 sm:p-4 rounded-lg bg-secondary/50 border border-border/50 space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <ExerciseAutocomplete value={ex.name} onChange={(name) => updateExercise(exIdx, name)} placeholder="운동 이름" />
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
                <input type="number" inputMode="numeric" value={c.duration} onChange={(e) => updateCardio(idx, "duration", e.target.value)} placeholder="분"
                  className="w-16 px-2 py-1.5 rounded-md bg-card border border-border text-foreground text-[16px] sm:text-sm text-center focus:outline-none focus:ring-2 focus:ring-primary/30" />
                <span className="text-xs text-muted-foreground shrink-0">분</span>
                <button onClick={() => removeCardio(idx)} className="text-muted-foreground hover:text-destructive shrink-0"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        )}

        <button onClick={addCardio} className="w-full py-2 rounded-lg border border-dashed border-chart-strength/30 text-chart-strength hover:text-chart-strength/80 hover:border-chart-strength/50 transition-colors text-sm flex items-center justify-center gap-1">
          <Timer className="w-4 h-4" /> 유산소 추가
        </button>

        {existingUrls.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">기존 미디어</span>
              <button onClick={() => setKeepExistingMedia(!keepExistingMedia)}
                className={`text-xs px-2 py-1 rounded-md ${keepExistingMedia ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"}`}>
                {keepExistingMedia ? "유지" : "삭제"}
              </button>
            </div>
            {keepExistingMedia && (
              <div className="flex gap-2 flex-wrap">
                {existingUrls.map((url, i) => (
                  <div key={i} className="relative">
                    {url.match(/\.(mp4|mov|webm|avi)/i) ? (
                      <video src={url} className="w-20 h-20 rounded-lg object-cover" />
                    ) : (
                      <img src={url} alt="" className="w-20 h-20 rounded-lg object-cover" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {newMediaPreviews.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {newMediaPreviews.map((p, i) => (
              <div key={i} className="relative">
                {newMediaFiles[i]?.type?.startsWith("video") ? (
                  <video src={p} className="w-20 h-20 rounded-lg object-cover" />
                ) : (
                  <img src={p} alt="" className="w-20 h-20 rounded-lg object-cover" />
                )}
                <button onClick={() => removeNewMedia(i)} className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center text-xs">
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
        <label className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-dashed border-border text-muted-foreground hover:text-foreground hover:border-primary/30 transition-colors cursor-pointer text-sm">
          <Camera className="w-4 h-4" /> 사진/영상 추가
          <input type="file" accept="image/*,video/*" multiple onChange={handleMediaChange} className="hidden" />
        </label>

        <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="메모 (선택)"
          className="w-full px-3 py-2.5 rounded-lg bg-secondary border border-border text-foreground text-[16px] sm:text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
        <div className="flex gap-2">
          <button onClick={handleSave} disabled={saving}
            className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2">
            <Check className="w-4 h-4" /> {saving ? "저장 중..." : "수정 완료"}
          </button>
          <button onClick={onCancel}
            className="flex-1 py-3 rounded-xl bg-secondary text-muted-foreground font-semibold hover:text-foreground transition-colors flex items-center justify-center gap-2">
            <X className="w-4 h-4" /> 취소
          </button>
        </div>
      </div>
    </div>
  );
};

export default WorkoutLogEditForm;