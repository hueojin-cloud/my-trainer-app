import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Camera, X, TrendingUp } from "lucide-react";

const MILESTONES = [
  { key: "3", label: "3개월" },
  { key: "6", label: "6개월" },
  { key: "9", label: "9개월" },
  { key: "12", label: "12개월" },
];

interface AfterPhotosProps {
  userId: string;
  afterPhotos: Record<string, string[]>;
  canEdit: boolean;
  onUpdate: (updated: Record<string, string[]>) => void;
}

const AfterPhotos = ({ userId, afterPhotos, canEdit, onUpdate }: AfterPhotosProps) => {
  const [uploading, setUploading] = useState<string | null>(null);

  const handleUpload = async (milestone: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const current = afterPhotos[milestone] || [];
    if (current.length + files.length > 4) {
      toast.error("각 기간별 최대 4장까지 업로드 가능합니다");
      return;
    }
    setUploading(milestone);
    const newUrls: string[] = [];
    for (const file of files) {
      const ext = file.name.split(".").pop();
      const path = `${userId}/after-${milestone}m-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from("before-photos").upload(path, file);
      if (error) { toast.error("업로드 실패"); continue; }
      const { data: urlData } = supabase.storage.from("before-photos").getPublicUrl(path);
      newUrls.push(urlData.publicUrl);
    }
    const updated = { ...afterPhotos, [milestone]: [...current, ...newUrls] };
    const { error } = await supabase
      .from("profiles")
      .update({ after_photos: updated } as any)
      .eq("user_id", userId);
    if (error) toast.error("저장 실패");
    else {
      onUpdate(updated);
      toast.success("After 사진이 추가되었습니다");
    }
    setUploading(null);
  };

  const handleRemove = async (milestone: string, idx: number) => {
    const current = afterPhotos[milestone] || [];
    const updated = { ...afterPhotos, [milestone]: current.filter((_, i) => i !== idx) };
    const { error } = await supabase
      .from("profiles")
      .update({ after_photos: updated } as any)
      .eq("user_id", userId);
    if (error) toast.error("삭제 실패");
    else {
      onUpdate(updated);
      toast.success("사진이 삭제되었습니다");
    }
  };

  return (
    <div className="glass-card p-6">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="w-5 h-5 text-primary" />
        <h2 className="text-lg font-display font-semibold text-foreground">After 사진 (변화 기록)</h2>
      </div>
      <p className="text-sm text-muted-foreground mb-5">3개월 단위로 변화 과정을 기록하세요 📸</p>

      <div className="space-y-5">
        {MILESTONES.map(({ key, label }) => {
          const photos = afterPhotos[key] || [];
          return (
            <div key={key}>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">{label}</span>
                <span className="text-[10px] text-muted-foreground">{photos.length}/4</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {photos.map((url, idx) => (
                  <div key={idx} className="relative aspect-[3/4] rounded-lg overflow-hidden border border-border">
                    <img src={url} alt={`After ${label} ${idx + 1}`} className="w-full h-full object-cover" />
                    {canEdit && (
                      <button
                        onClick={() => handleRemove(key, idx)}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
                {canEdit && photos.length < 4 && (
                  <label className="aspect-[3/4] rounded-lg border border-dashed border-border hover:border-primary/30 transition-colors cursor-pointer flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-foreground">
                    <Camera className="w-5 h-5" />
                    <span className="text-[10px] font-medium">{uploading === key ? "..." : "추가"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => handleUpload(key, e)}
                      className="hidden"
                      disabled={uploading === key}
                    />
                  </label>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AfterPhotos;
