import { useState } from "react";
import { useGamification } from "@/hooks/useGamification";
import { CHARACTER_INFO, getCharacterStages, type CharacterType } from "@/lib/gamification";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AlertTriangle, Check, Lock } from "lucide-react";
import { toast } from "sonner";

interface Props {
  onClose?: () => void;
}

const CharacterSelector = ({ onClose }: Props) => {
  const { userLevel, changeCharacterType, canChangeCharacter } = useGamification();
  const [showConfirm, setShowConfirm] = useState(false);
  const [pendingType, setPendingType] = useState<CharacterType | null>(null);
  const [changing, setChanging] = useState(false);

  if (!userLevel) return null;

  const currentType = (userLevel.character_type || "quokka") as CharacterType;
  const { canChange, daysLeft } = canChangeCharacter();
  const types: CharacterType[] = ["quokka", "chick", "bull", "person"];

  const handleSelect = (type: CharacterType) => {
    if (type === currentType) return;
    if (!canChange) {
      toast.error(`캐릭터 변경은 ${daysLeft}일 후에 가능합니다`);
      return;
    }
    setPendingType(type);
    setShowConfirm(true);
  };

  const confirmChange = async () => {
    if (!pendingType) return;
    setChanging(true);
    const success = await changeCharacterType(pendingType);
    if (success) {
      toast.success(`캐릭터가 ${CHARACTER_INFO[pendingType].label}(으)로 변경되었습니다!`);
      onClose?.();
    } else {
      toast.error("캐릭터 변경에 실패했습니다");
    }
    setChanging(false);
    setShowConfirm(false);
    setPendingType(null);
  };

  return (
    <div className="p-5">
      <h3 className="font-display font-semibold text-foreground mb-1">캐릭터 선택</h3>
      <p className="text-xs text-muted-foreground mb-4">
        {canChange ? "원하는 캐릭터를 선택하세요" : `변경 가능까지 ${daysLeft}일 남음`}
      </p>

      <div className="grid grid-cols-2 gap-3">
        {types.map((type) => {
          const info = CHARACTER_INFO[type];
          const isActive = type === currentType;
          const stages = getCharacterStages(type);

          return (
            <button
              key={type}
              onClick={() => handleSelect(type)}
              className={`relative p-3 rounded-xl border-2 transition-all ${
                isActive
                  ? "border-primary bg-primary/5"
                  : canChange
                  ? "border-border hover:border-primary/50 bg-card"
                  : "border-border bg-card opacity-60"
              }`}
            >
              {isActive && (
                <div className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-primary flex items-center justify-center z-10">
                  <Check className="w-3 h-3 text-primary-foreground" />
                </div>
              )}
              {!canChange && !isActive && (
                <div className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-muted flex items-center justify-center z-10">
                  <Lock className="w-3 h-3 text-muted-foreground" />
                </div>
              )}
              {/* 5 evolution stages preview - show 1st, 3rd, 5th */}
              <div className="flex items-end justify-center gap-1 mb-2">
                {[0, 2, 4].map((i) => (
                  <div
                    key={i}
                    className={`rounded-lg overflow-hidden bg-secondary flex-shrink-0 ${
                      i === 2 ? "w-11 h-11" : "w-8 h-8"
                    }`}
                  >
                    <img src={stages[i]} alt={`${info.label} stage ${i + 1}`} className="w-full h-full object-contain" />
                  </div>
                ))}
              </div>
              <div className="text-center">
                <div className="text-lg">{info.emoji}</div>
                <div className="text-xs font-bold text-foreground">{info.label}</div>
                <div className="text-[10px] text-muted-foreground mt-0.5 leading-tight">{info.description}</div>
              </div>
            </button>
          );
        })}
      </div>

      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
              캐릭터 변경 확인
            </DialogTitle>
            <DialogDescription>
              캐릭터를 <strong>{pendingType ? CHARACTER_INFO[pendingType].label : ""}</strong>(으)로 변경하시겠습니까?
              <br />
              <span className="text-destructive font-semibold">⚠️ 변경 후 30일 동안 다시 변경할 수 없습니다!</span>
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 mt-2">
            <button
              onClick={confirmChange}
              disabled={changing}
              className="flex-1 py-2.5 rounded-xl gradient-primary text-primary-foreground font-semibold text-sm disabled:opacity-50"
            >
              {changing ? "변경 중..." : "변경하기"}
            </button>
            <button
              onClick={() => setShowConfirm(false)}
              className="px-4 py-2.5 rounded-xl bg-secondary text-muted-foreground text-sm"
            >
              취소
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CharacterSelector;
