import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Crown, Medal, Trophy } from "lucide-react";
import { getCharacterImage, type CharacterType } from "@/lib/gamification";

interface Winner {
  name: string;
  value: number;
  characterImage: string;
}

const LastMonthWinners = () => {
  const { user } = useAuth();
  const [attendanceKing, setAttendanceKing] = useState<Winner | null>(null);
  const [xpTop3, setXpTop3] = useState<Winner[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchLastMonth = async () => {
      const now = new Date();
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastMonthKey = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, "0")}`;

      // Attendance king
      const { data: attendanceData } = await supabase
        .from("attendance_logs")
        .select("user_id")
        .eq("month_key", lastMonthKey);

      if (attendanceData && attendanceData.length > 0) {
        const counts: Record<string, number> = {};
        attendanceData.forEach((a: any) => {
          counts[a.user_id] = (counts[a.user_id] || 0) + 1;
        });
        const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
        if (sorted.length > 0) {
          const topUserId = sorted[0][0];
          const topCount = sorted[0][1];
          const { data: profile } = await supabase.from("profiles").select("name").eq("user_id", topUserId).maybeSingle();
          const { data: level } = await supabase.from("user_levels").select("level, character_type").eq("user_id", topUserId).maybeSingle();
          setAttendanceKing({
            name: profile?.name || "회원",
            value: topCount,
            characterImage: getCharacterImage(level?.level || 1, (level?.character_type || "quokka") as CharacterType),
          });
        }
      }

      // XP ranking for last month from xp_logs
      const lastMonthStart = `${lastMonthKey}-01T00:00:00`;
      const thisMonthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01T00:00:00`;

      const { data: xpData } = await supabase
        .from("xp_logs")
        .select("user_id, xp_amount")
        .gte("created_at", lastMonthStart)
        .lt("created_at", thisMonthStart);

      if (xpData && xpData.length > 0) {
        const xpCounts: Record<string, number> = {};
        xpData.forEach((x: any) => {
          xpCounts[x.user_id] = (xpCounts[x.user_id] || 0) + (x.xp_amount || 0);
        });
        const sortedXp = Object.entries(xpCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);
        
        const winners: Winner[] = [];
        for (const [uid, xp] of sortedXp) {
          const { data: profile } = await supabase.from("profiles").select("name").eq("user_id", uid).maybeSingle();
          const { data: level } = await supabase.from("user_levels").select("level, character_type").eq("user_id", uid).maybeSingle();
          winners.push({
            name: profile?.name || "회원",
            value: xp,
            characterImage: getCharacterImage(level?.level || 1, (level?.character_type || "quokka") as CharacterType),
          });
        }
        setXpTop3(winners);
      }

      setLoading(false);
    };
    fetchLastMonth();
  }, [user]);

  if (loading) return null;
  if (!attendanceKing && xpTop3.length === 0) return null;

  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const monthLabel = `${lastMonth.getMonth() + 1}월`;

  const rankIcons = [
    <Trophy className="w-4 h-4 text-yellow-500" />,
    <Medal className="w-4 h-4 text-gray-400" />,
    <Medal className="w-4 h-4 text-amber-600" />,
  ];

  return (
    <div className="glass-card p-4 space-y-3">
      <h3 className="text-sm font-display font-semibold text-foreground flex items-center gap-1.5">
        <Crown className="w-4 h-4 text-yellow-500" />
        {monthLabel} 명예의 전당
      </h3>

      {attendanceKing && (
        <div className="p-3 rounded-lg bg-secondary/50 border border-border/50">
          <div className="text-[10px] text-muted-foreground mb-1.5">🏃 출석왕</div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg overflow-hidden bg-card flex-shrink-0">
              <img src={attendanceKing.characterImage} alt="" className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="text-xs font-bold text-foreground">{attendanceKing.name}</div>
              <div className="text-[10px] text-primary font-medium">{attendanceKing.value}일 출석</div>
            </div>
          </div>
        </div>
      )}

      {xpTop3.length > 0 && (
        <div className="p-3 rounded-lg bg-secondary/50 border border-border/50">
          <div className="text-[10px] text-muted-foreground mb-1.5">⭐ XP 랭킹</div>
          <div className="space-y-2">
            {xpTop3.map((w, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="w-5 flex justify-center">{rankIcons[i]}</div>
                <div className="w-7 h-7 rounded-lg overflow-hidden bg-card flex-shrink-0">
                  <img src={w.characterImage} alt="" className="w-full h-full object-contain" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium text-foreground truncate">{w.name}</div>
                </div>
                <div className="text-[10px] text-primary font-bold">{w.value.toLocaleString()} XP</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default LastMonthWinners;
