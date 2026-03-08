import { useState } from "react";
import { X, Play } from "lucide-react";

interface PainArea {
  id: string;
  icon: string;
  label: string;
  videoTitle: string;
  videoId: string;
  duration: string;
  message: string;
}

// YouTube Shorts 영상 ID (도구 없이 할 수 있는 맨몸 스트레칭)
// 실제 Shorts URL 예: youtube.com/shorts/VIDEO_ID
const PAIN_AREAS: PainArea[] = [
  {
    id: "neck",
    icon: "🧠",
    label: "목이 뻣뻣해요",
    videoTitle: "목 풀기 맨몸 스트레칭",
    videoId: "XVfeqPGXQXE",
    duration: "60초",
    message: "목 주변 근육을 풀어주면 상체 운동 효율이 올라가요!",
  },
  {
    id: "shoulder",
    icon: "🧘‍♂️",
    label: "어깨가 뻐근해요",
    videoTitle: "어깨 맨몸 스트레칭",
    videoId: "E7wnpNh48ZE",
    duration: "60초",
    message: "어깨 가동 범위를 넓히고 시작하면 부상을 방지할 수 있어요!",
  },
  {
    id: "back",
    icon: "🦴",
    label: "허리가 불편해요",
    videoTitle: "허리 맨몸 스트레칭",
    videoId: "8RUW6K3YYuA",
    duration: "60초",
    message: "허리 부담을 줄여주는 맨몸 움직임으로 척추를 정렬하세요.",
  },
  {
    id: "ankle",
    icon: "🦶",
    label: "발목이 뻐근해요",
    videoTitle: "발목 가동성 스트레칭",
    videoId: "XzBfK2UdRps",
    duration: "60초",
    message: "하체 운동 전 발목 유연성은 필수입니다!",
  },
];

const ConditionCheck = ({ onClose }: { onClose: () => void }) => {
  const [selected, setSelected] = useState<PainArea | null>(null);

  if (selected) {
    return (
      <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex flex-col animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between p-4 pt-safe">
          <div>
            <p className="text-xs text-white/70">맞춤 케어 영상 ✨</p>
            <h2 className="text-sm font-bold text-white">{selected.videoTitle}</h2>
          </div>
          <button
            onClick={() => setSelected(null)}
            className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"
          >
            <X className="w-4 h-4 text-white" />
          </button>
        </div>

        {/* Shorts-style portrait video */}
        <div className="flex-1 flex flex-col items-center justify-center px-4 gap-3">
          {/* Phone-like Shorts frame */}
          <div className="relative w-full max-w-[280px] mx-auto">
            {/* Duration badge */}
            <div className="absolute top-3 left-3 z-10 bg-black/60 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              <Play className="w-2.5 h-2.5 fill-white" />
              {selected.duration}
            </div>
            {/* Shorts label */}
            <div className="absolute top-3 right-3 z-10 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
              Shorts
            </div>
            {/* Portrait video container (9:16) */}
            <div className="w-full aspect-[9/16] rounded-2xl overflow-hidden shadow-2xl border border-white/10">
              <iframe
                src={`https://www.youtube.com/embed/${selected.videoId}?autoplay=1&rel=0&modestbranding=1&playsinline=1&controls=1`}
                title={selected.videoTitle}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>

          <p className="text-xs text-white/70 text-center max-w-xs leading-relaxed px-2">
            {selected.message}
          </p>
        </div>

        {/* CTA Button */}
        <div className="p-4 pb-8">
          <button
            onClick={onClose}
            className="w-full py-3.5 rounded-xl gradient-primary text-primary-foreground font-semibold text-base"
          >
            영상 닫고 운동 시작 💪
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] bg-background/95 backdrop-blur-sm flex flex-col animate-fade-in">
      <div className="flex items-center justify-between p-4">
        <div />
        <button
          onClick={onClose}
          className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center"
        >
          <X className="w-4 h-4 text-foreground" />
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-4 gap-6">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-display font-bold text-foreground">오늘 컨디션 어떠세요? 🤔</h1>
          <p className="text-sm text-muted-foreground">
            불편한 부위를 선택하면 <span className="text-primary font-semibold">1분 맨몸 스트레칭 쇼츠</span>를 추천해 드려요
          </p>
        </div>

        <div className="w-full max-w-sm grid grid-cols-2 gap-3">
          {PAIN_AREAS.map((area) => (
            <button
              key={area.id}
              onClick={() => setSelected(area)}
              className="glass-card p-5 flex flex-col items-center gap-2 hover:border-primary/40 transition-all active:scale-95 relative overflow-hidden"
            >
              {/* Shorts badge */}
              <div className="absolute top-2 right-2 bg-red-500/90 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full">
                SHORTS
              </div>
              <span className="text-3xl">{area.icon}</span>
              <span className="text-sm font-medium text-foreground text-center leading-tight">{area.label}</span>
              <span className="text-[10px] text-muted-foreground">{area.duration} 맨몸</span>
            </button>
          ))}
        </div>

        <button
          onClick={onClose}
          className="mt-2 text-sm text-muted-foreground hover:text-foreground transition-colors underline underline-offset-4"
        >
          컨디션 좋아요! 바로 시작할게요 😊
        </button>
      </div>
    </div>
  );
};

export default ConditionCheck;
