import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Camera, X, Sparkles, Loader2, Pencil, Trash2, Check } from "lucide-react";

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

function getLocalDateString(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

interface BodyRecord {
  id: string;
  measurement_date: string;
  weight: number | null;
  skeletal_muscle_mass: number | null;
  body_fat: number | null;
  bmr: number | null;
}

const BodyCompositionForm = ({ onBmrChange, targetUserId }: { onBmrChange?: (bmr: string) => void; targetUserId?: string }) => {
  const { user } = useAuth();
  const userId = targetUserId || user?.id;
  const [weight, setWeight] = useState("");
  const [muscleMass, setMuscleMass] = useState("");
  const [bodyFat, setBodyFat] = useState("");
  const [bmr, setBmr] = useState("");
  const [bodyFatRate, setBodyFatRate] = useState("");
  const [date, setDate] = useState(getLocalDateString());
  const [saving, setSaving] = useState(false);

  // InBody photo analysis
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  // Existing records
  const [records, setRecords] = useState<BodyRecord[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState({ weight: "", muscleMass: "", bodyFat: "", bmr: "", date: "" });

  const fetchRecords = async () => {
    if (!userId) return;
    const { data } = await supabase
      .from("body_compositions")
      .select("id, measurement_date, weight, skeletal_muscle_mass, body_fat, bmr")
      .eq("user_id", userId)
      .order("measurement_date", { ascending: false })
      .limit(20);
    setRecords(data || []);
  };

  useEffect(() => { fetchRecords(); }, [userId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setSaving(true);
    const { error } = await supabase.from("body_compositions").insert({
      user_id: userId,
      weight: weight ? parseFloat(weight) : null,
      skeletal_muscle_mass: muscleMass ? parseFloat(muscleMass) : null,
      body_fat: bodyFat ? parseFloat(bodyFat) : null,
      bmr: bmr ? parseFloat(bmr) : null,
      measurement_date: date,
    } as any);
    if (error) toast.error("저장 실패: " + error.message);
    else {
      toast.success("체성분 기록이 저장되었습니다!");
      setWeight(""); setMuscleMass(""); setBodyFat(""); setBmr(""); setBodyFatRate("");
      fetchRecords();
    }
    setSaving(false);
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const analyzeInBodyPhoto = async () => {
    if (!photoFile) return;
    setAnalyzing(true);
    try {
      const base64 = await fileToBase64(photoFile);
      const { data, error } = await supabase.functions.invoke("estimate-calories", {
        body: { inbodyPhoto: base64 },
      });
      if (error) throw error;
      if (data?.weight) setWeight(String(data.weight));
      if (data?.skeletal_muscle_mass) setMuscleMass(String(data.skeletal_muscle_mass));
      if (data?.body_fat) setBodyFat(String(data.body_fat));
      if (data?.bmr) { setBmr(String(data.bmr)); onBmrChange?.(String(data.bmr)); }
      if (data?.body_fat_rate) setBodyFatRate(String(data.body_fat_rate));
      toast.success("인바디 사진 분석이 완료되었습니다!");
    } catch (e: any) {
      toast.error("인바디 사진 분석 중 오류가 발생했습니다");
    }
    setAnalyzing(false);
  };

  const startEdit = (r: BodyRecord) => {
    setEditingId(r.id);
    setEditData({
      weight: r.weight ? String(r.weight) : "",
      muscleMass: r.skeletal_muscle_mass ? String(r.skeletal_muscle_mass) : "",
      bodyFat: r.body_fat ? String(r.body_fat) : "",
      bmr: r.bmr ? String(r.bmr) : "",
      date: r.measurement_date,
    });
  };

  const saveEdit = async () => {
    if (!editingId) return;
    const { error } = await supabase.from("body_compositions").update({
      weight: editData.weight ? parseFloat(editData.weight) : null,
      skeletal_muscle_mass: editData.muscleMass ? parseFloat(editData.muscleMass) : null,
      body_fat: editData.bodyFat ? parseFloat(editData.bodyFat) : null,
      bmr: editData.bmr ? parseFloat(editData.bmr) : null,
      measurement_date: editData.date,
    }).eq("id", editingId);
    if (error) toast.error("수정 실패");
    else { toast.success("수정되었습니다"); setEditingId(null); fetchRecords(); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("이 기록을 삭제하시겠습니까?")) return;
    const { error } = await supabase.from("body_compositions").delete().eq("id", id);
    if (error) toast.error("삭제 실패");
    else { toast.success("삭제되었습니다"); fetchRecords(); }
  };

  const fields = [
    { label: "체중 (kg)", value: weight, setter: setWeight },
    { label: "골격근량 (kg)", value: muscleMass, setter: setMuscleMass },
    { label: "체지방량 (kg)", value: bodyFat, setter: setBodyFat },
    { label: "기초대사량 (kcal)", value: bmr, setter: (v: string) => { setBmr(v); onBmrChange?.(v); } },
    { label: "체지방률 (%)", value: bodyFatRate, setter: setBodyFatRate },
  ];

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-sm text-muted-foreground block mb-1">측정 날짜</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-secondary border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {fields.map((f) => (
            <div key={f.label}>
              <label className="text-xs text-muted-foreground block mb-1">{f.label}</label>
              <input
                type="number"
                step="0.1"
                value={f.value}
                onChange={(e) => f.setter(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          ))}
        </div>
        <button
          type="submit"
          disabled={saving}
          className="w-full py-3 rounded-xl gradient-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          {saving ? "저장 중..." : "체성분 기록 추가"}
        </button>

        {/* InBody Photo Analysis */}
        <div className="p-4 rounded-xl bg-secondary/30 border border-border space-y-3 mt-2">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold text-foreground">📷 인바디 사진으로 자동 입력</span>
          </div>
          {photoPreview ? (
            <div className="relative">
              <img src={photoPreview} alt="인바디 사진" className="w-full max-h-48 object-cover rounded-lg" />
              <button
                type="button"
                onClick={() => { setPhotoFile(null); setPhotoPreview(null); }}
                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <label className="flex items-center gap-2 px-4 py-3 rounded-lg border border-dashed border-primary/30 text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors cursor-pointer text-sm">
              <Camera className="w-5 h-5" /> 인바디 결과지 사진을 업로드하세요
              <input type="file" accept="image/*" onChange={handlePhotoSelect} className="hidden" />
            </label>
          )}
          {photoFile && (
            <button
              type="button"
              onClick={analyzeInBodyPhoto}
              disabled={analyzing}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-primary/80 to-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
            >
              {analyzing ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> AI 분석 중...</>
              ) : (
                <><Sparkles className="w-4 h-4" /> 인바디 사진 분석하기</>
              )}
            </button>
          )}
        </div>
      </form>

      {/* Existing Records List */}
      {records.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-muted-foreground">📋 기록 목록</h3>
          {records.map((r) => {
            if (editingId === r.id) {
              return (
                <div key={r.id} className="p-4 rounded-xl bg-secondary/70 border border-primary/20 space-y-3">
                  <input type="date" value={editData.date} onChange={(e) => setEditData({ ...editData, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-card border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" step="0.1" value={editData.weight} onChange={(e) => setEditData({ ...editData, weight: e.target.value })}
                      placeholder="체중(kg)" className="px-3 py-2 rounded-lg bg-card border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                    <input type="number" step="0.1" value={editData.muscleMass} onChange={(e) => setEditData({ ...editData, muscleMass: e.target.value })}
                      placeholder="골격근량(kg)" className="px-3 py-2 rounded-lg bg-card border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                    <input type="number" step="0.1" value={editData.bodyFat} onChange={(e) => setEditData({ ...editData, bodyFat: e.target.value })}
                      placeholder="체지방량(kg)" className="px-3 py-2 rounded-lg bg-card border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                    <input type="number" step="0.1" value={editData.bmr} onChange={(e) => setEditData({ ...editData, bmr: e.target.value })}
                      placeholder="BMR(kcal)" className="px-3 py-2 rounded-lg bg-card border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={saveEdit} className="flex-1 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center gap-1.5">
                      <Check className="w-3.5 h-3.5" /> 저장
                    </button>
                    <button onClick={() => setEditingId(null)} className="flex-1 py-2 rounded-lg bg-secondary text-muted-foreground text-sm flex items-center justify-center gap-1.5">
                      <X className="w-3.5 h-3.5" /> 취소
                    </button>
                  </div>
                </div>
              );
            }
            const fatMass = r.weight && r.body_fat ? ((r.weight * r.body_fat) / 100) : null;
            return (
              <div key={r.id} className="p-3 rounded-xl bg-secondary/30 border border-border/50 flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-foreground">{r.measurement_date}</div>
                  <div className="text-xs text-muted-foreground mt-0.5 flex flex-wrap gap-2">
                    {r.weight && <span>체중 {r.weight}kg</span>}
                    {r.skeletal_muscle_mass && <span>근육 {r.skeletal_muscle_mass}kg</span>}
                    {r.body_fat != null && <span>체지방 {r.body_fat}kg</span>}
                    {r.bmr && <span>BMR {r.bmr}</span>}
                  </div>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button onClick={() => startEdit(r)} className="p-2 rounded-lg bg-secondary/80 text-muted-foreground hover:text-foreground transition-colors">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => handleDelete(r.id)} className="p-2 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default BodyCompositionForm;
