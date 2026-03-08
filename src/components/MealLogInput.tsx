import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Save, Camera, Utensils, X, Plus, Trash2, Sparkles, Loader2, Check, ImagePlus } from "lucide-react";
import { useGamification } from "@/hooks/useGamification";

const MEAL_TYPES = [
  { value: "breakfast", label: "🌅 아침" },
  { value: "lunch", label: "☀️ 점심" },
  { value: "snack", label: "🍪 간식" },
  { value: "dinner", label: "🌙 저녁" },
];

interface AiNutrition {
  name: string;
  calories: number;
  carbs: number;
  protein: number;
  fat: number;
}

interface AiAnalysis {
  items: AiNutrition[];
  total: AiNutrition;
  advice: string;
}

interface MealItem {
  id: string;
  mealType: string;
  foodName: string;
  calories: string;
  carbs: string;
  protein: string;
  fat: string;
  notes: string;
  photoFile: File | null;
  photoPreview: string | null;
}

const MEAL_ORDER = ["breakfast", "lunch", "dinner"] as const;

const createEmptyItem = (defaultMealType = "breakfast"): MealItem => ({
  id: crypto.randomUUID(),
  mealType: defaultMealType,
  foodName: "",
  calories: "",
  carbs: "",
  protein: "",
  fat: "",
  notes: "",
  photoFile: null,
  photoPreview: null,
});

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const MealLogInput = ({ onSaved, targetUserId }: { onSaved?: () => void; targetUserId?: string }) => {
  const { user } = useAuth();
  const { rewardMealLog, checkCalorieGoal } = useGamification();
  const [items, setItems] = useState<MealItem[]>([createEmptyItem()]);
  const [saving, setSaving] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<AiAnalysis | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [photoAnalysisFile, setPhotoAnalysisFile] = useState<File | null>(null);
  const [photoAnalysisPreview, setPhotoAnalysisPreview] = useState<string | null>(null);
  const [photoAnalyzing, setPhotoAnalyzing] = useState(false);
  const [logDate, setLogDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
  });

  const userId = targetUserId || user?.id;

  // Auto-detect next meal type on mount
  useEffect(() => {
    const detectMealType = async () => {
      if (!userId) return;
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
      const { data } = await supabase
        .from("meal_logs")
        .select("meal_type")
        .eq("user_id", userId)
        .eq("log_date", today);
      const existing = new Set((data || []).map((m: any) => m.meal_type));
      let nextType = "dinner";
      for (const mt of MEAL_ORDER) {
        if (!existing.has(mt)) { nextType = mt; break; }
      }
      setItems([createEmptyItem(nextType)]);
    };
    detectMealType();
  }, [userId]);

  const updateItem = (id: string, updates: Partial<MealItem>) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...updates } : item)));
  };

  const analyzeWithAI = async () => {
    const foodNames = items.map((i) => i.foodName.trim()).filter(Boolean);
    if (foodNames.length === 0) {
      toast.error("음식 이름을 입력해주세요");
      return;
    }
    setAiLoading(true);
    setAiAnalysis(null);
    try {
      const { data, error } = await supabase.functions.invoke("estimate-calories", {
        body: { foods: foodNames },
      });
      if (error) throw error;
      if (data?.items) setAiAnalysis(data as AiAnalysis);
      else toast.error("AI 분석 결과를 가져오지 못했습니다");
    } catch (e: any) {
      if (e?.message?.includes("429")) toast.error("요청이 너무 많습니다. 잠시 후 다시 시도해주세요.");
      else toast.error("AI 분석 중 오류가 발생했습니다");
    }
    setAiLoading(false);
  };

  const analyzePhotoWithAI = async () => {
    if (!photoAnalysisFile) return;
    setPhotoAnalyzing(true);
    setAiAnalysis(null);
    try {
      const base64 = await fileToBase64(photoAnalysisFile);
      const { data, error } = await supabase.functions.invoke("estimate-calories", {
        body: { photoBase64: base64 },
      });
      if (error) throw error;
      if (data?.items) setAiAnalysis(data as AiAnalysis);
      else toast.error("사진 분석 결과를 가져오지 못했습니다");
    } catch (e: any) {
      if (e?.message?.includes("429")) toast.error("요청이 너무 많습니다. 잠시 후 다시 시도해주세요.");
      else toast.error("사진 분석 중 오류가 발생했습니다");
    }
    setPhotoAnalyzing(false);
  };

  const handlePhotoAnalysisSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoAnalysisFile(file);
      setPhotoAnalysisPreview(URL.createObjectURL(file));
      setAiAnalysis(null);
    }
  };

  const applyAiResults = () => {
    if (!aiAnalysis) return;
    const newItems: MealItem[] = aiAnalysis.items.map((ai) => {
      const existing = items.find((i) => i.foodName.trim() === ai.name);
      return {
        ...(existing || createEmptyItem()),
        foodName: ai.name,
        calories: String(ai.calories),
        carbs: String(ai.carbs),
        protein: String(ai.protein),
        fat: String(ai.fat),
      };
    });
    setItems(newItems.length > 0 ? newItems : [createEmptyItem()]);
    toast.success("AI 분석 결과가 적용되었습니다!");
  };

  const handlePhotoChange = (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) updateItem(id, { photoFile: file, photoPreview: URL.createObjectURL(file) });
  };
  const removePhoto = (id: string) => updateItem(id, { photoFile: null, photoPreview: null });
  const addItem = () => setItems((prev) => [...prev, createEmptyItem()]);
  const removeItem = (id: string) => setItems((prev) => prev.filter((i) => i.id !== id));

  const handleSave = async () => {
    if (!userId) return;
    const validItems = items.filter((i) => i.foodName.trim());
    if (validItems.length === 0) {
      toast.error("음식 이름을 입력해주세요");
      return;
    }
    setSaving(true);

    for (const item of validItems) {
      let photoUrl = "";
      if (item.photoFile) {
        const ext = item.photoFile.name.split(".").pop();
        const path = `${userId}/${Date.now()}-${item.id}.${ext}`;
        const { error: uploadErr } = await supabase.storage.from("meal-photos").upload(path, item.photoFile);
        if (!uploadErr) {
          const { data: urlData } = supabase.storage.from("meal-photos").getPublicUrl(path);
          photoUrl = urlData.publicUrl;
        }
      }
      await supabase.from("meal_logs").insert({
        user_id: userId,
        meal_type: item.mealType,
        food_name: item.foodName,
        calories: item.calories ? parseInt(item.calories) : 0,
        carbs: item.carbs ? parseFloat(item.carbs) : 0,
        protein: item.protein ? parseFloat(item.protein) : 0,
        fat: item.fat ? parseFloat(item.fat) : 0,
        notes: item.notes,
        photo_url: photoUrl,
        log_date: logDate,
      });
    }
    toast.success(`${validItems.length}개 식단이 기록되었습니다! 🍽️`);

    // Give meal XP (only for own logs, once per day)
    if (!targetUserId || targetUserId === user?.id) {
      const awarded = await rewardMealLog();
      if (awarded) sessionStorage.setItem("meal_completed", "true");
      // Check calorie/macro goal achievement
      await checkCalorieGoal();
    }

    setItems([createEmptyItem()]);
    setAiAnalysis(null);
    setPhotoAnalysisFile(null);
    setPhotoAnalysisPreview(null);
    setSaving(false);
    onSaved?.();
  };

  return (
    <div className="glass-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <Utensils className="w-5 h-5 text-primary" />
        <h3 className="font-display font-semibold text-foreground">식단 기록</h3>
      </div>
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
        {items.map((item, idx) => (
          <div key={item.id} className="p-4 rounded-lg bg-secondary/30 border border-border space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground">식단 #{idx + 1}</span>
              {items.length > 1 && (
                <button onClick={() => removeItem(item.id)} className="text-muted-foreground hover:text-destructive">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="flex gap-2 flex-wrap">
              {MEAL_TYPES.map((mt) => (
                <button
                  key={mt.value}
                  onClick={() => updateItem(item.id, { mealType: mt.value })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    item.mealType === mt.value
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {mt.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={item.foodName}
              onChange={(e) => { updateItem(item.id, { foodName: e.target.value }); setAiAnalysis(null); }}
              placeholder="음식 이름 (예: 닭가슴살, 현미밥, 라면)"
              className="w-full px-3 py-2.5 rounded-lg bg-card border border-border text-foreground text-base placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              style={{ fontSize: "16px" }}
            />
            <div className="flex gap-2">
              <input type="number" value={item.calories} onChange={(e) => updateItem(item.id, { calories: e.target.value })} placeholder="칼로리"
                className="flex-1 px-3 py-2.5 rounded-lg bg-card border border-border text-foreground text-base placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" style={{ fontSize: "16px" }} />
              <input type="text" value={item.notes} onChange={(e) => updateItem(item.id, { notes: e.target.value })} placeholder="메모 (선택)"
                className="flex-1 px-3 py-2.5 rounded-lg bg-card border border-border text-foreground text-base placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" style={{ fontSize: "16px" }} />
            </div>
            <div className="flex gap-2">
              <input type="number" value={item.carbs} onChange={(e) => updateItem(item.id, { carbs: e.target.value })} placeholder="탄수화물(g)"
                className="flex-1 px-3 py-2 rounded-lg bg-card border border-border text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" style={{ fontSize: "16px" }} />
              <input type="number" value={item.protein} onChange={(e) => updateItem(item.id, { protein: e.target.value })} placeholder="단백질(g)"
                className="flex-1 px-3 py-2 rounded-lg bg-card border border-border text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" style={{ fontSize: "16px" }} />
              <input type="number" value={item.fat} onChange={(e) => updateItem(item.id, { fat: e.target.value })} placeholder="지방(g)"
                className="flex-1 px-3 py-2 rounded-lg bg-card border border-border text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" style={{ fontSize: "16px" }} />
            </div>
            {item.photoPreview ? (
              <div className="relative inline-block">
                <img src={item.photoPreview} alt="음식 사진" className="w-full max-h-36 object-cover rounded-lg" />
                <button onClick={() => removePhoto(item.id)} className="absolute top-2 right-2 w-6 h-6 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-border text-muted-foreground hover:text-foreground hover:border-primary/30 transition-colors cursor-pointer text-xs">
                <Camera className="w-4 h-4" /> 사진 추가
                <input type="file" accept="image/*" onChange={(e) => handlePhotoChange(item.id, e)} className="hidden" />
              </label>
            )}
          </div>
        ))}

        <button onClick={addItem} className="w-full py-2.5 rounded-xl border border-dashed border-primary/30 text-primary hover:bg-primary/5 transition-colors flex items-center justify-center gap-2 text-sm font-medium">
          <Plus className="w-4 h-4" /> 식단 추가
        </button>

        {/* AI Text Analyze Button */}
        <button
          onClick={analyzeWithAI}
          disabled={aiLoading || items.every((i) => !i.foodName.trim())}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-primary/80 to-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {aiLoading ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> AI 영양 분석 중...</>
          ) : (
            <><Sparkles className="w-4 h-4" /> AI 영양 분석하기</>
          )}
        </button>

        {/* Photo Analysis Section */}
        <div className="p-4 rounded-xl bg-secondary/30 border border-border space-y-3">
          <div className="flex items-center gap-2">
            <ImagePlus className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold text-foreground">📷 사진으로 분석하기</span>
          </div>
          {photoAnalysisPreview ? (
            <div className="relative">
              <img src={photoAnalysisPreview} alt="분석할 사진" className="w-full max-h-48 object-cover rounded-lg" />
              <button
                onClick={() => { setPhotoAnalysisFile(null); setPhotoAnalysisPreview(null); setAiAnalysis(null); }}
                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <label className="flex items-center gap-2 px-4 py-3 rounded-lg border border-dashed border-primary/30 text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors cursor-pointer text-sm">
              <Camera className="w-5 h-5" /> 음식 사진을 업로드하세요
              <input type="file" accept="image/*" onChange={handlePhotoAnalysisSelect} className="hidden" />
            </label>
          )}
          {photoAnalysisFile && (
            <button
              onClick={analyzePhotoWithAI}
              disabled={photoAnalyzing}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-primary/80 to-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
            >
              {photoAnalyzing ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> AI 사진 분석 중...</>
              ) : (
                <><Sparkles className="w-4 h-4" /> 사진 분석하기</>
              )}
            </button>
          )}
        </div>

        {/* AI Analysis Results */}
        {aiAnalysis && (
          <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="font-semibold text-foreground text-sm">AI 영양 분석 결과</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left py-2 pr-2 text-muted-foreground font-medium">음식</th>
                    <th className="text-right py-2 px-1 text-muted-foreground font-medium">칼로리</th>
                    <th className="text-right py-2 px-1 text-muted-foreground font-medium">탄수화물</th>
                    <th className="text-right py-2 px-1 text-muted-foreground font-medium">단백질</th>
                    <th className="text-right py-2 pl-1 text-muted-foreground font-medium">지방</th>
                  </tr>
                </thead>
                <tbody>
                  {aiAnalysis.items.map((item, i) => (
                    <tr key={i} className="border-b border-border/30">
                      <td className="py-2 pr-2 text-foreground font-medium">{item.name}</td>
                      <td className="text-right py-2 px-1 text-primary font-semibold">{item.calories}kcal</td>
                      <td className="text-right py-2 px-1 text-muted-foreground">{item.carbs}g</td>
                      <td className="text-right py-2 px-1 text-muted-foreground">{item.protein}g</td>
                      <td className="text-right py-2 pl-1 text-muted-foreground">{item.fat}g</td>
                    </tr>
                  ))}
                  {aiAnalysis.items.length > 1 && (
                    <tr className="font-semibold">
                      <td className="py-2 pr-2 text-foreground">총합</td>
                      <td className="text-right py-2 px-1 text-primary">{aiAnalysis.total.calories}kcal</td>
                      <td className="text-right py-2 px-1 text-foreground">{aiAnalysis.total.carbs}g</td>
                      <td className="text-right py-2 px-1 text-foreground">{aiAnalysis.total.protein}g</td>
                      <td className="text-right py-2 pl-1 text-foreground">{aiAnalysis.total.fat}g</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {aiAnalysis.advice && (
              <div className="p-3 rounded-lg bg-secondary/50 border border-border/50">
                <p className="text-xs text-foreground leading-relaxed">💡 <strong>트레이너 조언:</strong> {aiAnalysis.advice}</p>
              </div>
            )}
            <button
              onClick={applyAiResults}
              className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" /> 분석 결과 적용하기
            </button>
          </div>
        )}

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full py-3 rounded-xl gradient-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <Save className="w-4 h-4" /> {saving ? "저장 중..." : `식단 저장 (${items.filter((i) => i.foodName.trim()).length}개)`}
        </button>
      </div>
    </div>
  );
};
export default MealLogInput;
