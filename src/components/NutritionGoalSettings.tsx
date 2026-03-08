import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Target, Save } from "lucide-react";

const ACTIVITY_LEVELS = [
  { value: 1.2, label: "비활동적 (운동 안함)" },
  { value: 1.375, label: "가벼운 활동 (주 1-3회)" },
  { value: 1.55, label: "보통 활동 (주 3-5회)" },
  { value: 1.725, label: "활발한 활동 (주 6-7회)" },
  { value: 1.9, label: "매우 활발 (하루 2회)" },
];

const GOAL_TYPES = [
  { value: "diet", label: "🔥 다이어트", desc: "칼로리 적자, 단백질 우선" },
  { value: "maintain", label: "⚖️ 유지", desc: "유지 칼로리, 균형 비율" },
  { value: "bulk", label: "💪 벌크업", desc: "칼로리 잉여, 근성장 최적화" },
];

export interface NutritionGoals {
  bmr: number;
  activityLevel: number;
  goalType: string;
  targetCalories: number;
  targetCarbs: number;
  targetProtein: number;
  targetFat: number;
}

// 성별/나이/체중에 따른 최적화된 영양 목표 계산
export const calculateGoals = (bmr: number, activityLevel: number, goalType: string, age?: number, weight?: number, gender?: string): NutritionGoals => {
  let tdee = bmr * activityLevel;

  // 나이별 대사 보정
  if (age) {
    if (age < 20) tdee *= 1.05;
    else if (age >= 30 && age < 40) tdee *= 0.97;
    else if (age >= 40 && age < 50) tdee *= 0.95;
    else if (age >= 50 && age < 60) tdee *= 0.92;
    else if (age >= 60) tdee *= 0.90;
  }

  const isFemale = gender === "female";
  let targetCalories: number;
  let carbRatio: number, fatRatio: number;

  // 체중 기반 목표 단백질 (g/kg) - 성별 최적화
  // 여성: 남성 대비 근육량 적고 호르몬 차이 → 단백질 요구량 낮음
  let proteinPerKgTarget: number;

  if (isFemale) {
    switch (goalType) {
      case "diet":
        targetCalories = tdee - 350; // 여성은 과한 적자 지양 (호르몬 영향)
        carbRatio = 0.42; fatRatio = 0.28;
        proteinPerKgTarget = 1.6; // 여성 다이어트: 1.4~1.8g/kg
        break;
      case "bulk":
        targetCalories = tdee + 250; // 여성은 소폭 잉여로 린매스 추구
        carbRatio = 0.46; fatRatio = 0.26;
        proteinPerKgTarget = 1.5; // 여성 벌크: 1.4~1.6g/kg
        break;
      default: // maintain
        targetCalories = tdee;
        carbRatio = 0.45; fatRatio = 0.28;
        proteinPerKgTarget = 1.3; // 여성 유지: 1.2~1.4g/kg
    }
  } else {
    // 남성
    switch (goalType) {
      case "diet":
        targetCalories = tdee - 500;
        carbRatio = 0.30; fatRatio = 0.28;
        proteinPerKgTarget = 2.0; // 남성 다이어트: 1.8~2.2g/kg
        break;
      case "bulk":
        targetCalories = tdee + 400;
        carbRatio = 0.42; fatRatio = 0.24;
        proteinPerKgTarget = 1.9; // 남성 벌크: 1.6~2.0g/kg
        break;
      default: // maintain
        targetCalories = tdee;
        carbRatio = 0.40; fatRatio = 0.28;
        proteinPerKgTarget = 1.6; // 남성 유지: 1.4~1.8g/kg
    }
  }

  // 50세 이상: 근감소 예방을 위해 단백질 증량
  if (age && age >= 50) {
    proteinPerKgTarget += 0.2;
    carbRatio -= 0.05;
    fatRatio += 0.05; // 건강한 지방 비중 소폭 상향
  }

  targetCalories = Math.round(targetCalories);
  const targetFat = Math.round((targetCalories * fatRatio) / 9);

  // 단백질: 체중 기반 계산 우선, 없으면 칼로리 비율로 추정
  let targetProtein: number;
  if (weight) {
    targetProtein = Math.round(weight * proteinPerKgTarget);
    // 칼로리 내 단백질 비중 상한: 여성 32%, 남성 38%
    const proteinCalCap = Math.round((targetCalories * (isFemale ? 0.32 : 0.38)) / 4);
    targetProtein = Math.min(targetProtein, proteinCalCap);
  } else {
    // 체중 정보 없을 때 칼로리 비율로 계산
    const fallbackRatio = isFemale
      ? (goalType === "diet" ? 0.30 : 0.27)
      : (goalType === "diet" ? 0.36 : 0.30);
    targetProtein = Math.round((targetCalories * fallbackRatio) / 4);
  }

  // 탄수화물: 전체 칼로리에서 단백질·지방 제외 나머지
  const proteinCals = targetProtein * 4;
  const fatCals = targetFat * 9;
  const targetCarbs = Math.round(Math.max(50, targetCalories - proteinCals - fatCals) / 4);

  return { bmr, activityLevel, goalType, targetCalories, targetCarbs, targetProtein, targetFat };
};

interface NutritionGoalSettingsProps {
  externalBmr?: string;
  profileAge?: string;    // Settings에서 실시간으로 전달받는 나이
  profileGender?: string; // Settings에서 실시간으로 전달받는 성별
}

const NutritionGoalSettings = ({ externalBmr, profileAge, profileGender }: NutritionGoalSettingsProps) => {
  const { user } = useAuth();
  const [bmr, setBmr] = useState("");
  const [activityLevel, setActivityLevel] = useState(1.55);
  const [goalType, setGoalType] = useState("maintain");
  const [saving, setSaving] = useState(false);
  const [goals, setGoals] = useState<NutritionGoals | null>(null);
  const [age, setAge] = useState<number | null>(null);
  const [weight, setWeight] = useState<number | null>(null);
  const [gender, setGender] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    // 프로필 나이/성별 초기 로드 (props로 안 넘어오는 경우 fallback)
    supabase.from("profiles").select("age, gender").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => {
        if (data?.age && !profileAge) setAge(data.age);
        if (data?.gender && !profileGender) setGender(data.gender);
      });

    // 최신 체중 로드
    supabase.from("body_compositions").select("weight").eq("user_id", user.id)
      .order("measurement_date", { ascending: false }).limit(1).maybeSingle()
      .then(({ data }) => { if (data?.weight) setWeight(Number(data.weight)); });

    supabase.from("user_settings").select("preferences").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => {
        const prefs = data?.preferences as any;
        if (prefs?.nutritionGoals) {
          const ng = prefs.nutritionGoals;
          setBmr(String(ng.bmr || ""));
          setActivityLevel(ng.activityLevel || 1.55);
          setGoalType(ng.goalType || "maintain");
          if (ng.weight) setWeight(ng.weight);
        }
      });
  }, [user]);

  // Settings에서 나이 저장 시 즉시 반영
  useEffect(() => {
    if (profileAge !== undefined) {
      setAge(profileAge ? parseInt(profileAge) : null);
    }
  }, [profileAge]);

  // Settings에서 성별 변경 시 즉시 반영
  useEffect(() => {
    if (profileGender !== undefined) {
      setGender(profileGender || null);
    }
  }, [profileGender]);

  // Sync external BMR from body composition form
  useEffect(() => {
    if (externalBmr && externalBmr !== bmr) {
      setBmr(externalBmr);
    }
  }, [externalBmr]);

  useEffect(() => {
    if (bmr) setGoals(calculateGoals(Number(bmr), activityLevel, goalType, age ?? undefined, weight ?? undefined, gender ?? undefined));
    else setGoals(null);
  }, [bmr, activityLevel, goalType, age, weight, gender]);

  const handleSave = async () => {
    if (!user || !bmr) { toast.error("기초대사량을 입력해주세요"); return; }
    setSaving(true);
    const { data: existing } = await supabase.from("user_settings").select("preferences").eq("user_id", user.id).maybeSingle();
    const prefs = (existing?.preferences as any) || {};
    const { error } = await supabase.from("user_settings")
      .update({ preferences: { ...prefs, nutritionGoals: { bmr: Number(bmr), activityLevel, goalType, age, weight, gender } } })
      .eq("user_id", user.id);
    if (error) toast.error("저장 실패: " + error.message);
    else toast.success("영양 목표가 저장되었습니다!");
    setSaving(false);
  };

  const genderLabel = gender === "female" ? "여성" : gender === "male" ? "남성" : null;
  const proteinPerKg = weight && goals ? (goals.targetProtein / weight).toFixed(1) : null;

  return (
    <div className="glass-card p-6">
      <div className="flex items-center gap-2 mb-4">
        <Target className="w-5 h-5 text-primary" />
        <h2 className="text-lg font-display font-semibold text-foreground">영양 목표 설정</h2>
        {genderLabel && (
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${gender === "female" ? "bg-pink-500/15 text-pink-400" : "bg-blue-500/15 text-blue-400"}`}>
            {genderLabel} 맞춤
          </span>
        )}
      </div>

      {!gender && (
        <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-400">
          💡 프로필에서 성별을 저장하면 성별 맞춤 단백질 권장량이 적용됩니다.
        </div>
      )}
      {!age && gender && (
        <div className="mb-4 p-3 rounded-xl bg-sky-500/10 border border-sky-500/20 text-xs text-sky-400">
          💡 프로필에서 나이를 저장하면 나이별 대사 보정이 적용됩니다.
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label className="text-sm text-muted-foreground block mb-1">기초대사량 (BMR, kcal)</label>
          <input
            type="number"
            value={bmr}
            onChange={(e) => setBmr(e.target.value)}
            placeholder="예: 1500 (체성분 기록하면 자동 입력)"
            className="w-full px-4 py-3 rounded-xl bg-secondary border border-border text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
            style={{ fontSize: "16px" }}
          />
        </div>
        <div>
          <label className="text-sm text-muted-foreground block mb-2">활동량</label>
          <div className="space-y-2">
            {ACTIVITY_LEVELS.map((al) => (
              <button
                key={al.value}
                onClick={() => setActivityLevel(al.value)}
                className={`w-full text-left px-4 py-2.5 rounded-xl border text-sm transition-all ${
                  activityLevel === al.value
                    ? "border-primary bg-primary/10 text-primary font-medium"
                    : "border-border bg-secondary text-muted-foreground hover:text-foreground"
                }`}
              >
                {al.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-sm text-muted-foreground block mb-2">목표</label>
          <div className="grid grid-cols-3 gap-2">
            {GOAL_TYPES.map((gt) => (
              <button
                key={gt.value}
                onClick={() => setGoalType(gt.value)}
                className={`p-3 rounded-xl border text-center transition-all ${
                  goalType === gt.value
                    ? "border-primary bg-primary/10"
                    : "border-border bg-secondary hover:border-primary/30"
                }`}
              >
                <div className="text-sm font-medium text-foreground">{gt.label}</div>
                <div className="text-[10px] text-muted-foreground mt-1">{gt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {goals && (
          <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-1">
              <p className="text-sm font-semibold text-foreground">📊 일일 목표</p>
              <div className="flex gap-2 flex-wrap">
                {genderLabel && <span className={`text-xs px-1.5 py-0.5 rounded ${gender === "female" ? "text-pink-400" : "text-blue-400"}`}>{genderLabel}</span>}
                {weight && <span className="text-xs text-muted-foreground">체중 {weight}kg</span>}
                {age && <span className="text-xs text-muted-foreground">{age}세 보정</span>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="p-2 rounded-lg bg-secondary/50 text-center col-span-2">
                <div className="text-xs text-muted-foreground">목표 칼로리</div>
                <div className="text-2xl font-bold text-primary">{goals.targetCalories}<span className="text-xs font-normal ml-0.5">kcal</span></div>
              </div>
              <div className="p-2 rounded-lg bg-secondary/50 text-center">
                <div className="text-xs text-muted-foreground">탄수화물</div>
                <div className="text-lg font-bold text-foreground">{goals.targetCarbs}<span className="text-xs">g</span></div>
              </div>
              <div className="p-2 rounded-lg bg-secondary/50 text-center">
                <div className="text-xs text-muted-foreground">단백질</div>
                <div className="text-lg font-bold text-foreground">{goals.targetProtein}<span className="text-xs">g</span></div>
                {proteinPerKg && <div className="text-[10px] text-muted-foreground mt-0.5">{proteinPerKg}g/kg</div>}
              </div>
              <div className="p-2 rounded-lg bg-secondary/50 text-center col-span-2">
                <div className="text-xs text-muted-foreground">지방</div>
                <div className="text-lg font-bold text-foreground">{goals.targetFat}<span className="text-xs">g</span></div>
              </div>
            </div>
            {gender === "female" && (
              <p className="text-[10px] text-muted-foreground text-center">
                여성 기준: 단백질 {gender === "female" && goalType === "diet" ? "1.4~1.8" : goalType === "bulk" ? "1.4~1.6" : "1.2~1.4"}g/kg 적용
              </p>
            )}
            {gender === "male" && (
              <p className="text-[10px] text-muted-foreground text-center">
                남성 기준: 단백질 {goalType === "diet" ? "1.8~2.2" : goalType === "bulk" ? "1.6~2.0" : "1.4~1.8"}g/kg 적용
              </p>
            )}
          </div>
        )}

        <button
          onClick={handleSave}
          disabled={saving || !bmr}
          className="w-full py-3 rounded-xl gradient-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <Save className="w-4 h-4" /> {saving ? "저장 중..." : "영양 목표 저장"}
        </button>
      </div>
    </div>
  );
};

export default NutritionGoalSettings;
