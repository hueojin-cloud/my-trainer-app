import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/Layout";
import { CalendarCheck, Trophy, Medal, Award } from "lucide-react";
import { getLevelInfo, getCharacterImage, type CharacterType } from "@/lib/gamification";

interface AttendanceEntry {
  user_id: string;
  name: string;
  attendance_count: number;
  level: number;
  character_type: CharacterType;
}

const AttendanceRanking = () => {
  const { user } = useAuth();
  const [rankings, setRankings] = useState<AttendanceEntry[]>([]);
  const [myRank, setMyRank] = useState<number | null>(null);
  const [myCount, setMyCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}`;
  const monthLabel = `${now.getFullYear()}년 ${now.getMonth() + 1}월`;

  useEffect(() => {
    const fetchAttendance = async () => {
      const { data: attendance } = await supabase
        .from("attendance_logs")
        .select("user_id")
        .eq("month_key", currentMonth);

      if (!attendance || attendance.length === 0) { setLoading(false); return; }

      const countMap = new Map<string, number>();
      attendance.forEach((a: any) => { countMap.set(a.user_id, (countMap.get(a.user_id) || 0) + 1); });

      const userIds = Array.from(countMap.keys());
      const [{ data: profiles }, { data: levels }] = await Promise.all([
        supabase.from("profiles").select("user_id, name").in("user_id", userIds),
        supabase.from("user_levels").select("user_id, level, character_type").in("user_id", userIds),
      ]);

      const nameMap = new Map((profiles || []).map((p: any) => [p.user_id, p.name]));
      const levelMap = new Map((levels || []).map((l: any) => [l.user_id, { level: l.level, character_type: l.character_type || "quokka" }]));

      const sorted = Array.from(countMap.entries())
        .map(([uid, count]) => ({
          user_id: uid,
          name: nameMap.get(uid) || "알 수 없음",
          attendance_count: count,
          level: levelMap.get(uid)?.level || 1,
          character_type: (levelMap.get(uid)?.character_type || "quokka") as CharacterType,
        }))
        .sort((a, b) => b.attendance_count - a.attendance_count);

      setRankings(sorted.slice(0, 10));

      if (user) {
        const myIdx = sorted.findIndex((e) => e.user_id === user.id);
        if (myIdx >= 0) { setMyRank(myIdx + 1); setMyCount(sorted[myIdx].attendance_count); }
      }
      setLoading(false);
    };
    fetchAttendance();
  }, [currentMonth, user]);

  const getMedalIcon = (rank: number) => {
    if (rank === 0) return <Trophy className="w-6 h-6 text-yellow-500" />;
    if (rank === 1) return <Medal className="w-6 h-6 text-gray-400" />;
    if (rank === 2) return <Award className="w-6 h-6 text-amber-700" />;
    return <span className="w-6 h-6 flex items-center justify-center text-sm font-bold text-muted-foreground">{rank + 1}</span>;
  };

  if (loading) return <Layout><div className="text-center text-muted-foreground py-12">로딩 중...</div></Layout>;

  return (
    <Layout>
      <div className="mb-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary"><CalendarCheck className="w-5 h-5" /></div>
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground">이 달의 출석왕</h1>
          <p className="text-muted-foreground text-sm">{monthLabel} 출석 랭킹</p>
        </div>
      </div>

      {myRank && (
        <div className="glass-card p-4 mb-4 border-primary/30 bg-primary/5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2"><CalendarCheck className="w-5 h-5 text-primary" /><span className="text-sm font-semibold text-foreground">내 출석 현황</span></div>
            <div className="text-right">
              <span className="text-lg font-bold text-primary">{myRank}위</span>
              <span className="text-sm text-muted-foreground ml-2">({myCount}일 출석)</span>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-3 max-w-2xl">
        {rankings.map((entry, idx) => {
          const charImg = getCharacterImage(entry.level, entry.character_type as CharacterType);
          const isMe = entry.user_id === user?.id;
          return (
            <div key={entry.user_id} className={`glass-card p-4 flex items-center gap-3 animate-fade-in ${isMe ? "border-primary/30 bg-primary/5" : ""} ${idx < 3 ? "border-primary/20" : ""}`} style={{ animationDelay: `${idx * 0.06}s` }}>
              <div className="w-8 flex items-center justify-center shrink-0">{getMedalIcon(idx)}</div>
              <div className="w-10 h-10 rounded-xl bg-secondary overflow-hidden shrink-0">
                <img src={charImg} alt="character" className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display font-semibold text-foreground text-sm truncate">{entry.name}</span>
                  {isMe && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-bold">나</span>}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">Lv.{entry.level} {getLevelInfo(entry.level, entry.character_type).name}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-lg font-bold text-foreground">{entry.attendance_count}</div>
                <div className="text-[10px] text-muted-foreground">일 출석</div>
              </div>
            </div>
          );
        })}
        {rankings.length === 0 && <p className="text-center text-muted-foreground py-12">아직 이번 달 출석 데이터가 없습니다</p>}
      </div>
    </Layout>
  );
};

export default AttendanceRanking;
