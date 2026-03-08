import { useState } from "react";
import { LEVEL_CONFIG, getCharacterStages, getLevelInfo, CHARACTER_INFO, type CharacterType } from "@/lib/gamification";
import { useGamification } from "@/hooks/useGamification";
import { Sparkles, Eye } from "lucide-react";

const ALL_CHARACTERS: CharacterType[] = ["quokka", "chick", "bull", "person"];

const STAGE_LEVELS = [
  { stage: 0, label: "Lv.1-3", levels: [1, 2, 3] },
  { stage: 1, label: "Lv.4-6", levels: [4, 5, 6] },
  { stage: 2, label: "Lv.7-9", levels: [7, 8, 9] },
  { stage: 3, label: "Lv.10-12", levels: [10, 11, 12] },
  { stage: 4, label: "Lv.13-15", levels: [13, 14, 15] },
];

const EvolutionViewer = () => {
  const { userLevel } = useGamification();
  const [previewChar, setPreviewChar] = useState<CharacterType | null>(null);
  
  if (!userLevel) return null;

  const myCharacter = (userLevel.character_type || "quokka") as CharacterType;
  const currentLevel = userLevel.level;

  const renderStages = (characterType: CharacterType, isMyChar: boolean) => {
    const stages = getCharacterStages(characterType);
    return (
      <div className="space-y-4">
        {STAGE_LEVELS.map(({ stage, label, levels }) => {
          const isCurrentStage = isMyChar && levels.includes(currentLevel);
          const isPast = isMyChar && currentLevel > levels[levels.length - 1];
          return (
            <div key={stage} className={`p-3 rounded-xl border transition-all ${isCurrentStage ? "border-primary bg-primary/5" : isPast ? "border-border bg-secondary/30" : isMyChar ? "border-border/50 opacity-50" : "border-border/50"}`}>
              <div className="flex items-start gap-3">
                <div className={`w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 ${isCurrentStage ? "ring-2 ring-primary" : ""}`}>
                  <img src={stages[stage]} alt={label} className="w-full h-full object-contain bg-card" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-primary">{label}</span>
                    {isCurrentStage && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground font-bold">현재</span>}
                    {isPast && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">완료</span>}
                  </div>
                  <div className="space-y-0.5">
                    {levels.map(lv => {
                      const info = getLevelInfo(lv, characterType);
                      const isCurrent = isMyChar && lv === currentLevel;
                      return (
                        <div key={lv} className={`flex items-center gap-2 text-xs ${isCurrent ? "text-primary font-bold" : isMyChar && (isPast || lv < currentLevel) ? "text-foreground" : "text-muted-foreground"}`}>
                          <span>{info.emoji}</span>
                          <span>Lv.{lv}</span>
                          <span className="truncate">{info.name}</span>
                          {isCurrent && <span className="text-primary">◀</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="glass-card p-6">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="w-5 h-5 text-primary" />
        <h2 className="text-lg font-display font-semibold text-foreground">레벨별 변신 상태</h2>
      </div>

      {/* My character evolution */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-sm font-semibold text-foreground">
            {CHARACTER_INFO[myCharacter].emoji} {CHARACTER_INFO[myCharacter].label}
          </span>
          <span className="text-xs text-muted-foreground">(내 캐릭터)</span>
        </div>
        {renderStages(myCharacter, true)}
      </div>

      {/* Other characters preview */}
      <div className="border-t border-border pt-4">
        <div className="flex items-center gap-2 mb-3">
          <Eye className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-semibold text-foreground">다른 캐릭터 미리보기</span>
        </div>
        <div className="flex gap-2 mb-4">
          {ALL_CHARACTERS.filter(c => c !== myCharacter).map(charType => (
            <button
              key={charType}
              onClick={() => setPreviewChar(previewChar === charType ? null : charType)}
              className={`flex-1 py-2 px-3 rounded-xl border text-xs font-medium transition-all ${
                previewChar === charType
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-secondary text-muted-foreground hover:text-foreground"
              }`}
            >
              {CHARACTER_INFO[charType].emoji} {CHARACTER_INFO[charType].label}
            </button>
          ))}
        </div>
        {previewChar && (
          <div className="animate-in fade-in slide-in-from-top-2 duration-300">
            {renderStages(previewChar, false)}
          </div>
        )}
      </div>
    </div>
  );
};

export default EvolutionViewer;
