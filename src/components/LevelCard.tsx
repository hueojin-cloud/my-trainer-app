import { useState, useEffect } from "react";
import { getLevelInfo, getLevelProgress, getNextLevelXp, getCharacterImage, getLevelXpDisplay, type CharacterType } from "@/lib/gamification";
import { useGamification } from "@/hooks/useGamification";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Shield, Flame, CheckCircle, Sparkles } from "lucide-react";
import LevelUpCelebration from "@/components/LevelUpCelebration";
import { calculateGoals } from "@/components/NutritionGoalSettings";
import { getBadgeLabel, getBadgeColor } from "@/lib/gamification";
import CharacterSelector from "@/components/CharacterSelector";
import { Dialog, DialogContent } from "@/components/ui/dialog";

interface CompletionNotif {
  type: "workout" | "meal" | "perfect";
  message: string;
  xp: number;
}

const LevelCard = ({ compact = false }: { compact?: boolean }) => {
  const { userLevel, loading, xpGain, levelUp, clearLevelUp } = useGamification();
  const { user, profile } = useAuth();
  const [showXpAnim, setShowXpAnim] = useState(false);
  const [caloriePct, setCaloriePct] = useState(0);
  const [calorieInfo, setCalorieInfo] = useState({ current: 0, target: 0 });
  const [monthlyAttendance, setMonthlyAttendance] = useState(0);
  const [completionNotifs, setCompletionNotifs] = useState<CompletionNotif[]>([]);
  const [showCharacterSelector, setShowCharacterSelector] = useState(false);
  const [userBadges, setUserBadges] = useState<any[]>([]);

  useEffect(() => {
    const notifs: CompletionNotif[] = [];
    if (sessionStorage.getItem("workout_completed")) {
      notifs.push({ type: "workout", message: "운동기록 완료! – 출석완료", xp: 50 });
      sessionStorage.removeItem("workout_completed");
    }
    if (sessionStorage.getItem("meal_completed")) {
      notifs.push({ type: "meal", message: "식단기록 완료!", xp: 30 });
      sessionStorage.removeItem("meal_completed");
    }
    if (sessionStorage.getItem("perfect_diet")) {
      notifs.push({ type: "perfect", message: "🌟 퍼펙트한 식단! 🌟", xp: 100 });
      sessionStorage.removeItem("perfect_diet");
    }
    if (notifs.length > 0) {
      setCompletionNotifs(notifs);
      setTimeout(() => setCompletionNotifs([]), 5000);
    }
  }, []);

  useEffect(() => {
    if (xpGain) {
      setShowXpAnim(true);
      const timer = setTimeout(() => setShowXpAnim(false), 2500);
      return () => clearTimeout(timer);
    }
  }, [xpGain]);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
      const monthKey = today.slice(0, 7);

      const { data: settings } = await supabase
        .from("user_settings")
        .select("preferences")
        .eq("user_id", user.id)
        .maybeSingle();
      const prefs = settings?.preferences as any;

      if (prefs?.nutritionGoals?.bmr) {
        const ng = prefs.nutritionGoals;
        const goals = calculateGoals(ng.bmr, ng.activityLevel || 1.55, ng.goalType || "maintain", ng.age, ng.weight);
        
        const { data: meals } = await supabase
          .from("meal_logs")
          .select("calories")
          .eq("user_id", user.id)
          .eq("log_date", today);
        
        const totalCal = (meals || []).reduce((s: number, m: any) => s + (m.calories || 0), 0);
        setCalorieInfo({ current: totalCal, target: goals.targetCalories });
        setCaloriePct(Math.min(Math.round((totalCal / goals.targetCalories) * 100), 100));
      }

      const { data: attendance } = await supabase
        .from("attendance_logs")
        .select("id")
        .eq("user_id", user.id)
        .eq("month_key", monthKey);
      setMonthlyAttendance((attendance || []).length);

      // Fetch user badges
      const { data: badges } = await supabase
        .from("user_badges")
        .select("*")
        .eq("user_id", user.id)
        .eq("badge_month", monthKey);
      setUserBadges(badges || []);
    };
    fetchData();
  }, [user]);

  if (loading || !userLevel) return null;

  const characterType = (userLevel.character_type || "quokka") as CharacterType;
  const levelInfo = getLevelInfo(userLevel.level, characterType);
  const progress = getLevelProgress(userLevel.total_xp, userLevel.level);
  const xpDisplay = getLevelXpDisplay(userLevel.total_xp, userLevel.level);
  const charImage = getCharacterImage(userLevel.level, characterType);

  return (
    <>
      <div className={`glass-card ${compact ? "p-4 h-full" : "p-5"} relative overflow-hidden`}>
        {completionNotifs.length > 0 && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-background/80 backdrop-blur-sm rounded-2xl">
            <div className="text-center space-y-3 animate-fade-in">
              {completionNotifs.map((notif, i) => (
                <div key={i} className="flex flex-col items-center gap-1">
                  {notif.type === "perfect" ? (
                    <>
                      <div className="relative">
                        <Sparkles className="w-10 h-10 text-yellow-500 animate-pulse" />
                        <div className="absolute inset-0 w-10 h-10 rounded-full bg-yellow-500/20 animate-ping" />
                      </div>
                      <div className="text-lg font-bold bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 bg-clip-text text-transparent animate-pulse">
                        {notif.message}
                      </div>
                      <div className="text-lg font-bold text-primary animate-bounce">XP +{notif.xp}!</div>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-6 h-6 text-green-500" />
                      <div className="text-sm font-bold text-foreground">{notif.message}</div>
                      <div className="text-base font-bold text-primary animate-bounce">XP +{notif.xp}!</div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {showXpAnim && xpGain && (
          <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
            <div className="animate-bounce text-center">
              <div className="text-2xl font-bold text-primary drop-shadow-lg">+{xpGain.amount} XP!</div>
              <div className="text-xs text-primary/80 font-medium mt-1">{xpGain.reason}</div>
            </div>
          </div>
        )}

        <div className="flex flex-col items-center text-center mb-3">
          <button
            onClick={() => setShowCharacterSelector(true)}
            className={`${compact ? "w-16 h-16" : "w-24 h-24"} rounded-2xl bg-card overflow-hidden flex items-center justify-center mb-2 mx-auto cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all active:scale-95`}
            title="캐릭터 변경하기"
          >
            <img
              src={charImage}
              alt={levelInfo.name}
              className="w-full h-full object-contain"
            />
          </button>
          <h2 className={`font-display font-bold ${compact ? "text-sm" : "text-lg"} text-foreground`}>{profile?.name || "회원"}</h2>
          {userBadges.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-0.5 justify-center">
              {userBadges.map((b: any) => (
                <span key={b.id} className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${getBadgeColor(b.badge_type)}`}>
                  {getBadgeLabel(b.badge_type, b.custom_label)}
                </span>
              ))}
            </div>
          )}
          <div className="flex items-center gap-1.5 mt-0.5">
            <Shield className="w-3.5 h-3.5 text-primary" />
            <span className="text-[10px] font-bold text-primary">Lv.{userLevel.level}</span>
            <span className="text-[10px] text-muted-foreground">{levelInfo.name}</span>
          </div>
          <div className="text-[10px] text-muted-foreground mt-0.5">
            이번 달 출석 <span className="text-primary font-bold">{monthlyAttendance}일</span>
          </div>
        </div>

        <div className={compact ? "mb-2" : "mb-4"}>
          <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-secondary mb-1">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary to-primary/70 transition-all duration-700"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[9px] text-muted-foreground">
            <span>{xpDisplay.current.toLocaleString()} XP</span>
            <span>
              {userLevel.level < 15
                ? `${xpDisplay.needed.toLocaleString()} XP`
                : "🏆 MAX"}
            </span>
          </div>
        </div>

        {calorieInfo.target > 0 && (
          <div>
            <div className="flex items-center justify-between text-[10px] mb-1">
              <div className="flex items-center gap-1 text-muted-foreground">
                <Flame className="w-3 h-3" />
                <span>칼로리</span>
              </div>
              <span className="text-foreground font-medium">
                {Math.round(calorieInfo.current)}<span className="text-muted-foreground">/{calorieInfo.target}</span>
              </span>
            </div>
            <div className="relative h-2 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-gradient-to-r from-orange-400 to-orange-500 transition-all duration-700"
                style={{ width: `${caloriePct}%` }}
              />
            </div>
            <div className="text-right text-[9px] text-muted-foreground mt-0.5">{caloriePct}%</div>
          </div>
        )}
      </div>

      {levelUp && (
        <LevelUpCelebration
          level={levelUp.newLevel}
          characterType={characterType}
          onClose={clearLevelUp}
        />
      )}

      <Dialog open={showCharacterSelector} onOpenChange={setShowCharacterSelector}>
        <DialogContent className="max-w-sm p-0 overflow-hidden">
          <div className="p-1">
            <CharacterSelector onClose={() => setShowCharacterSelector(false)} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default LevelCard;
