import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Camera, Sparkles, Loader2, Check, X, ImagePlus,
  Barcode, Search, CheckCircle,
} from "lucide-react";
import { useGamification } from "@/hooks/useGamification";

interface AiNutrition { name: string; calories: number; carbs: number; protein: number; fat: number; }
interface AiAnalysis { items: AiNutrition[]; total: AiNutrition; advice: string; }
interface FoodProduct { name: string; calories: number; protein: number; carbs: number; fat: number; }

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const MEAL_TYPES = [
  { value: "breakfast", label: "🌅 아침" },
  { value: "lunch",     label: "☀️ 점심" },
  { value: "dinner",    label: "🌙 저녁" },
];

function getLocalDateString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const getNextMealType = async (userId: string): Promise<string> => {
  const today = getLocalDateString();
  const { data } = await supabase.from("meal_logs").select("meal_type").eq("user_id", userId).eq("log_date", today);
  const existing = new Set((data || []).map((m: any) => m.meal_type));
  for (const mt of ["breakfast", "lunch", "dinner"] as const) {
    if (!existing.has(mt)) return mt;
  }
  return "dinner";
};

type InputMode = "photo" | "barcode";

const QuickPhotoMealAdd = ({ targetUserId, onSaved }: { targetUserId: string; onSaved?: () => void }) => {
  const { user } = useAuth();
  const { rewardMealLog, checkCalorieGoal } = useGamification();

  // 공통
  const [mealType, setMealType] = useState("breakfast");
  const [inputMode, setInputMode] = useState<InputMode>("photo");
  const [saving, setSaving] = useState(false);

  // 음식 사진 모드
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<AiAnalysis | null>(null);

  // 바코드 모드
  const [scanning, setScanning] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState("");
  const [barcodeLoading, setBarcodeLoading] = useState(false);
  const [product, setProduct] = useState<FoodProduct | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [showManual, setShowManual] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const userId = targetUserId || user?.id;

  useEffect(() => {
    if (userId) getNextMealType(userId).then(setMealType);
  }, [userId]);

  // 카메라 정리 (모드 전환 시)
  const stopCamera = useCallback(() => {
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    if (streamRef.current) { streamRef.current.getTracks().forEach((t) => t.stop()); streamRef.current = null; }
    if (videoRef.current) videoRef.current.srcObject = null;
    setScanning(false);
  }, []);

  useEffect(() => {
    return () => stopCamera(); // 컴포넌트 언마운트 시 정리
  }, [stopCamera]);

  // 바코드 카메라 시작
  const startBarcodeCamera = async () => {
    setShowManual(false);
    setProduct(null);
    setBarcodeInput("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      setScanning(true);

      // videoRef가 렌더링된 후 stream 연결
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (videoRef.current) videoRef.current.srcObject = stream;
        });
      });

      if (!("BarcodeDetector" in window)) {
        toast("카메라 바코드 인식이 지원되지 않습니다. 번호를 직접 입력해 주세요.", { duration: 4000 });
        stopCamera();
        setShowManual(true);
        return;
      }

      const detector = new (window as any).BarcodeDetector({
        formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128"],
      });

      intervalRef.current = setInterval(async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) return;
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes.length > 0) {
            const code = codes[0].rawValue as string;
            stopCamera();
            setBarcodeInput(code);
            await fetchProduct(code);
          }
        } catch {}
      }, 600);
    } catch {
      toast.error("카메라 접근 권한이 필요합니다. 번호를 직접 입력해 주세요.");
      stopCamera();
      setShowManual(true);
    }
  };

  // Open Food Facts 바코드 조회
  const fetchProduct = async (code: string) => {
    if (!code.trim()) return;
    setBarcodeLoading(true);
    setProduct(null);
    try {
      const res = await fetch(`https://world.openfoodfacts.org/api/v0/product/${code.trim()}.json`);
      const json = await res.json();
      if (json.status !== 1 || !json.product) {
        toast.error("제품 정보를 찾을 수 없습니다. 다른 바코드를 시도하거나 직접 입력해 주세요.");
        setBarcodeLoading(false);
        return;
      }
      const p = json.product;
      const n = p.nutriments || {};
      setProduct({
        name: p.product_name_ko || p.product_name || "알 수 없는 제품",
        calories: Math.round(n["energy-kcal_100g"] || n["energy-kcal"] || 0),
        protein: Math.round((n.proteins_100g || 0) * 10) / 10,
        carbs: Math.round((n.carbohydrates_100g || 0) * 10) / 10,
        fat: Math.round((n.fat_100g || 0) * 10) / 10,
      });
    } catch {
      toast.error("제품 검색 중 오류가 발생했습니다");
    }
    setBarcodeLoading(false);
  };

  // 모드 전환
  const switchMode = (m: InputMode) => {
    stopCamera();
    setProduct(null);
    setBarcodeInput("");
    setShowManual(false);
    setFile(null);
    setPreview(null);
    setAnalysis(null);
    setInputMode(m);
  };

  // 음식 사진 선택
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) { setFile(f); setPreview(URL.createObjectURL(f)); setAnalysis(null); }
  };

  // AI 음식 분석
  const handleAnalyze = async () => {
    if (!file) return;
    setAnalyzing(true);
    try {
      const base64 = await fileToBase64(file);
      const { data, error } = await supabase.functions.invoke("estimate-calories", { body: { photoBase64: base64 } });
      if (error) throw error;
      if (data?.items) setAnalysis(data as AiAnalysis);
      else toast.error("사진 분석 결과를 가져오지 못했습니다");
    } catch (e: any) {
      if (e?.message?.includes("429")) toast.error("요청이 너무 많습니다. 잠시 후 다시 시도해주세요.");
      else toast.error("사진 분석 중 오류가 발생했습니다");
    }
    setAnalyzing(false);
  };

  // 음식 사진 분석 결과 저장
  const handleApplyPhoto = async () => {
    if (!analysis || !userId) return;
    setSaving(true);
    for (const item of analysis.items) {
      await supabase.from("meal_logs").insert({
        user_id: userId, meal_type: mealType,
        food_name: item.name, calories: item.calories,
        carbs: item.carbs, protein: item.protein, fat: item.fat,
        log_date: getLocalDateString(),
      });
    }
    const label = MEAL_TYPES.find((m) => m.value === mealType)?.label || mealType;
    toast.success(`${label} - ${analysis.items.length}개 식단이 추가되었습니다! 🍽️`);
    if (!targetUserId || targetUserId === user?.id) {
      const awarded = await rewardMealLog();
      if (awarded) sessionStorage.setItem("meal_completed", "true");
      await checkCalorieGoal();
    }
    setFile(null); setPreview(null); setAnalysis(null);
    setSaving(false);
    onSaved?.();
  };

  // 바코드 제품 저장
  const handleApplyBarcode = async () => {
    if (!product || !userId) return;
    setSaving(true);
    const qty = parseFloat(quantity) || 1;
    const { error } = await supabase.from("meal_logs").insert({
      user_id: userId, meal_type: mealType,
      food_name: product.name,
      calories: Math.round(product.calories * qty),
      protein: Math.round(product.protein * qty * 10) / 10,
      carbs: Math.round(product.carbs * qty * 10) / 10,
      fat: Math.round(product.fat * qty * 10) / 10,
      log_date: getLocalDateString(),
    });
    if (error) { toast.error("저장 실패"); setSaving(false); return; }
    const label = MEAL_TYPES.find((m) => m.value === mealType)?.label || mealType;
    toast.success(`${label} - ${product.name} 기록 완료!`);
    if (!targetUserId || targetUserId === user?.id) {
      const awarded = await rewardMealLog();
      if (awarded) sessionStorage.setItem("meal_completed", "true");
      await checkCalorieGoal();
    }
    setProduct(null); setBarcodeInput(""); setQuantity("1"); setScanning(false); setShowManual(false);
    setSaving(false);
    onSaved?.();
  };

  return (
    <div className="glass-card p-5 space-y-4">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <ImagePlus className="w-4 h-4 text-primary" />
          </div>
          <div>
            <h3 className="font-display font-semibold text-foreground text-sm">식단 바로 추가</h3>
            <p className="text-xs text-muted-foreground">사진 촬영 또는 바코드 스캔</p>
          </div>
        </div>
      </div>

      {/* 입력 모드 탭 */}
      <div className="flex gap-1 p-0.5 bg-secondary rounded-lg">
        <button
          onClick={() => switchMode("photo")}
          className={`flex-1 text-xs py-1.5 rounded-md transition-all flex items-center justify-center gap-1.5 ${inputMode === "photo" ? "bg-card text-foreground shadow-sm font-medium" : "text-muted-foreground"}`}
        >
          <Camera className="w-3.5 h-3.5" /> 음식 사진
        </button>
        <button
          onClick={() => switchMode("barcode")}
          className={`flex-1 text-xs py-1.5 rounded-md transition-all flex items-center justify-center gap-1.5 ${inputMode === "barcode" ? "bg-card text-foreground shadow-sm font-medium" : "text-muted-foreground"}`}
        >
          <Barcode className="w-3.5 h-3.5" /> 바코드
        </button>
      </div>

      {/* 식사 구분 선택 */}
      <div className="flex gap-2">
        {MEAL_TYPES.map((mt) => (
          <button
            key={mt.value}
            onClick={() => setMealType(mt.value)}
            className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${
              mealType === mt.value ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"
            }`}
          >
            {mt.label}
          </button>
        ))}
      </div>

      {/* ===== 음식 사진 모드 ===== */}
      {inputMode === "photo" && (
        <>
          {!preview ? (
            <div className="flex gap-3">
              <label className="flex-1 flex flex-col items-center gap-2 px-4 py-6 rounded-xl border-2 border-dashed border-primary/30 text-muted-foreground hover:text-foreground hover:border-primary/50 hover:bg-primary/5 transition-all cursor-pointer">
                <Camera className="w-8 h-8 text-primary/60" />
                <span className="text-sm font-medium">📸 사진 촬영</span>
                <input type="file" accept="image/*" capture="environment" onChange={handleFileSelect} className="hidden" />
              </label>
              <label className="flex-1 flex flex-col items-center gap-2 px-4 py-6 rounded-xl border-2 border-dashed border-primary/30 text-muted-foreground hover:text-foreground hover:border-primary/50 hover:bg-primary/5 transition-all cursor-pointer">
                <ImagePlus className="w-8 h-8 text-primary/60" />
                <span className="text-sm font-medium">🖼️ 앨범에서 선택</span>
                <input type="file" accept="image/*" onChange={handleFileSelect} className="hidden" />
              </label>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="relative">
                <img src={preview} alt="음식 사진" className="w-full max-h-48 object-cover rounded-xl" />
                <button
                  onClick={() => { setFile(null); setPreview(null); setAnalysis(null); }}
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {!analysis && (
                <button
                  onClick={handleAnalyze}
                  disabled={analyzing}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-primary/80 to-primary text-primary-foreground font-semibold hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {analyzing ? <><Loader2 className="w-4 h-4 animate-spin" /> AI 분석 중...</> : <><Sparkles className="w-4 h-4" /> AI 영양 분석하기</>}
                </button>
              )}

              {analysis && (
                <div className="space-y-3">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-border/50">
                          <th className="text-left py-2 pr-2 text-muted-foreground font-medium">음식</th>
                          <th className="text-right py-2 px-1 text-muted-foreground font-medium">칼로리</th>
                          <th className="text-right py-2 px-1 text-muted-foreground font-medium">탄</th>
                          <th className="text-right py-2 px-1 text-muted-foreground font-medium">단</th>
                          <th className="text-right py-2 pl-1 text-muted-foreground font-medium">지</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analysis.items.map((item, i) => (
                          <tr key={i} className="border-b border-border/30">
                            <td className="py-2 pr-2 text-foreground font-medium">{item.name}</td>
                            <td className="text-right py-2 px-1 text-primary font-semibold">{item.calories}</td>
                            <td className="text-right py-2 px-1 text-muted-foreground">{item.carbs}g</td>
                            <td className="text-right py-2 px-1 text-muted-foreground">{item.protein}g</td>
                            <td className="text-right py-2 pl-1 text-muted-foreground">{item.fat}g</td>
                          </tr>
                        ))}
                        {analysis.items.length > 1 && (
                          <tr className="font-semibold">
                            <td className="py-2 pr-2 text-foreground">총합</td>
                            <td className="text-right py-2 px-1 text-primary">{analysis.total.calories}kcal</td>
                            <td className="text-right py-2 px-1 text-foreground">{analysis.total.carbs}g</td>
                            <td className="text-right py-2 px-1 text-foreground">{analysis.total.protein}g</td>
                            <td className="text-right py-2 pl-1 text-foreground">{analysis.total.fat}g</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  {analysis.advice && (
                    <div className="p-3 rounded-lg bg-secondary/50 border border-border/50">
                      <p className="text-xs text-foreground leading-relaxed">💡 {analysis.advice}</p>
                    </div>
                  )}
                  <button
                    onClick={handleApplyPhoto}
                    disabled={saving}
                    className="w-full py-3 rounded-xl gradient-primary text-primary-foreground font-semibold hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> 저장 중...</> : <><Check className="w-4 h-4" /> {MEAL_TYPES.find((m) => m.value === mealType)?.label} 식단에 추가</>}
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* ===== 바코드 모드 ===== */}
      {inputMode === "barcode" && (
        <div className="space-y-3">
          {!scanning && !product && !showManual && (
            <button
              onClick={startBarcodeCamera}
              className="w-full py-5 rounded-xl border-2 border-dashed border-primary/30 hover:border-primary/50 hover:bg-primary/5 flex flex-col items-center gap-2 transition-all"
            >
              <Barcode className="w-8 h-8 text-primary/60" />
              <span className="text-sm font-medium text-foreground">카메라로 바코드 스캔</span>
              <span className="text-xs text-muted-foreground">제품 뒷면의 바코드에 카메라를 대주세요</span>
            </button>
          )}

          {/* 카메라 뷰 */}
          {scanning && (
            <div className="relative rounded-xl overflow-hidden bg-black" style={{ aspectRatio: "4/3" }}>
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
              {/* 스캔 가이드 박스 */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="relative w-56 h-32">
                  <div className="absolute inset-0 border-2 border-primary/80 rounded-lg" />
                  {/* 모서리 강조 */}
                  {[["top-0 left-0", "border-t-2 border-l-2"], ["top-0 right-0", "border-t-2 border-r-2"],
                    ["bottom-0 left-0", "border-b-2 border-l-2"], ["bottom-0 right-0", "border-b-2 border-r-2"]].map(([pos, border], i) => (
                    <div key={i} className={`absolute ${pos} w-5 h-5 border-primary ${border} rounded-sm`} />
                  ))}
                  {/* 스캔 라인 애니메이션 */}
                  <div className="absolute left-1 right-1 h-0.5 bg-primary/80 animate-bounce" style={{ top: "50%" }} />
                </div>
              </div>
              <div className="absolute bottom-3 left-0 right-0 text-center">
                <span className="text-xs text-white/90 bg-black/60 px-3 py-1 rounded-full">바코드를 박스 안에 맞춰주세요</span>
              </div>
              <button
                onClick={() => { stopCamera(); setShowManual(true); }}
                className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/50 flex items-center justify-center text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* 직접 입력 버튼 (카메라 스캔 대기 중일 때 하단 표시) */}
          {scanning && !product && (
            <button
              onClick={() => { stopCamera(); setShowManual(true); }}
              className="w-full text-xs text-muted-foreground hover:text-foreground text-center py-1"
            >
              번호 직접 입력하기
            </button>
          )}

          {/* 수동 입력 */}
          {showManual && !product && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">바코드 번호를 입력하세요 (예: 8801234567890)</p>
              <div className="flex gap-2">
                <input
                  type="text" inputMode="numeric"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  placeholder="바코드 번호"
                  className="flex-1 px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  onKeyDown={(e) => e.key === "Enter" && fetchProduct(barcodeInput)}
                  autoFocus
                />
                <button
                  onClick={() => fetchProduct(barcodeInput)}
                  disabled={barcodeLoading || !barcodeInput.trim()}
                  className="px-3 py-2 rounded-lg bg-primary text-primary-foreground disabled:opacity-50"
                >
                  {barcodeLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                </button>
              </div>
              <button
                onClick={startBarcodeCamera}
                className="w-full text-xs text-primary hover:text-primary/80 text-center py-1"
              >
                카메라로 다시 스캔하기
              </button>
            </div>
          )}

          {barcodeLoading && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground justify-center py-2">
              <Loader2 className="w-4 h-4 animate-spin" /> 제품 정보 검색 중...
            </div>
          )}

          {/* 바코드 검색 결과 */}
          {product && (
            <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">{product.name}</p>
                    <p className="text-xs text-muted-foreground">100g 기준</p>
                  </div>
                </div>
                <button onClick={() => { setProduct(null); setBarcodeInput(""); }} className="text-muted-foreground hover:text-foreground flex-shrink-0">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { label: "칼로리", value: `${product.calories}kcal`, color: "text-orange-500" },
                  { label: "단백질", value: `${product.protein}g`, color: "text-blue-500" },
                  { label: "탄수화물", value: `${product.carbs}g`, color: "text-yellow-500" },
                  { label: "지방", value: `${product.fat}g`, color: "text-red-500" },
                ].map(({ label, value, color }) => (
                  <div key={label} className="text-center p-2 rounded-lg bg-secondary/50">
                    <div className={`text-xs font-bold ${color}`}>{value}</div>
                    <div className="text-[10px] text-muted-foreground">{label}</div>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">수량(인분):</span>
                <input
                  type="number" inputMode="decimal"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  step="0.5" min="0.5"
                  className="w-16 px-2 py-1 rounded-lg bg-secondary border border-border text-foreground text-sm text-center focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <button
                onClick={handleApplyBarcode}
                disabled={saving}
                className="w-full py-2.5 rounded-xl gradient-primary text-primary-foreground font-semibold text-sm disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {MEAL_TYPES.find((m) => m.value === mealType)?.label} 식단에 추가
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default QuickPhotoMealAdd;
