import { useEffect, useState } from "react";
import { getCharacterImage, getLevelInfo, type CharacterType } from "@/lib/gamification";

interface LevelUpCelebrationProps {
  level: number;
  characterType: CharacterType;
  onClose: () => void;
}

const CONFETTI_COLORS = [
  "hsl(var(--primary))",
  "#FFD700",
  "#FF6B6B",
  "#4ECDC4",
  "#45B7D1",
  "#96E6A1",
  "#DDA0DD",
  "#F0E68C",
];

const LevelUpCelebration = ({ level, characterType, onClose }: LevelUpCelebrationProps) => {
  const [particles, setParticles] = useState<Array<{
    id: number; x: number; y: number; color: string; size: number;
    vx: number; vy: number; rotation: number; shape: "circle" | "rect" | "star";
  }>>([]);
  const [show, setShow] = useState(true);

  const levelInfo = getLevelInfo(level, characterType);
  const charImage = getCharacterImage(level, characterType);

  useEffect(() => {
    const newParticles = Array.from({ length: 60 }, (_, i) => ({
      id: i,
      x: 50 + (Math.random() - 0.5) * 20,
      y: 50,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      size: 4 + Math.random() * 8,
      vx: (Math.random() - 0.5) * 100,
      vy: -40 - Math.random() * 80,
      rotation: Math.random() * 360,
      shape: (["circle", "rect", "star"] as const)[Math.floor(Math.random() * 3)],
    }));
    setParticles(newParticles);

    const timer = setTimeout(() => {
      setShow(false);
      setTimeout(onClose, 500);
    }, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center transition-opacity duration-500 ${show ? "opacity-100" : "opacity-0"}`}
      onClick={() => { setShow(false); setTimeout(onClose, 500); }}
    >
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" />
      
      {/* Confetti particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {particles.map((p) => (
          <div
            key={p.id}
            className="absolute animate-confetti-fall"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: p.size,
              height: p.shape === "rect" ? p.size * 0.6 : p.size,
              backgroundColor: p.color,
              borderRadius: p.shape === "circle" ? "50%" : p.shape === "star" ? "2px" : "1px",
              transform: `rotate(${p.rotation}deg)`,
              "--vx": `${p.vx}px`,
              "--vy": `${p.vy}px`,
            } as React.CSSProperties}
          />
        ))}
      </div>

      {/* Center content */}
      <div className="relative z-10 flex flex-col items-center gap-4 animate-scale-in">
        <div className="text-4xl animate-bounce">🎉</div>
        <div className="w-28 h-28 rounded-2xl bg-card overflow-hidden flex items-center justify-center ring-4 ring-primary shadow-2xl">
          <img src={charImage} alt={levelInfo.name} className="w-full h-full object-contain" />
        </div>
        <div className="text-center space-y-1">
          <div className="text-2xl font-display font-black bg-gradient-to-r from-primary via-yellow-400 to-primary bg-clip-text text-transparent animate-pulse">
            LEVEL UP!
          </div>
          <div className="text-3xl font-display font-black text-foreground">
            Lv.{level}
          </div>
          <div className="text-lg font-semibold text-primary">
            {levelInfo.emoji} {levelInfo.name}
          </div>
        </div>
        <div className="text-xs text-muted-foreground mt-2">탭하여 닫기</div>
      </div>
    </div>
  );
};

export default LevelUpCelebration;
