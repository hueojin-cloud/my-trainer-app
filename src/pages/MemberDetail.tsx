import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import Layout from "@/components/Layout";
import WorkoutLogCard from "@/components/WorkoutLogCard";
import WorkoutLogInput from "@/components/WorkoutLogInput";
import WorkoutLogEditForm from "@/components/WorkoutLogEditForm";
import MealLogInput from "@/components/MealLogInput";
import MealLogList from "@/components/MealLogList";
import NutritionRecommendation from "@/components/NutritionRecommendation";
import WorkoutRoutineRecommendation from "@/components/WorkoutRoutineRecommendation";
import QuickPhotoMealAdd from "@/components/QuickPhotoMealAdd";
import { useAuth } from "@/hooks/useAuth";
import { useGamification } from "@/hooks/useGamification";
import { useNotifications } from "@/hooks/useNotifications";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dumbbell, Plus, Utensils, Sparkles, Settings, BarChart3, CalendarCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { WorkoutLog } from "@/types/fitness";
import { toast } from "sonner";

const MemberDetail = () => {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const { markMemberViewed } = useNotifications();
  const [profile, setProfile] = useState<any>(null);
  const [workoutLogs, setWorkoutLogs] = useState<WorkoutLog[]>([]);
  const [mealLogs, setMealLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWorkoutInput, setShowWorkoutInput] = useState(false);
  const [showMealInput, setShowMealInput] = useState(false);
  const [editingWorkoutLog, setEditingWorkoutLog] = useState<WorkoutLog | null>(null);
  const [monthlyAttendance, setMonthlyAttendance] = useState(0);

  const targetUserId = id === "me" ? user?.id : id;
  const canEdit = id === "me" || targetUserId === user?.id || isAdmin;

  const fetchData = async () => {
    if (!user) return;
    const userId = targetUserId || user.id;

    const { data: prof } = await supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle();
    setProfile(prof);

    // Fetch monthly attendance
    const monthKey = new Date().toISOString().slice(0, 7);
    const { data: attendance } = await supabase
      .from("attendance_logs")
      .select("id")
      .eq("user_id", userId)
      .eq("month_key", monthKey);
    setMonthlyAttendance((attendance || []).length);

    const { data: logs } = await supabase.from("workout_logs").select("*").eq("user_id", userId).order("log_date", { ascending: false }).limit(20);
    if (logs && logs.length > 0) {
      const logIds = logs.map((l: any) => l.id);
      const { data: sets } = await supabase.from("workout_sets").select("*").in("workout_log_id", logIds);
      const mapped: WorkoutLog[] = logs.map((log: any) => {
        const logSets = (sets || []).filter((s: any) => s.workout_log_id === log.id);
        const exerciseMap = new Map<string, { reps: number; weight: number }[]>();
        logSets.forEach((s: any) => {
          if (!exerciseMap.has(s.exercise_name)) exerciseMap.set(s.exercise_name, []);
          exerciseMap.get(s.exercise_name)!.push({ reps: s.reps, weight: Number(s.weight) });
        });
        return { id: log.id, date: log.log_date, notes: log.notes || "", videoUrl: log.video_url || undefined, trainerFeedback: log.trainer_feedback || undefined,
          exercises: Array.from(exerciseMap.entries()).map(([name, sets]) => ({ name, sets })) };
      });
      setWorkoutLogs(mapped);
    } else { setWorkoutLogs([]); }

    const { data: meals } = await supabase.from("meal_logs").select("*").eq("user_id", userId).order("log_date", { ascending: false }).limit(50);
    setMealLogs(meals || []);
    setLoading(false);
  };

  const { handleWorkoutDeleted } = useGamification();

  const handleDeleteWorkoutLog = async (logId: string) => {
    if (!confirm("이 운동 일지를 삭제하시겠습니까?")) return;
    await supabase.from("workout_sets").delete().eq("workout_log_id", logId);
    const { error } = await supabase.from("workout_logs").delete().eq("id", logId);
    if (error) { toast.error("삭제 실패"); return; }
    toast.success("삭제되었습니다");
    setEditingWorkoutLog(null);
    // Deduct XP if no more workouts today (only for own logs)
    if (!targetUserId || targetUserId === user?.id) {
      await handleWorkoutDeleted();
    }
    fetchData();
  };

  useEffect(() => { fetchData(); }, [user, id]);

  // Mark this member's notifications as viewed when admin visits
  useEffect(() => {
    if (isAdmin && targetUserId && targetUserId !== user?.id) {
      markMemberViewed(targetUserId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, targetUserId, user?.id]);

  if (loading) return <Layout><div className="text-center text-muted-foreground py-12">로딩 중...</div></Layout>;

  const displayName = profile?.name || "회원";
  const userId = targetUserId || user?.id || "";

  return (
    <Layout>
      <div className="mb-8">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center text-xl font-bold text-primary-foreground glow-primary">
            {displayName.slice(0, 2)}
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground">{displayName}</h1>
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              {profile?.age && <span className="text-sm text-muted-foreground">{profile.age}세</span>}
              {profile?.gender && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">
                  {profile.gender === "male" ? "남성" : "여성"}
                </span>
              )}
              {profile?.goal && <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">{profile.goal}</span>}
              <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-muted-foreground flex items-center gap-1">
                <CalendarCheck className="w-3 h-3" /> 이번 달 출석 {monthlyAttendance}일
              </span>
            </div>
            {isAdmin && id !== "me" && (
              <div className="flex gap-2 mt-2">
                <Link to={`/settings/${targetUserId}`} className="text-xs px-3 py-1.5 rounded-lg bg-secondary text-muted-foreground hover:text-foreground border border-border transition-colors flex items-center gap-1">
                  <Settings className="w-3 h-3" /> 프로필/설정
                </Link>
                <Link to={`/report/${targetUserId}`} className="text-xs px-3 py-1.5 rounded-lg bg-secondary text-muted-foreground hover:text-foreground border border-border transition-colors flex items-center gap-1">
                  <BarChart3 className="w-3 h-3" /> 리포트
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      <Tabs defaultValue="log" className="space-y-6">
        <TabsList className="bg-card border border-border flex-wrap h-auto">
          <TabsTrigger value="log" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Dumbbell className="w-4 h-4 mr-1" /> 운동
          </TabsTrigger>
          <TabsTrigger value="meal" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Utensils className="w-4 h-4 mr-1" /> 식단
          </TabsTrigger>
          <TabsTrigger value="routine" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Sparkles className="w-4 h-4 mr-1" /> 루틴
          </TabsTrigger>
        </TabsList>

        <TabsContent value="log" className="space-y-4">
          {canEdit && (
            <div>
              {!showWorkoutInput ? (
                <button onClick={() => setShowWorkoutInput(true)} className="w-full py-3 rounded-xl border border-dashed border-primary/30 text-primary hover:bg-primary/5 transition-colors flex items-center justify-center gap-2 text-sm font-medium">
                  <Plus className="w-4 h-4" /> 운동 기록하기
                </button>
              ) : (
                <WorkoutLogInput targetUserId={userId} onSaved={() => { setShowWorkoutInput(false); fetchData(); }} />
              )}
            </div>
          )}
          {workoutLogs.length > 0 ? (() => {
            // 날짜별로 그룹화 — 같은 날 여러 번 기록해도 하루로 합산
            const byDate = new Map<string, WorkoutLog[]>();
            workoutLogs.forEach((log) => {
              if (!byDate.has(log.date)) byDate.set(log.date, []);
              byDate.get(log.date)!.push(log);
            });
            return Array.from(byDate.entries()).map(([date, logs]) => {
              if (logs.length === 1) {
                const log = logs[0];
                return editingWorkoutLog?.id === log.id ? (
                  <WorkoutLogEditForm key={log.id} log={log} onSaved={() => { setEditingWorkoutLog(null); fetchData(); }} onCancel={() => setEditingWorkoutLog(null)} />
                ) : (
                  <WorkoutLogCard key={log.id} log={log} canEdit={canEdit} onEdit={(l) => setEditingWorkoutLog(l)} onDelete={handleDeleteWorkoutLog} />
                );
              }
              // 여러 기록 → 날짜 헤더 아래 묶어서 표시
              return (
                <div key={date} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Dumbbell className="w-3.5 h-3.5 text-primary" />
                    <span className="text-sm font-semibold text-foreground">{date}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">{logs.length}회 기록 합산</span>
                  </div>
                  <div className="pl-2 border-l-2 border-primary/20 space-y-2">
                    {logs.map((log) =>
                      editingWorkoutLog?.id === log.id ? (
                        <WorkoutLogEditForm key={log.id} log={log} onSaved={() => { setEditingWorkoutLog(null); fetchData(); }} onCancel={() => setEditingWorkoutLog(null)} />
                      ) : (
                        <WorkoutLogCard key={log.id} log={log} canEdit={canEdit} onEdit={(l) => setEditingWorkoutLog(l)} onDelete={handleDeleteWorkoutLog} />
                      )
                    )}
                  </div>
                </div>
              );
            });
          })() : (
            <p className="text-center text-muted-foreground py-8">운동 기록이 없습니다</p>
          )}
        </TabsContent>

        <TabsContent value="meal" className="space-y-4">
          {canEdit && (
            <QuickPhotoMealAdd targetUserId={userId} onSaved={fetchData} />
          )}
          {canEdit && (
            <div>
              {!showMealInput ? (
                <button onClick={() => setShowMealInput(true)} className="w-full py-3 rounded-xl border border-dashed border-primary/30 text-primary hover:bg-primary/5 transition-colors flex items-center justify-center gap-2 text-sm font-medium">
                  <Plus className="w-4 h-4" /> 직접 식단 기록하기
                </button>
              ) : (
                <MealLogInput targetUserId={userId} onSaved={() => { setShowMealInput(false); fetchData(); }} />
              )}
            </div>
          )}
          <MealLogList meals={mealLogs} onRefresh={fetchData} />
          <NutritionRecommendation />
        </TabsContent>

        <TabsContent value="routine">
          <WorkoutRoutineRecommendation userId={userId} />
        </TabsContent>
      </Tabs>
    </Layout>
  );
};

export default MemberDetail;
