import { useState } from "react";
import { Utensils, Trash2, Image, Pencil, X, Save, Check, Camera } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

interface MealLog {
  id: string;
  meal_type: string;
  food_name: string;
  calories: number;
  carbs?: number;
  protein?: number;
  fat?: number;
  photo_url: string;
  notes: string;
  log_date: string;
  user_id: string;
}

const mealLabel: Record<string, string> = {
  breakfast: "🌅 아침",
  lunch: "☀️ 점심",
  snack: "🍪 간식",
  dinner: "🌙 저녁",
};

const MEAL_TYPES = [
  { value: "breakfast", label: "🌅 아침" },
  { value: "lunch", label: "☀️ 점심" },
  { value: "snack", label: "🍪 간식" },
  { value: "dinner", label: "🌙 저녁" },
];

const MEAL_DISPLAY_ORDER = ["breakfast", "lunch", "snack", "dinner"];

const MealLogList = ({
  meals,
  onRefresh,
}: {
  meals: MealLog[];
  onRefresh: () => void;
}) => {
  const { user, isAdmin } = useAuth();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState({ food_name: "", calories: "", carbs: "", protein: "", fat: "", notes: "", meal_type: "", log_date: "" });
  const [editPhotoFile, setEditPhotoFile] = useState<File | null>(null);
  const [editPhotoPreview, setEditPhotoPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleDelete = async (id: string) => {
    if (!confirm("이 식단 기록을 삭제하시겠습니까?")) return;
    const { error } = await supabase.from("meal_logs").delete().eq("id", id);
    if (error) toast.error("삭제 실패");
    else { toast.success("삭제되었습니다"); onRefresh(); }
  };

  const startEdit = (m: MealLog) => {
    setEditingId(m.id);
    setEditData({
      food_name: m.food_name,
      calories: String(m.calories || ""),
      carbs: String(m.carbs || ""),
      protein: String(m.protein || ""),
      fat: String(m.fat || ""),
      notes: m.notes || "",
      meal_type: m.meal_type,
      log_date: m.log_date,
    });
    setEditPhotoFile(null);
    setEditPhotoPreview(m.photo_url || null);
  };

  const cancelEdit = () => { setEditingId(null); setEditPhotoFile(null); setEditPhotoPreview(null); };

  const handleEditPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) { setEditPhotoFile(file); setEditPhotoPreview(URL.createObjectURL(file)); }
  };

  const saveEdit = async () => {
    if (!editingId) return;
    setSaving(true);

    let photoUrl = editPhotoPreview || "";
    if (editPhotoFile) {
      const ext = editPhotoFile.name.split(".").pop();
      const path = `${user?.id}/${Date.now()}-${editingId}.${ext}`;
      const { error: uploadErr } = await supabase.storage.from("meal-photos").upload(path, editPhotoFile);
      if (!uploadErr) {
        const { data: urlData } = supabase.storage.from("meal-photos").getPublicUrl(path);
        photoUrl = urlData.publicUrl;
      }
    }

    const { error } = await supabase.from("meal_logs").update({
      food_name: editData.food_name,
      calories: editData.calories ? parseInt(editData.calories) : 0,
      carbs: editData.carbs ? parseFloat(editData.carbs) : 0,
      protein: editData.protein ? parseFloat(editData.protein) : 0,
      fat: editData.fat ? parseFloat(editData.fat) : 0,
      notes: editData.notes,
      meal_type: editData.meal_type,
      log_date: editData.log_date,
      photo_url: photoUrl,
    }).eq("id", editingId);
    setSaving(false);
    if (error) toast.error("수정 실패");
    else { toast.success("수정되었습니다"); setEditingId(null); setEditPhotoFile(null); setEditPhotoPreview(null); onRefresh(); }
  };

  // Group by date
  const grouped = meals.reduce<Record<string, MealLog[]>>((acc, m) => {
    if (!acc[m.log_date]) acc[m.log_date] = [];
    acc[m.log_date].push(m);
    return acc;
  }, {});

  if (meals.length === 0) {
    return <p className="text-center text-muted-foreground py-8">식단 기록이 없습니다</p>;
  }

  const renderEditForm = (m: MealLog) => (
    <div key={m.id} className="p-4 rounded-xl bg-secondary/70 border border-primary/20 space-y-3">
      <div className="flex items-center gap-2">
        <label className="text-xs text-muted-foreground">날짜:</label>
        <input type="date" value={editData.log_date} onChange={(e) => setEditData({ ...editData, log_date: e.target.value })}
          className="px-3 py-2 rounded-lg bg-card border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
      </div>
      <div className="flex gap-2 flex-wrap">
        {MEAL_TYPES.map((mt) => (
          <button key={mt.value} onClick={() => setEditData({ ...editData, meal_type: mt.value })}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${editData.meal_type === mt.value ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>
            {mt.label}
          </button>
        ))}
      </div>
      <input type="text" value={editData.food_name} onChange={(e) => setEditData({ ...editData, food_name: e.target.value })}
        placeholder="음식 이름" className="w-full px-3 py-2.5 rounded-lg bg-card border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
      <div className="flex gap-2">
        <input type="number" value={editData.calories} onChange={(e) => setEditData({ ...editData, calories: e.target.value })}
          placeholder="칼로리" className="flex-1 px-3 py-2.5 rounded-lg bg-card border border-border text-foreground text-base focus:outline-none focus:ring-2 focus:ring-primary/30" style={{ fontSize: '16px' }} />
        <input type="text" value={editData.notes} onChange={(e) => setEditData({ ...editData, notes: e.target.value })}
          placeholder="메모" className="flex-1 px-3 py-2.5 rounded-lg bg-card border border-border text-foreground text-base focus:outline-none focus:ring-2 focus:ring-primary/30" style={{ fontSize: '16px' }} />
      </div>
      <div className="flex gap-2">
        <input type="number" value={editData.carbs} onChange={(e) => setEditData({ ...editData, carbs: e.target.value })}
          placeholder="탄수화물(g)" className="flex-1 px-3 py-2 rounded-lg bg-card border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" style={{ fontSize: '16px' }} />
        <input type="number" value={editData.protein} onChange={(e) => setEditData({ ...editData, protein: e.target.value })}
          placeholder="단백질(g)" className="flex-1 px-3 py-2 rounded-lg bg-card border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" style={{ fontSize: '16px' }} />
        <input type="number" value={editData.fat} onChange={(e) => setEditData({ ...editData, fat: e.target.value })}
          placeholder="지방(g)" className="flex-1 px-3 py-2 rounded-lg bg-card border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" style={{ fontSize: '16px' }} />
      </div>
      {editPhotoPreview ? (
        <div className="relative inline-block">
          <img src={editPhotoPreview} alt="사진" className="w-full max-h-36 object-cover rounded-lg" />
          <button onClick={() => { setEditPhotoFile(null); setEditPhotoPreview(null); }}
            className="absolute top-2 right-2 w-6 h-6 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"><X className="w-4 h-4" /></button>
        </div>
      ) : (
        <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-border text-muted-foreground hover:text-foreground hover:border-primary/30 transition-colors cursor-pointer text-xs">
          <Camera className="w-4 h-4" /> 사진 추가/변경
          <input type="file" accept="image/*" onChange={handleEditPhotoChange} className="hidden" />
        </label>
      )}
      <div className="flex gap-2">
        <button onClick={saveEdit} disabled={saving}
          className="flex-1 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center gap-1.5 disabled:opacity-50">
          <Check className="w-3.5 h-3.5" /> {saving ? "저장 중..." : "저장"}
        </button>
        <button onClick={cancelEdit}
          className="flex-1 py-2.5 rounded-lg bg-secondary text-muted-foreground text-sm flex items-center justify-center gap-1.5">
          <X className="w-3.5 h-3.5" /> 취소
        </button>
      </div>
    </div>
  );

  const renderMealItem = (m: MealLog) => {
    const canModify = m.user_id === user?.id || isAdmin;
    return (
      <div key={m.id} className="p-3 rounded-xl bg-secondary/30 border border-border/50">
        <div className="flex items-start gap-3">
          {m.photo_url ? (
            <img src={m.photo_url} alt={m.food_name} className="w-14 h-14 rounded-lg object-cover shrink-0" />
          ) : (
            <div className="w-14 h-14 rounded-lg bg-muted flex items-center justify-center shrink-0">
              <Image className="w-5 h-5 text-muted-foreground" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <span className="font-medium text-sm text-foreground">{m.food_name}</span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs text-primary font-medium">{m.calories} kcal</span>
              {(m.carbs || m.protein || m.fat) && (
                <span className="text-xs text-muted-foreground">
                  탄{m.carbs || 0}g · 단{m.protein || 0}g · 지{m.fat || 0}g
                </span>
              )}
            </div>
            {m.notes && <p className="text-xs text-muted-foreground mt-0.5">{m.notes}</p>}
          </div>
        </div>
        {canModify && (
          <div className="flex gap-2 mt-3 pt-2 border-t border-border/30">
            <button onClick={() => startEdit(m)}
              className="flex-1 py-2 rounded-lg bg-secondary/80 text-muted-foreground hover:text-foreground transition-colors text-xs flex items-center justify-center gap-1">
              <Pencil className="w-3 h-3" /> 수정
            </button>
            <button onClick={() => handleDelete(m.id)}
              className="flex-1 py-2 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors text-xs flex items-center justify-center gap-1">
              <Trash2 className="w-3 h-3" /> 삭제
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {Object.entries(grouped)
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([date, dayMeals]) => {
          const totalCals = dayMeals.reduce((s, m) => s + (m.calories || 0), 0);
          const totalCarbs = dayMeals.reduce((s, m) => s + (m.carbs || 0), 0);
          const totalProtein = dayMeals.reduce((s, m) => s + (m.protein || 0), 0);
          const totalFat = dayMeals.reduce((s, m) => s + (m.fat || 0), 0);

          // Group by meal type within each day
          const mealGroups = dayMeals.reduce<Record<string, MealLog[]>>((acc, m) => {
            if (!acc[m.meal_type]) acc[m.meal_type] = [];
            acc[m.meal_type].push(m);
            return acc;
          }, {});

          return (
            <div key={date} className="glass-card p-5">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Utensils className="w-4 h-4 text-primary" />
                  <span className="font-display font-semibold text-foreground">{date}</span>
                </div>
                <span className="text-sm font-medium text-primary">총 {totalCals} kcal</span>
              </div>
              <div className="flex gap-4 text-xs text-muted-foreground mb-4 px-1">
                <span>탄수화물 <strong className="text-foreground">{totalCarbs.toFixed(1)}g</strong></span>
                <span>단백질 <strong className="text-foreground">{totalProtein.toFixed(1)}g</strong></span>
                <span>지방 <strong className="text-foreground">{totalFat.toFixed(1)}g</strong></span>
              </div>
              <div className="space-y-4">
                {MEAL_DISPLAY_ORDER.filter(mt => mealGroups[mt]).map((mt) => {
                  const groupMeals = mealGroups[mt];
                  const groupCals = groupMeals.reduce((s, m) => s + (m.calories || 0), 0);
                  return (
                    <div key={mt} className="space-y-2">
                      <div className="flex items-center justify-between px-1">
                        <span className="text-sm font-semibold text-foreground">{mealLabel[mt] || mt}</span>
                        <span className="text-xs text-muted-foreground">{groupCals} kcal</span>
                      </div>
                      <div className="space-y-2 pl-2 border-l-2 border-primary/20">
                        {groupMeals.map((m) =>
                          editingId === m.id ? renderEditForm(m) : renderMealItem(m)
                        )}
                      </div>
                    </div>
                  );
                })}
                {/* Show any meal types not in the standard order */}
                {Object.keys(mealGroups)
                  .filter(mt => !MEAL_DISPLAY_ORDER.includes(mt))
                  .map(mt => {
                    const groupMeals = mealGroups[mt];
                    return (
                      <div key={mt} className="space-y-2">
                        <span className="text-sm font-semibold text-foreground px-1">{mealLabel[mt] || mt}</span>
                        <div className="space-y-2 pl-2 border-l-2 border-primary/20">
                          {groupMeals.map((m) =>
                            editingId === m.id ? renderEditForm(m) : renderMealItem(m)
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          );
        })}
    </div>
  );
};

export default MealLogList;
