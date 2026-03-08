import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Camera, X, ArrowRight } from "lucide-react";

interface BeforeAfterPhotosProps {
  userId: string;
  beforePhotos: string[];
  afterPhotos: Record<string, string[]>;
  canEdit: boolean;
  onUpdate: (before: string[], after: Record<string, string[]>) => void;
}

const BeforeAfterPhotos = ({ userId, beforePhotos, afterPhotos, canEdit, onUpdate }: BeforeAfterPhotosProps) => {
  const [uploading, setUploading] = useState<"before" | "after" | null>(null);

  const beforeUrl = beforePhotos[0] || null;
  const afterUrl = afterPhotos?.["latest"]?.[0] || null;

  const handleUpload = async (type: "before" | "after", e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(type);

    const ext = file.name.split(".").pop();
    const path = `${userId}/${type}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("before-photos").upload(path, file);
    if (error) { toast.error("업로드 실패"); setUploading(null); return; }
    const { data: urlData } = supabase.storage.from("before-photos").getPublicUrl(path);
    const url = urlData.publicUrl;

    if (type === "before") {
      const newBefore = [url];
      await supabase.from("profiles").update({ before_photos: newBefore } as any).eq("user_id", userId);
      onUpdate(newBefore, afterPhotos);
    } else {
      const newAfter = { ...afterPhotos, latest: [url] };
      await supabase.from("profiles").update({ after_photos: newAfter } as any).eq("user_id", userId);
      onUpdate(beforePhotos, newAfter);
    }
    toast.success(`${type === "before" ? "Before" : "After"} 사진이 등록되었습니다`);
    setUploading(null);
  };

  const handleRemove = async (type: "before" | "after") => {
    if (type === "before") {
      await supabase.from("profiles").update({ before_photos: [] } as any).eq("user_id", userId);
      onUpdate([], afterPhotos);
    } else {
      const newAfter = { ...afterPhotos, latest: [] };
      await supabase.from("profiles").update({ after_photos: newAfter } as any).eq("user_id", userId);
      onUpdate(beforePhotos, newAfter);
    }
    toast.success("사진이 삭제되었습니다");
  };

  const PhotoSlot = ({ type, url }: { type: "before" | "after"; url: string | null }) => (
    <div className="flex-1 flex flex-col items-center gap-2">
      <span className="text-xs font-bold text-primary uppercase tracking-wider">
        {type === "before" ? "Before" : "After"}
      </span>
      {url ? (
        <div className="relative aspect-[3/4] w-full rounded-xl overflow-hidden border border-border">
          <img src={url} alt={type} className="w-full h-full object-cover" />
          {canEdit && (
            <button
              onClick={() => handleRemove(type)}
              className="absolute top-2 right-2 w-6 h-6 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      ) : canEdit ? (
        <label className="aspect-[3/4] w-full rounded-xl border-2 border-dashed border-border hover:border-primary/40 transition-colors cursor-pointer flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-foreground">
          <Camera className="w-7 h-7" />
          <span className="text-xs font-medium">{uploading === type ? "업로드 중..." : "사진 등록"}</span>
          <input type="file" accept="image/*" onChange={(e) => handleUpload(type, e)} className="hidden" disabled={uploading === type} />
        </label>
      ) : (
        <div className="aspect-[3/4] w-full rounded-xl border border-border bg-secondary/50 flex items-center justify-center text-muted-foreground text-xs">
          미등록
        </div>
      )}
    </div>
  );

  return (
    <div className="glass-card p-6">
      <h2 className="text-lg font-display font-semibold text-foreground mb-4">📸 Before & After</h2>
      <div className="flex items-start gap-3">
        <PhotoSlot type="before" url={beforeUrl} />
        <div className="flex items-center justify-center pt-12">
          <ArrowRight className="w-5 h-5 text-muted-foreground" />
        </div>
        <PhotoSlot type="after" url={afterUrl} />
      </div>
    </div>
  );
};

export default BeforeAfterPhotos;
