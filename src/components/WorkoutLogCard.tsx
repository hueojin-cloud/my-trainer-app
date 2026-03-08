import { useState } from "react";
import { WorkoutLog } from "@/types/fitness";
import { MessageSquare, Dumbbell, Image, ChevronDown, ChevronUp, X, Trash2, Pencil, Timer } from "lucide-react";

interface WorkoutLogCardProps {
  log: WorkoutLog;
  canEdit?: boolean;
  onDelete?: (id: string) => void;
  onEdit?: (log: WorkoutLog) => void;
}

const WorkoutLogCard = ({ log, canEdit, onDelete, onEdit }: WorkoutLogCardProps) => {
  const [expanded, setExpanded] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [lightboxIsVideo, setLightboxIsVideo] = useState(false);

  const mediaUrls = log.videoUrl ? log.videoUrl.split(",").filter(Boolean) : [];

  // Separate cardio and weight exercises
  const weightExercises = log.exercises.filter(e => !e.name.startsWith("🏃 "));
  const cardioExercises = log.exercises.filter(e => e.name.startsWith("🏃 "));

  const openLightbox = (url: string, isVideo: boolean) => {
    setLightboxUrl(url);
    setLightboxIsVideo(isVideo);
  };

  return (
    <>
      <div className="glass-card p-4 sm:p-5 animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between cursor-pointer" onClick={() => setExpanded(!expanded)}>
          <div className="flex items-center gap-2">
            <Dumbbell className="w-4 h-4 text-primary" />
            <span className="font-display font-semibold text-foreground">{log.date}</span>
          </div>
          <div className="flex items-center gap-2">
            {cardioExercises.length > 0 && (
              <span className="flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-chart-strength/10 text-chart-strength">
                <Timer className="w-3 h-3" /> 유산소
              </span>
            )}
            {mediaUrls.length > 0 && (
              <span className="flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-chart-strength/10 text-chart-strength">
                <Image className="w-3 h-3" /> {mediaUrls.length}개
              </span>
            )}
            {log.trainerFeedback && (
              <span className="flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-primary/10 text-primary">
                <MessageSquare className="w-3 h-3" /> 피드백
              </span>
            )}
            {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
          </div>
        </div>

        {/* Summary */}
        {!expanded && (
          <p className="text-xs text-muted-foreground truncate mt-2">
            {weightExercises.map(e => e.name).join(", ")}
            {weightExercises.length > 0 && cardioExercises.length > 0 && ", "}
            {cardioExercises.map(e => `${e.name.replace("🏃 ", "")} ${e.sets[0]?.reps}분`).join(", ")}
          </p>
        )}

        {/* Expanded */}
        {expanded && (
          <div className="mt-4 space-y-4">
            {mediaUrls.length > 0 && (
              <div className="grid grid-cols-2 gap-3">
                {mediaUrls.map((url, i) => {
                  const isVideo = !!url.match(/\.(mp4|mov|webm|avi)(\?|$)/i);
                  return isVideo ? (
                    <video key={i} src={url} controls className="w-full aspect-video rounded-xl object-cover bg-muted cursor-pointer" onClick={() => openLightbox(url, true)} />
                  ) : (
                    <img key={i} src={url} alt="운동 사진" className="w-full aspect-video rounded-xl object-cover bg-muted cursor-pointer hover:opacity-90 transition-opacity" onClick={() => openLightbox(url, false)} />
                  );
                })}
              </div>
            )}

            {/* Weight exercises */}
            {weightExercises.length > 0 && (
              <div className="space-y-3">
                {weightExercises.map((exercise, i) => (
                  <div key={i}>
                    <p className="text-sm font-medium text-foreground mb-1">{exercise.name}</p>
                    <div className="flex gap-2 flex-wrap">
                      {exercise.sets.map((set, j) => (
                        <span key={j} className="text-xs px-2 py-1 rounded-md bg-secondary text-secondary-foreground">
                          {set.weight}kg × {set.reps}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Cardio exercises */}
            {cardioExercises.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5">
                  <Timer className="w-3.5 h-3.5 text-chart-strength" />
                  <span className="text-xs font-semibold text-chart-strength">유산소</span>
                </div>
                <div className="flex gap-2 flex-wrap">
                  {cardioExercises.map((ex, i) => (
                    <span key={i} className="text-xs px-2.5 py-1 rounded-md bg-chart-strength/10 text-chart-strength font-medium">
                      {ex.name.replace("🏃 ", "")} {ex.sets[0]?.reps}분
                    </span>
                  ))}
                </div>
              </div>
            )}

            {log.notes && (
              <p className="text-sm text-muted-foreground italic border-l-2 border-primary/30 pl-3">
                {log.notes}
              </p>
            )}

            {log.trainerFeedback && (
              <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                <p className="text-xs text-primary font-medium mb-1">🏋️ 트레이너 피드백</p>
                <p className="text-sm text-foreground">{log.trainerFeedback}</p>
              </div>
            )}

            {canEdit && (
              <div className="flex gap-2 pt-2 border-t border-border/50">
                <button onClick={() => onEdit?.(log)} className="flex-1 py-2.5 rounded-lg bg-secondary text-muted-foreground hover:text-foreground transition-colors text-sm flex items-center justify-center gap-1.5">
                  <Pencil className="w-3.5 h-3.5" /> 수정
                </button>
                <button onClick={() => onDelete?.(log.id)} className="flex-1 py-2.5 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors text-sm flex items-center justify-center gap-1.5">
                  <Trash2 className="w-3.5 h-3.5" /> 삭제
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Lightbox */}
      {lightboxUrl && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setLightboxUrl(null)}>
          <button className="absolute top-4 right-4 text-white/80 hover:text-white" onClick={() => setLightboxUrl(null)}><X className="w-8 h-8" /></button>
          {lightboxIsVideo ? (
            <video src={lightboxUrl} controls autoPlay className="max-w-full max-h-[90vh] rounded-xl" onClick={(e) => e.stopPropagation()} />
          ) : (
            <img src={lightboxUrl} alt="운동 사진" className="max-w-full max-h-[90vh] rounded-xl object-contain" onClick={(e) => e.stopPropagation()} />
          )}
        </div>
      )}
    </>
  );
};

export default WorkoutLogCard;