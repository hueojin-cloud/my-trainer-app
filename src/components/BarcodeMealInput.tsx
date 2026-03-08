import { useState, useRef, useEffect } from "react";
import { Barcode, Camera, X, Search, Loader2, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface FoodProduct {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  servingSize: number;
}

const BarcodeMealInput = ({ onSaved }: { onSaved?: () => void }) => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"scan" | "manual">("scan");
  const [barcode, setBarcode] = useState("");
  const [product, setProduct] = useState<FoodProduct | null>(null);
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [quantity, setQuantity] = useState("1");
  const [saving, setSaving] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<any>(null);
  const scanIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 카메라 스캔 시작
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setScanning(true);

      // BarcodeDetector API 지원 여부 확인
      if ("BarcodeDetector" in window) {
        detectorRef.current = new (window as any).BarcodeDetector({
          formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128"],
        });
        scanIntervalRef.current = setInterval(async () => {
          if (!videoRef.current || !detectorRef.current) return;
          try {
            const barcodes = await detectorRef.current.detect(videoRef.current);
            if (barcodes.length > 0) {
              const code = barcodes[0].rawValue;
              stopCamera();
              setBarcode(code);
              searchBarcode(code);
            }
          } catch {}
        }, 500);
      } else {
        toast("이 브라우저는 카메라 스캔을 지원하지 않습니다. 바코드 번호를 직접 입력해 주세요.", { duration: 4000 });
        setMode("manual");
        stopCamera();
      }
    } catch {
      toast.error("카메라 접근 권한이 필요합니다");
      setMode("manual");
    }
  };

  const stopCamera = () => {
    if (scanIntervalRef.current) clearInterval(scanIntervalRef.current);
    if (streamRef.current) { streamRef.current.getTracks().forEach((t) => t.stop()); streamRef.current = null; }
    setScanning(false);
  };

  useEffect(() => {
    if (open && mode === "scan") startCamera();
    else stopCamera();
    return () => stopCamera();
  }, [open, mode]);

  // Open Food Facts API로 바코드 검색
  const searchBarcode = async (code: string) => {
    if (!code.trim()) return;
    setLoading(true);
    setProduct(null);
    try {
      const res = await fetch(`https://world.openfoodfacts.org/api/v0/product/${code.trim()}.json`);
      const json = await res.json();
      if (json.status !== 1 || !json.product) {
        toast.error("제품 정보를 찾을 수 없습니다. 바코드를 확인해 주세요.");
        setLoading(false);
        return;
      }
      const p = json.product;
      const nutriments = p.nutriments || {};
      setProduct({
        name: p.product_name_ko || p.product_name || "알 수 없는 제품",
        calories: Math.round(nutriments["energy-kcal_100g"] || nutriments["energy-kcal"] || 0),
        protein: Math.round((nutriments.proteins_100g || 0) * 10) / 10,
        carbs: Math.round((nutriments.carbohydrates_100g || 0) * 10) / 10,
        fat: Math.round((nutriments.fat_100g || 0) * 10) / 10,
        servingSize: nutriments.serving_size ? parseInt(nutriments.serving_size) || 100 : 100,
      });
    } catch {
      toast.error("제품 검색 중 오류가 발생했습니다");
    }
    setLoading(false);
  };

  const handleSave = async () => {
    if (!user || !product) return;
    setSaving(true);
    const qty = parseFloat(quantity) || 1;
    const today = new Date();
    const logDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    const { error } = await supabase.from("meal_logs").insert({
      user_id: user.id,
      food_name: product.name,
      calories: Math.round(product.calories * qty),
      protein: Math.round(product.protein * qty * 10) / 10,
      carbs: Math.round(product.carbs * qty * 10) / 10,
      fat: Math.round(product.fat * qty * 10) / 10,
      log_date: logDate,
      meal_type: "간식",
    });

    if (error) { toast.error("저장 실패"); setSaving(false); return; }
    toast.success(`${product.name} 식단 기록 완료!`);
    setOpen(false);
    setBarcode("");
    setProduct(null);
    setQuantity("1");
    onSaved?.();
    setSaving(false);
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-full py-3 rounded-xl border border-dashed border-primary/30 text-primary hover:bg-primary/5 transition-colors flex items-center justify-center gap-2 text-sm font-medium"
      >
        <Barcode className="w-4 h-4" />
        바코드로 식단 추가
      </button>
    );
  }

  return (
    <div className="glass-card p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Barcode className="w-5 h-5 text-primary" />
          <h3 className="font-semibold text-foreground text-sm">바코드 식단 추가</h3>
        </div>
        <button onClick={() => { setOpen(false); stopCamera(); }} className="text-muted-foreground hover:text-foreground">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 모드 탭 */}
      <div className="flex gap-1 p-0.5 bg-secondary rounded-lg">
        {(["scan", "manual"] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`flex-1 text-xs py-1.5 rounded-md transition-all ${mode === m ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
          >
            {m === "scan" ? "카메라 스캔" : "직접 입력"}
          </button>
        ))}
      </div>

      {/* 카메라 뷰 */}
      {mode === "scan" && (
        <div className="relative aspect-video rounded-xl overflow-hidden bg-black">
          <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          {scanning && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-48 h-28 border-2 border-primary rounded-lg opacity-70" />
            </div>
          )}
          {scanning && (
            <div className="absolute bottom-2 left-0 right-0 text-center">
              <span className="text-xs text-white/80 bg-black/50 px-3 py-1 rounded-full">바코드를 박스 안에 맞춰주세요</span>
            </div>
          )}
        </div>
      )}

      {/* 수동 입력 */}
      {mode === "manual" && (
        <div className="flex gap-2">
          <input
            type="text" inputMode="numeric"
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            placeholder="바코드 번호 입력 (예: 8801234567890)"
            className="flex-1 px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            onKeyDown={(e) => e.key === "Enter" && searchBarcode(barcode)}
          />
          <button
            onClick={() => searchBarcode(barcode)}
            disabled={loading || !barcode.trim()}
            className="px-3 py-2 rounded-lg bg-primary text-primary-foreground disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          </button>
        </div>
      )}

      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" /> 제품 정보 검색 중...
        </div>
      )}

      {/* 검색 결과 */}
      {product && (
        <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 space-y-3">
          <div className="flex items-start gap-2">
            <CheckCircle className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-foreground">{product.name}</p>
              <p className="text-xs text-muted-foreground">100g 기준</p>
            </div>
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
            onClick={handleSave}
            disabled={saving}
            className="w-full py-2.5 rounded-xl gradient-primary text-primary-foreground font-semibold text-sm disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            식단 기록하기
          </button>
        </div>
      )}
    </div>
  );
};

export default BarcodeMealInput;
