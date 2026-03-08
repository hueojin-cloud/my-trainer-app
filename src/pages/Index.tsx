import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import StatCard from "@/components/StatCard";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Users, Dumbbell, Camera, TrendingUp, Calendar, ChevronRight, BarChart3, Settings, Plus, Minus } from "lucide-react";
import { Link } from "react-router-dom";
import NutritionDashboard from "@/components/NutritionDashboard";
import AIMealRecommendation from "@/components/AIMealRecommendation";
import ConditionCheck from "@/components/ConditionCheck";
import LevelCard from "@/components/LevelCard";
import QuickPhotoMealAdd from "@/components/QuickPhotoMealAdd";
import WaterTracker from "@/components/WaterTracker";


interface MemberSummary {
  user_id: string;
  name: string;
  avatar: string;
  goal: string;
  gender: string | null;
}

const Dashboard = () => {
  const { user, isAdmin, profile } = useAuth();
  const [members, setMembers] = useState<MemberSummary[]>([]);
  const [memberCount, setMemberCount] = useState(0);
  const [showConditionCheck, setShowConditionCheck] = useState(false);
  const [showQuickMeal, setShowQuickMeal] = useState(false);
  const [characterMinimized, setCharacterMinimized] = useState(() => {
    return localStorage.getItem("character_minimized") === "true";
  });

  useEffect(() => {
    localStorage.setItem("character_minimized", String(characterMinimized));
  }, [characterMinimized]);
  useEffect(() => {
    if (user && !isAdmin) {
      const key = `condition_check_${new Date().toLocaleDateString()}`;
      if (!sessionStorage.getItem(key)) {
        setShowConditionCheck(true);
        sessionStorage.setItem(key, "1");
      }
    }
  }, [user, isAdmin]);

  useEffect(() => {
    const fetchDashboard = async () => {
      if (!user) return;
      if (isAdmin) {
        const { data, count } = await supabase
          .from("profiles")
          .select("*", { count: "exact" });
        setMembers(
          (data || []).map((p: any) => ({
            user_id: p.user_id,
            name: p.name,
            avatar: p.name?.slice(0, 2) || "U",
            goal: p.goal || "",
            gender: p.gender,
          }))
        );
        setMemberCount(count || 0);
      }
    };
    fetchDashboard();
  }, [user, isAdmin]);

  return (
    <Layout>
      {showConditionCheck && <ConditionCheck onClose={() => setShowConditionCheck(false)} />}
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-foreground">대시보드</h1>
        <p className="text-muted-foreground mt-1">
          {isAdmin ? "오늘의 회원 현황을 확인하세요" : `안녕하세요, ${profile?.name || "회원"}님!`}
        </p>
      </div>

      {isAdmin ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard label="전체 회원" value={`${memberCount}명`} icon={<Users className="w-5 h-5" />} />
            <StatCard label="이번 주 수업" value="-" icon={<Calendar className="w-5 h-5" />} />
            <StatCard label="평균 근육 변화" value="-" icon={<Dumbbell className="w-5 h-5" />} />
            <StatCard label="평균 체지방 변화" value="-" icon={<TrendingUp className="w-5 h-5" />} />
          </div>

          <div>
            <h2 className="text-xl font-display font-semibold text-foreground mb-4">회원 목록</h2>
            <div className="space-y-3">
              {members.map((member, i) => (
                <Link
                  key={member.user_id}
                  to={`/members/${member.user_id}`}
                  className="glass-card p-5 flex items-center gap-4 hover:border-primary/30 transition-all duration-300 group animate-fade-in opacity-0"
                  style={{ animationDelay: `${i * 0.08}s` }}
                >
                  <div className="w-12 h-12 rounded-full gradient-primary flex items-center justify-center text-sm font-bold text-primary-foreground shrink-0">
                    {member.avatar}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-semibold text-foreground">{member.name}</h3>
                      {member.goal && <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">{member.goal}</span>}
                      {member.gender && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">
                          {member.gender === "male" ? "남" : "여"}
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                </Link>
              ))}
              {members.length === 0 && (
                <p className="text-center text-muted-foreground py-12">등록된 회원이 없습니다</p>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="space-y-6">
      {/* Character + Quick Nav Row */}
           <div className="grid grid-cols-2 gap-3">
            {/* Left: Compact LevelCard with minimize toggle */}
            <div className="col-span-1 flex flex-col">
              {characterMinimized ? (
                <button
                  onClick={() => setCharacterMinimized(false)}
                  className="glass-card p-3 flex items-center justify-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-all h-full"
                >
                  <ChevronRight className="w-4 h-4 rotate-90" />
                  <span>캐릭터 보기</span>
                </button>
              ) : (
                <div className="relative flex-1">
                  <button
                    onClick={() => setCharacterMinimized(true)}
                    className="absolute top-2 right-2 z-10 p-1 rounded-full bg-secondary/80 hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
                    title="최소화"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <LevelCard compact />
                </div>
              )}
            </div>
            {/* Right: Quick nav - stretch to match left */}
            <div className="col-span-1 flex flex-col gap-2">
              <div className="grid grid-cols-2 gap-2 flex-1">
                <Link to="/report/me" className="glass-card p-3 flex flex-col items-center justify-center gap-1 hover:border-primary/30 transition-all text-center">
                  <BarChart3 className="w-5 h-5 text-primary" />
                  <span className="text-[10px] font-medium text-foreground">리포트</span>
                </Link>
                <Link to="/members/me" className="glass-card p-3 flex flex-col items-center justify-center gap-1 hover:border-primary/30 transition-all text-center">
                  <Dumbbell className="w-5 h-5 text-primary" />
                  <span className="text-[10px] font-medium text-foreground">운동일지</span>
                </Link>
                <button onClick={() => setShowQuickMeal(true)} className="glass-card p-3 flex flex-col items-center justify-center gap-1 hover:border-primary/30 transition-all text-center w-full">
                  <Plus className="w-5 h-5 text-primary" />
                  <span className="text-[10px] font-medium text-foreground">식단 바로추가</span>
                </button>
                <Link to="/settings" className="glass-card p-3 flex flex-col items-center justify-center gap-1 hover:border-primary/30 transition-all text-center">
                  <Settings className="w-5 h-5 text-primary" />
                  <span className="text-[10px] font-medium text-foreground">프로필</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Quick Photo Meal Add */}
          {showQuickMeal && (
            <div className="space-y-2">
              <QuickPhotoMealAdd targetUserId={user?.id || ""} onSaved={() => setShowQuickMeal(false)} />
              <button onClick={() => setShowQuickMeal(false)} className="w-full py-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
                닫기
              </button>
            </div>
          )}

          {/* Calorie Dashboard */}
          <NutritionDashboard />

          {/* AI Meal Recommendation */}
          <AIMealRecommendation />

          {/* Water Tracker */}
          <WaterTracker />
        </div>
      )}
    </Layout>
  );
};

export default Dashboard;
