import { Plus, Save, X, Info } from "lucide-react";
import type { Exercise } from "@/pages/EquipmentGuide";
import { getMuscleGroup, GROUP_COLORS, DISPLAY_GROUPS } from "@/lib/muscleGroups";

const MUSCLE_GROUP_OPTIONS = ["자동감지", ...DISPLAY_GROUPS, "전신", "기타"];

const ExerciseEditForm = ({
  form, setForm, onSave, onCancel, updateStep, updateTip,
}: {
  form: Partial<Exercise>;
  setForm: (f: Partial<Exercise>) => void;
  onSave: () => void;
  onCancel: () => void;
  updateStep: (idx: number, val: string) => void;
  updateTip: (idx: number, val: string) => void;
}) => {
  // 현재 이름 기반 자동 분류
  const autoGroup = getMuscleGroup(form.name || "");
  // target_muscle에 [그룹] 접두사 있으면 그게 override
  const overrideMatch = form.target_muscle?.match(/^\[([^\]]+)\]/);
  const currentOverride = overrideMatch ? overrideMatch[1] : "자동감지";
  const effectiveGroup = currentOverride !== "자동감지" ? currentOverride : autoGroup;
  const groupColor = GROUP_COLORS[effectiveGroup] || "#9CA3AF";

  const handleGroupOverride = (group: string) => {
    const bare = (form.target_muscle || "").replace(/^\[[^\]]+\]\s*/, "");
    if (group === "자동감지") {
      setForm({ ...form, target_muscle: bare });
    } else {
      setForm({ ...form, target_muscle: `[${group}] ${bare}` });
    }
  };

  const bareTargetMuscle = (form.target_muscle || "").replace(/^\[[^\]]+\]\s*/, "");

  return (
  <div className="p-5 space-y-3">
    <input value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="운동 이름"
      className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />

    {/* 근육군 분류 + 오버라이드 */}
    <div className="p-3 rounded-lg bg-secondary/60 border border-border/50 space-y-2">
      <div className="flex items-center gap-2">
        <Info className="w-3.5 h-3.5 text-muted-foreground" />
        <span className="text-xs text-muted-foreground">리포트 분류 부위</span>
        <span
          className="text-xs px-2 py-0.5 rounded-full font-semibold"
          style={{ backgroundColor: groupColor + "25", color: groupColor }}
        >
          {effectiveGroup}
          {currentOverride === "자동감지" && form.name && <span className="ml-1 opacity-60">(자동)</span>}
        </span>
      </div>
      <div className="flex gap-1.5 flex-wrap">
        {MUSCLE_GROUP_OPTIONS.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => handleGroupOverride(g)}
            className={`text-[11px] px-2 py-0.5 rounded-full border transition-all ${
              currentOverride === g
                ? "text-white border-transparent"
                : "border-border text-muted-foreground hover:text-foreground"
            }`}
            style={currentOverride === g ? { backgroundColor: g === "자동감지" ? "#6B7280" : (GROUP_COLORS[g] || "#6B7280") } : {}}
          >
            {g}
          </button>
        ))}
      </div>
    </div>

    <div className="grid grid-cols-2 gap-3">
      <input value={form.category || ""} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="브랜드 (예: 스미스머신)"
        className="px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
      <input
        value={bareTargetMuscle}
        onChange={(e) => {
          const prefix = currentOverride !== "자동감지" ? `[${currentOverride}] ` : "";
          setForm({ ...form, target_muscle: prefix + e.target.value });
        }}
        placeholder="타겟 근육 (예: 하체 (대퇴사두근))"
        className="px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
    </div>
    <select value={form.difficulty || "초급"} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
      className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30">
      <option value="초급">초급</option><option value="중급">중급</option><option value="고급">고급</option>
    </select>
    <textarea value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="설명" rows={3}
      className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none" />

    <div>
      <p className="text-xs text-muted-foreground mb-2">수행 방법</p>
      {(form.steps || [""]).map((s, i) => (
        <div key={i} className="flex gap-2 mb-2">
          <span className="text-xs text-muted-foreground w-6 pt-2">{i + 1}.</span>
          <input value={s} onChange={(e) => updateStep(i, e.target.value)}
            className="flex-1 px-2 py-1.5 rounded-md bg-card border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
          {(form.steps || []).length > 1 && (
            <button onClick={() => setForm({ ...form, steps: (form.steps || []).filter((_, j) => j !== i) })} className="text-muted-foreground hover:text-destructive">
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      ))}
      <button onClick={() => setForm({ ...form, steps: [...(form.steps || []), ""] })} className="text-xs text-primary hover:text-primary/80 flex items-center gap-1">
        <Plus className="w-3 h-3" /> 단계 추가
      </button>
    </div>
    <div>
      <p className="text-xs text-muted-foreground mb-2">팁 & 주의사항</p>
      {(form.tips || [""]).map((t, i) => (
        <div key={i} className="flex gap-2 mb-2">
          <span className="text-xs text-warning w-4 pt-2">•</span>
          <input value={t} onChange={(e) => updateTip(i, e.target.value)}
            className="flex-1 px-2 py-1.5 rounded-md bg-card border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
          {(form.tips || []).length > 1 && (
            <button onClick={() => setForm({ ...form, tips: (form.tips || []).filter((_, j) => j !== i) })} className="text-muted-foreground hover:text-destructive">
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      ))}
      <button onClick={() => setForm({ ...form, tips: [...(form.tips || []), ""] })} className="text-xs text-primary hover:text-primary/80 flex items-center gap-1">
        <Plus className="w-3 h-3" /> 팁 추가
      </button>
    </div>
    <div className="flex gap-2">
      <button onClick={onSave} className="flex-1 py-2.5 rounded-xl gradient-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity flex items-center justify-center gap-2 text-sm">
        <Save className="w-4 h-4" /> 저장
      </button>
      <button onClick={onCancel} className="px-6 py-2.5 rounded-xl bg-secondary text-muted-foreground font-medium hover:text-foreground transition-colors text-sm">
        취소
      </button>
    </div>
  </div>
  );
};

export default ExerciseEditForm;
