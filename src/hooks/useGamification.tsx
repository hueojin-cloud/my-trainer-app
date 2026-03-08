import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { LEVEL_CONFIG, getLevelInfo, getLevelProgress, getNextLevelXp, getCurrentLevelXp, type CharacterType } from "@/lib/gamification";

const getLocalToday = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
};

interface UserLevel {
  total_xp: number;
  level: number;
  last_attendance_date: string | null;
  last_calorie_reward_date: string | null;
  last_macro_reward_date: string | null;
  last_workout_xp_date: string | null;
  last_meal_xp_date: string | null;
  character_type: CharacterType;
  last_character_change: string | null;
}

export const useGamification = () => {
  const { user } = useAuth();
  const [userLevel, setUserLevel] = useState<UserLevel | null>(null);
  const [xpGain, setXpGain] = useState<{ amount: number; reason: string } | null>(null);
  const [levelUp, setLevelUp] = useState<{ newLevel: number } | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchLevel = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("user_levels")
      .select("total_xp, level, last_attendance_date, last_calorie_reward_date, last_macro_reward_date, last_workout_xp_date, last_meal_xp_date, character_type, last_character_change")
      .eq("user_id", user.id)
      .maybeSingle();
    
    if (data) {
      const newData = { ...data, character_type: (data as any).character_type || "quokka" } as UserLevel;
      setUserLevel(prev => {
        // Detect level-up
        if (prev && newData.level > prev.level) {
          setLevelUp({ newLevel: newData.level });
        }
        // Also check localStorage for level-ups triggered by admin
        const storedLevel = localStorage.getItem(`last_known_level_${user.id}`);
        if (storedLevel && newData.level > parseInt(storedLevel)) {
          setLevelUp({ newLevel: newData.level });
        }
        localStorage.setItem(`last_known_level_${user.id}`, String(newData.level));
        return newData;
      });
    } else {
      await supabase.from("user_levels").insert({ user_id: user.id } as any);
      setUserLevel({ total_xp: 0, level: 1, last_attendance_date: null, last_calorie_reward_date: null, last_macro_reward_date: null, last_workout_xp_date: null, last_meal_xp_date: null, character_type: "quokka", last_character_change: null });
      localStorage.setItem(`last_known_level_${user.id}`, "1");
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchLevel(); }, [fetchLevel]);

  const addXp = useCallback(async (amount: number, reason: string) => {
    if (!user || !userLevel) return;
    const newXp = userLevel.total_xp + amount;

    await supabase.from("xp_logs").insert({
      user_id: user.id,
      xp_amount: amount,
      reason,
    } as any);

    const updatePayload: any = { total_xp: newXp };
    const today = getLocalToday();
    
    if (reason === "출석 체크") updatePayload.last_attendance_date = today;
    if (reason === "칼로리 달성") updatePayload.last_calorie_reward_date = today;
    if (reason === "탄단지 목표 달성" || reason === "퍼펙트한 식단") updatePayload.last_macro_reward_date = today;
    if (reason === "운동 일지 작성") updatePayload.last_workout_xp_date = today;
    if (reason === "식단 기록") updatePayload.last_meal_xp_date = today;

    await supabase
      .from("user_levels")
      .update(updatePayload)
      .eq("user_id", user.id);

    setXpGain({ amount, reason });
    setTimeout(() => setXpGain(null), 3000);
    
    await fetchLevel();
  }, [user, userLevel, fetchLevel]);

  const checkAttendance = useCallback(async () => {
    if (!user || !userLevel) return false;
    const today = getLocalToday();
    if (userLevel.last_attendance_date === today) return false;
    await addXp(50, "출석 체크");
    return true;
  }, [user, userLevel, addXp]);

  const recordWorkoutAttendance = useCallback(async (workoutLogId: string, targetUserId?: string) => {
    if (!user) return;
    const effectiveUserId = targetUserId || user.id;

    const { data: logData } = await supabase
      .from("workout_logs")
      .select("log_date")
      .eq("id", workoutLogId)
      .single();

    const logDate = logData?.log_date;
    if (!logDate) { await fetchLevel(); return; }

    const monthKey = logDate.slice(0, 7);

    // Check for existing attendance on same date to prevent duplicates
    const { data: existingAttendance } = await supabase
      .from("attendance_logs")
      .select("id")
      .eq("user_id", effectiveUserId)
      .eq("log_date", logDate)
      .maybeSingle();

    if (!existingAttendance) {
      await supabase.from("attendance_logs").insert({
        user_id: effectiveUserId,
        log_date: logDate,
        month_key: monthKey,
        workout_log_id: workoutLogId,
      } as any);
    }

    // Award XP only for today's workouts (use logDate for comparison)
    const today = getLocalToday();
    if (logDate === today) {
      const { data: levelData } = await supabase
        .from("user_levels")
        .select("total_xp, last_workout_xp_date")
        .eq("user_id", effectiveUserId)
        .maybeSingle();

      if (levelData && levelData.last_workout_xp_date !== today) {
        await supabase.from("xp_logs").insert({
          user_id: effectiveUserId,
          xp_amount: 50,
          reason: "운동 일지 작성",
        } as any);

        await supabase
          .from("user_levels")
          .update({
            total_xp: (levelData.total_xp || 0) + 50,
            last_workout_xp_date: today,
          } as any)
          .eq("user_id", effectiveUserId);
      }

      // ── 연속 출석 스트릭 체크 (새 출석일 때만) ──
      if (!existingAttendance) {
        const d1 = new Date(); d1.setDate(d1.getDate() - 1);
        const d2 = new Date(); d2.setDate(d2.getDate() - 2);
        const d6 = new Date(); d6.setDate(d6.getDate() - 6);
        const s = (d: Date) => d.toISOString().slice(0, 10);

        const checkDates = [s(d1), s(d2), s(new Date(d1.getTime() - 86400000*1)),
          s(new Date(d1.getTime() - 86400000*2)), s(new Date(d1.getTime() - 86400000*3)),
          s(new Date(d1.getTime() - 86400000*4)), s(d6)];

        const { data: recentAtt } = await supabase
          .from("attendance_logs").select("log_date")
          .eq("user_id", effectiveUserId)
          .in("log_date", [s(d1), s(d2), s(d6),
            new Date(d1.getTime() - 86400000*2).toISOString().slice(0,10),
            new Date(d1.getTime() - 86400000*3).toISOString().slice(0,10),
            new Date(d1.getTime() - 86400000*4).toISOString().slice(0,10),
          ]);

        const attended = new Set((recentAtt || []).map((a: any) => a.log_date));
        const has3 = attended.has(s(d1)) && attended.has(s(d2));
        const has7 = has3 &&
          attended.has(new Date(d1.getTime() - 86400000*2).toISOString().slice(0,10)) &&
          attended.has(new Date(d1.getTime() - 86400000*3).toISOString().slice(0,10)) &&
          attended.has(new Date(d1.getTime() - 86400000*4).toISOString().slice(0,10)) &&
          attended.has(s(d6));

        // 오늘 이미 스트릭 보너스 받았는지 확인
        const { data: alreadyStreak } = await supabase
          .from("xp_logs").select("id, reason")
          .eq("user_id", effectiveUserId)
          .in("reason", ["3일 연속 출석 보너스", "7일 연속 출석 보너스"])
          .gte("created_at", `${today}T00:00:00`)
          .limit(1).maybeSingle();

        if (!alreadyStreak) {
          const { data: lvd2 } = await supabase.from("user_levels").select("total_xp").eq("user_id", effectiveUserId).maybeSingle();
          if (lvd2) {
            const streakXp = has7 ? 200 : (has3 ? 100 : 0);
            const streakReason = has7 ? "7일 연속 출석 보너스" : "3일 연속 출석 보너스";
            if (streakXp > 0) {
              await supabase.from("xp_logs").insert({ user_id: effectiveUserId, xp_amount: streakXp, reason: streakReason } as any);
              await supabase.from("user_levels").update({ total_xp: (lvd2 as any).total_xp + streakXp } as any).eq("user_id", effectiveUserId);
              if (effectiveUserId === user.id) {
                sessionStorage.setItem("streak_bonus", has7 ? "7day" : "3day");
              }
            }
          }
        }
      }
    }

    if (effectiveUserId === user.id && (!userLevel || userLevel.last_workout_xp_date !== today)) {
      sessionStorage.setItem("workout_completed", "true");
    }

    await fetchLevel();
  }, [user, userLevel, fetchLevel]);

  const handleWorkoutDeleted = useCallback(async () => {
    if (!user || !userLevel) return;
    const today = getLocalToday();

    const { data: remainingLogs } = await supabase
      .from("workout_logs")
      .select("id")
      .eq("user_id", user.id)
      .eq("log_date", today);

    if (!remainingLogs || remainingLogs.length === 0) {
      await supabase.from("attendance_logs").delete()
        .eq("user_id", user.id)
        .eq("log_date", today);

      if (userLevel.last_workout_xp_date === today) {
        const newXp = Math.max(0, userLevel.total_xp - 50);
        await supabase.from("xp_logs").insert({
          user_id: user.id,
          xp_amount: -50,
          reason: "운동 일지 삭제 (XP 차감)",
        } as any);
        await supabase.from("user_levels")
          .update({ total_xp: newXp, last_workout_xp_date: null } as any)
          .eq("user_id", user.id);
        await fetchLevel();
      }
    }
  }, [user, userLevel, fetchLevel]);

  const rewardMealLog = useCallback(async (): Promise<boolean> => {
    if (!user || !userLevel) return false;
    const today = getLocalToday();
    if (userLevel.last_meal_xp_date === today) return false;
    await addXp(30, "식단 기록");
    return true;
  }, [user, userLevel, addXp]);

  const checkCalorieGoal = useCallback(async () => {
    if (!user || !userLevel) return;
    const today = getLocalToday();
    if (userLevel.last_calorie_reward_date === today && userLevel.last_macro_reward_date === today) return;

    const { data: settings } = await supabase
      .from("user_settings")
      .select("preferences")
      .eq("user_id", user.id)
      .maybeSingle();
    const prefs = settings?.preferences as any;
    if (!prefs?.nutritionGoals?.bmr) return;

    const ng = prefs.nutritionGoals;
    const { data: meals } = await supabase
      .from("meal_logs")
      .select("calories, carbs, protein, fat")
      .eq("user_id", user.id)
      .eq("log_date", today);

    if (!meals || meals.length === 0) return;

    const totals = {
      calories: meals.reduce((s: number, m: any) => s + (m.calories || 0), 0),
      carbs: meals.reduce((s: number, m: any) => s + (m.carbs || 0), 0),
      protein: meals.reduce((s: number, m: any) => s + (m.protein || 0), 0),
      fat: meals.reduce((s: number, m: any) => s + (m.fat || 0), 0),
    };

    const { calculateGoals } = await import("@/components/NutritionGoalSettings");
    const goals = calculateGoals(ng.bmr, ng.activityLevel || 1.55, ng.goalType || "maintain", ng.age, ng.weight);

    const calRatio = totals.calories / goals.targetCalories;
    const carbRatio = totals.carbs / goals.targetCarbs;
    const protRatio = totals.protein / goals.targetProtein;
    const fatRatio = totals.fat / goals.targetFat;

    // Perfect diet: calories 90%+ AND macros 70%+
    if (userLevel.last_macro_reward_date !== today &&
        calRatio >= 0.9 && carbRatio >= 0.7 && protRatio >= 0.7 && fatRatio >= 0.7) {
      await addXp(100, "퍼펙트한 식단");
      sessionStorage.setItem("perfect_diet", "true");
      return;
    }

    // Calorie only achievement
    if (userLevel.last_calorie_reward_date !== today && calRatio >= 0.9 && calRatio <= 1.1) {
      await addXp(30, "칼로리 달성");
    }
  }, [user, userLevel, addXp]);

  const changeCharacterType = useCallback(async (newType: CharacterType): Promise<boolean> => {
    if (!user || !userLevel) return false;
    
    // Check 1-month lock
    if (userLevel.last_character_change) {
      const lastChange = new Date(userLevel.last_character_change);
      const now = new Date();
      const diffDays = (now.getTime() - lastChange.getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays < 30) {
        return false;
      }
    }

    await supabase
      .from("user_levels")
      .update({ character_type: newType, last_character_change: new Date().toISOString() } as any)
      .eq("user_id", user.id);

    await fetchLevel();
    return true;
  }, [user, userLevel, fetchLevel]);

  const canChangeCharacter = useCallback((): { canChange: boolean; daysLeft: number } => {
    if (!userLevel?.last_character_change) return { canChange: true, daysLeft: 0 };
    const lastChange = new Date(userLevel.last_character_change);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - lastChange.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays >= 30) return { canChange: true, daysLeft: 0 };
    return { canChange: false, daysLeft: 30 - diffDays };
  }, [userLevel]);

  const clearLevelUp = useCallback(() => {
    setLevelUp(null);
  }, []);

  return {
    userLevel,
    loading,
    xpGain,
    levelUp,
    clearLevelUp,
    addXp,
    checkAttendance,
    recordWorkoutAttendance,
    handleWorkoutDeleted,
    rewardMealLog,
    checkCalorieGoal,
    fetchLevel,
    changeCharacterType,
    canChangeCharacter,
  };
};
