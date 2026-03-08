import { useState, useEffect } from "react";

const SplashScreen = ({ onComplete }: { onComplete: () => void }) => {
  const [phase, setPhase] = useState<"visible" | "fadeout">("visible");

  useEffect(() => {
    const timer1 = setTimeout(() => setPhase("fadeout"), 1800);
    const timer2 = setTimeout(() => onComplete(), 2400);
    return () => { clearTimeout(timer1); clearTimeout(timer2); };
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-background transition-opacity duration-600 ${
        phase === "fadeout" ? "opacity-0" : "opacity-100"
      }`}
    >
      <div className="animate-fade-in text-center space-y-3">
        <h1 className="text-3xl md:text-4xl font-display font-bold text-foreground tracking-tight">
          박현진 트레이너의
        </h1>
        <p className="text-2xl md:text-3xl font-display font-semibold text-primary">
          밀착 관리
        </p>
      </div>
    </div>
  );
};

export default SplashScreen;
