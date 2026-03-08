import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/Layout";
import LastMonthWinners from "@/components/LastMonthWinners";
import { getLevelInfo, getCharacterImage, getBadgeLabel, getBadgeColor, BADGE_PRESETS, type CharacterType } from "@/lib/gamification";
import { Trophy, Medal, Award, Crown, Shield, Star, Gift, Camera, X, Save, Loader2, CalendarCheck, Plus } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

interface RankEntry {
  user_id: string;
  total_xp: number;
  level: number;
  name: string;
  character_type: CharacterType;
}

interface AttendanceEntry {
  user_id: string;
  name: string;
  attendance_count: number;
  level: number;
  character_type: CharacterType;
}

interface Prize {
  id?: string;
  rank_position: number;
  prize_name: string;
  prize_image_url: string;
  month_key: string;
}

const RANK_LABELS = ["🥇 1등", "🥈 2등", "🥉 3등"];

const ATTENDANCE_REWARDS = [500, 300, 100]; // Top 3 XP rewards

const Ranking = () => {
  const { user, isAdmin } = useAuth();
  const [rankings, setRankings] = useState<RankEntry[]>([]);
  const [attendanceRankings, setAttendanceRankings] = useState<AttendanceEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [badges, setBadges] = useState<any[]>([]);
  const [awarding, setAwarding] = useState(false);
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [editingPrizes, setEditingPrizes] = useState(false);
  const [prizeEdits, setPrizeEdits] = useState<Prize[]>([]);
  const [savingPrizes, setSavingPrizes] = useState(false);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const [myAttendanceRank, setMyAttendanceRank] = useState<number | null>(null);
  const [myAttendanceCount, setMyAttendanceCount] = useState(0);
  const [myXpRank, setMyXpRank] = useState<number | null>(null);
  const [myMonthXp, setMyMonthXp] = useState(0);
  const [customBadgeLabel, setCustomBadgeLabel] = useState("");
  const [selectedBadgeType, setSelectedBadgeType] = useState("attendance_king");
  const [showBadgeForm, setShowBadgeForm] = useState<string | null>(null);
  const [awardingAttendance, setAwardingAttendance] = useState(false);

  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}`;
  const monthLabel = `${now.getFullYear()}년 ${now.getMonth() + 1}월`;

  useEffect(() => {
    const fetchAll = async () => {
      const startOfMonth = `${currentMonth}-01T00:00:00`;
      const { data: xpLogs } = await supabase
        .from("xp_logs")
        .select("user_id, xp_amount")
        .gte("created_at", startOfMonth);

      const xpMap = new Map<string, number>();
      (xpLogs || []).forEach((log: any) => {
        xpMap.set(log.user_id, (xpMap.get(log.user_id) || 0) + log.xp_amount);
      });

      const { data: attendance } = await supabase
        .from("attendance_logs")
        .select("user_id")
        .eq("month_key", currentMonth);

      const countMap = new Map<string, number>();
      (attendance || []).forEach((a: any) => {
        countMap.set(a.user_id, (countMap.get(a.user_id) || 0) + 1);
      });

      const allUserIds = Array.from(new Set([...xpMap.keys(), ...countMap.keys()]));
      if (allUserIds.length === 0) { setLoading(false); return; }

      const [{ data: profiles }, { data: levels }] = await Promise.all([
        supabase.from("profiles").select("user_id, name").in("user_id", allUserIds),
        supabase.from("user_levels").select("user_id, level, character_type").in("user_id", allUserIds),
      ]);

      const nameMap = new Map((profiles || []).map((p: any) => [p.user_id, p.name]));
      const levelMap = new Map((levels || []).map((l: any) => [l.user_id, { level: l.level, character_type: l.character_type || "quokka" }]));

      const sortedXp = Array.from(xpMap.entries())
        .map(([uid, monthXp]) => ({
          user_id: uid,
          total_xp: monthXp,
          level: levelMap.get(uid)?.level || 1,
          name: nameMap.get(uid) || "알 수 없음",
          character_type: (levelMap.get(uid)?.character_type || "quokka") as CharacterType,
        }))
        .sort((a, b) => b.total_xp - a.total_xp)
        .slice(0, 10);
      setRankings(sortedXp);

      // Find my XP rank
      if (user) {
        const allXpSorted = Array.from(xpMap.entries()).sort((a, b) => b[1] - a[1]);
        const myXpIdx = allXpSorted.findIndex(([uid]) => uid === user.id);
        if (myXpIdx >= 0) {
          setMyXpRank(myXpIdx + 1);
          setMyMonthXp(allXpSorted[myXpIdx][1]);
        }
      }

      const sortedAtt = Array.from(countMap.entries())
        .map(([uid, count]) => ({
          user_id: uid,
          name: nameMap.get(uid) || "알 수 없음",
          attendance_count: count,
          level: levelMap.get(uid)?.level || 1,
          character_type: (levelMap.get(uid)?.character_type || "quokka") as CharacterType,
        }))
        .sort((a, b) => b.attendance_count - a.attendance_count);

      if (user) {
        const myIdx = sortedAtt.findIndex((e) => e.user_id === user.id);
        if (myIdx >= 0) {
          setMyAttendanceRank(myIdx + 1);
          setMyAttendanceCount(sortedAtt[myIdx].attendance_count);
        }
      }

      setAttendanceRankings(sortedAtt.slice(0, 10));

      const { data: badgeData } = await supabase.from("user_badges").select("*").eq("badge_month", currentMonth);
      setBadges(badgeData || []);

      const { data: prizeData } = await supabase.from("ranking_prizes").select("*").eq("month_key", currentMonth).order("rank_position", { ascending: true });
      setPrizes((prizeData as any[]) || []);

      setLoading(false);
    };
    fetchAll();
  }, []);

  const awardBadge = async (userId: string, badgeType: string, customLabel?: string) => {
    if (!user) return;
    setAwarding(true);
    try {
      const insertData: any = {
        user_id: userId, badge_type: badgeType, badge_month: currentMonth, awarded_by: user.id,
      };
      if (badgeType === "custom" && customLabel) {
        insertData.custom_label = customLabel;
      }
      const { error: badgeErr } = await supabase.from("user_badges").insert(insertData);
      if (badgeErr) {
        if (badgeErr.message.includes("duplicate")) toast.error("이미 이번 달에 이 배지를 부여했습니다");
        else toast.error("배지 부여 실패");
        setAwarding(false);
        return;
      }
      const bonus = 300;
      const { data: current } = await supabase.from("user_levels").select("total_xp").eq("user_id", userId).maybeSingle();
      if (current) {
        await supabase.from("user_levels").update({ total_xp: (current as any).total_xp + bonus }).eq("user_id", userId);
      }
      const label = getBadgeLabel(badgeType, customLabel);
      await supabase.from("xp_logs").insert({ user_id: userId, xp_amount: bonus, reason: `칭호 보상: ${label}` } as any);
      toast.success(`칭호가 부여되었습니다! (+${bonus} XP)`);
      const { data: badgeData } = await supabase.from("user_badges").select("*").eq("badge_month", currentMonth);
      setBadges(badgeData || []);
      setShowBadgeForm(null);
      setCustomBadgeLabel("");
    } catch { toast.error("칭호 부여 중 오류가 발생했습니다"); }
    setAwarding(false);
  };

  const startEditPrizes = () => {
    const edits: Prize[] = [1, 2, 3].map((pos) => {
      const existing = prizes.find((p: any) => p.rank_position === pos);
      return existing ? { ...existing } as Prize : { rank_position: pos, prize_name: "", prize_image_url: "", month_key: currentMonth };
    });
    setPrizeEdits(edits);
    setEditingPrizes(true);
  };

  const handlePrizeImageUpload = async (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadingIdx(idx);
    const ext = file.name.split(".").pop();
    const path = `prizes/${currentMonth}/${idx + 1}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("workout-media").upload(path, file);
    if (!error) {
      const { data: urlData } = supabase.storage.from("workout-media").getPublicUrl(path);
      setPrizeEdits((prev) => prev.map((p, i) => (i === idx ? { ...p, prize_image_url: urlData.publicUrl } : p)));
    } else { toast.error("이미지 업로드 실패"); }
    setUploadingIdx(null);
  };

  const savePrizes = async () => {
    setSavingPrizes(true);
    for (const prize of prizeEdits) {
      if (prize.id) {
        await supabase.from("ranking_prizes").update({ prize_name: prize.prize_name, prize_image_url: prize.prize_image_url } as any).eq("id", prize.id);
      } else {
        await supabase.from("ranking_prizes").insert({ rank_position: prize.rank_position, prize_name: prize.prize_name, prize_image_url: prize.prize_image_url, month_key: currentMonth } as any);
      }
    }
    const { data: prizeData } = await supabase.from("ranking_prizes").select("*").eq("month_key", currentMonth).order("rank_position", { ascending: true });
    setPrizes((prizeData as any[]) || []);
    setEditingPrizes(false);
    setSavingPrizes(false);
    toast.success("상품이 저장되었습니다!");
  };

  const awardAttendanceKing = async () => {
    if (!user || !isAdmin) return;
    if (!confirm(`${monthLabel} 출석왕 XP를 지금 지급하시겠습니까?\n1위 +500 XP / 2위 +300 XP / 3위 +100 XP`)) return;
    setAwardingAttendance(true);
    try {
      const top3 = attendanceRankings.slice(0, 3);
      for (let i = 0; i < top3.length; i++) {
        const entry = top3[i];
        const xp = ATTENDANCE_REWARDS[i];
        const reason = `${monthLabel} 출석왕 ${i + 1}위`;
        const { data: lvd } = await supabase.from("user_levels").select("total_xp").eq("user_id", entry.user_id).maybeSingle();
        if (lvd) {
          await supabase.from("user_levels").update({ total_xp: (lvd as any).total_xp + xp } as any).eq("user_id", entry.user_id);
          await supabase.from("xp_logs").insert({ user_id: entry.user_id, xp_amount: xp, reason } as any);
        }
      }
      toast.success(`출석왕 XP 지급 완료! (1위 500 / 2위 300 / 3위 100 XP)`);
    } catch { toast.error("지급 중 오류가 발생했습니다"); }
    setAwardingAttendance(false);
  };

  const getMedalIcon = (rank: number) => {
    if (rank === 0) return <Trophy className="w-6 h-6 text-yellow-500" />;
    if (rank === 1) return <Medal className="w-6 h-6 text-gray-400" />;
    if (rank === 2) return <Award className="w-6 h-6 text-amber-700" />;
    return <span className="w-6 h-6 flex items-center justify-center text-sm font-bold text-muted-foreground">{rank + 1}</span>;
  };

  const getUserBadges = (userId: string) => badges.filter((b: any) => b.user_id === userId);

  if (loading) return <Layout><div className="text-center text-muted-foreground py-12">로딩 중...</div></Layout>;

  const renderCharacter = (level: number, characterType: CharacterType) => {
    const img = getCharacterImage(level, characterType);
    return (
      <img src={img} alt="character" className="w-full h-full object-cover" />
    );
  };

  return (
    <Layout>
      <div className="mb-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary"><Crown className="w-5 h-5" /></div>
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground">랭킹</h1>
          <p className="text-muted-foreground text-sm">{monthLabel} 월간 순위</p>
        </div>
      </div>

      {/* Prize Section */}
      <div className="glass-card p-5 mb-6 max-w-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2"><Gift className="w-5 h-5 text-primary" /><h2 className="font-display font-semibold text-foreground">이 달의 상품</h2></div>
          {isAdmin && !editingPrizes && (<button onClick={startEditPrizes} className="text-xs text-primary hover:text-primary/80 font-medium">수정</button>)}
        </div>
        {editingPrizes ? (
          <div className="space-y-4">
            {prizeEdits.map((prize, idx) => (
              <div key={idx} className="p-3 rounded-lg bg-secondary/50 border border-border/50 space-y-2">
                <span className="text-sm font-bold text-foreground">{RANK_LABELS[idx]}</span>
                <input type="text" value={prize.prize_name} onChange={(e) => setPrizeEdits((prev) => prev.map((p, i) => (i === idx ? { ...p, prize_name: e.target.value } : p)))} placeholder="상품명"
                  className="w-full px-3 py-2 rounded-lg bg-card border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                {prize.prize_image_url ? (
                  <div className="relative inline-block">
                    <img src={prize.prize_image_url} alt="상품" className="w-full max-h-32 object-cover rounded-lg" />
                    <button onClick={() => setPrizeEdits((prev) => prev.map((p, i) => (i === idx ? { ...p, prize_image_url: "" } : p)))} className="absolute top-1 right-1 w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"><X className="w-3 h-3" /></button>
                  </div>
                ) : (
                  <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-border text-muted-foreground hover:text-foreground cursor-pointer text-xs">
                    {uploadingIdx === idx ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                    {uploadingIdx === idx ? "업로드 중..." : "상품 이미지 추가"}
                    <input type="file" accept="image/*" onChange={(e) => handlePrizeImageUpload(idx, e)} className="hidden" disabled={uploadingIdx === idx} />
                  </label>
                )}
              </div>
            ))}
            <div className="flex gap-2">
              <button onClick={savePrizes} disabled={savingPrizes} className="flex-1 py-2.5 rounded-xl gradient-primary text-primary-foreground font-semibold flex items-center justify-center gap-2 text-sm disabled:opacity-50"><Save className="w-4 h-4" /> {savingPrizes ? "저장 중..." : "저장"}</button>
              <button onClick={() => setEditingPrizes(false)} className="px-4 py-2.5 rounded-xl bg-secondary text-muted-foreground text-sm">취소</button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3].map((pos) => {
              const prize = prizes.find((p: any) => p.rank_position === pos);
              return (
                <div key={pos} className="text-center p-3 rounded-xl bg-secondary/50 border border-border/50">
                  <div className="text-lg mb-1">{pos === 1 ? "🥇" : pos === 2 ? "🥈" : "🥉"}</div>
                  {prize?.prize_image_url && (<img src={(prize as any).prize_image_url} alt="상품" className="w-full h-16 object-cover rounded-lg mb-2" />)}
                  <div className="text-xs font-medium text-foreground leading-tight">{prize ? (prize as any).prize_name : "미정"}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Hall of Fame + Tabs side by side on desktop, stacked on mobile */}
      <div className="max-w-2xl space-y-6">
        <LastMonthWinners />

        <Tabs defaultValue="xp">
          <TabsList className="bg-card border border-border w-full">
            <TabsTrigger value="xp" className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><Crown className="w-4 h-4 mr-1" /> XP 랭킹</TabsTrigger>
            <TabsTrigger value="attendance" className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><CalendarCheck className="w-4 h-4 mr-1" /> 출석왕</TabsTrigger>
            <TabsTrigger value="guide" className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><Gift className="w-4 h-4 mr-1" /> XP 가이드</TabsTrigger>
          </TabsList>

        <TabsContent value="xp" className="space-y-3 mt-4">
          {/* My XP Rank */}
          {myXpRank && (
            <div className="glass-card p-4 border-primary/30 bg-primary/5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2"><Crown className="w-5 h-5 text-primary" /><span className="text-sm font-semibold text-foreground">내 XP 순위</span></div>
                <div className="text-right">
                  <span className="text-lg font-bold text-primary">{myXpRank}위</span>
                  <span className="text-sm text-muted-foreground ml-2">({myMonthXp.toLocaleString()} XP)</span>
                </div>
              </div>
            </div>
          )}
          {rankings.map((entry, idx) => {
            const levelInfo = getLevelInfo(entry.level, entry.character_type);
            const entryBadges = getUserBadges(entry.user_id);
            const isMe = entry.user_id === user?.id;
            return (
              <div key={entry.user_id}>
                <div className={`glass-card p-4 flex items-center gap-3 animate-fade-in ${isMe ? "border-primary/30 bg-primary/5" : ""} ${idx < 3 ? "border-primary/20" : ""}`} style={{ animationDelay: `${idx * 0.06}s` }}>
                  <div className="w-8 flex items-center justify-center shrink-0">{getMedalIcon(idx)}</div>
                  <div className="w-12 h-12 rounded-xl bg-secondary overflow-hidden shrink-0">
                    {renderCharacter(entry.level, entry.character_type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display font-semibold text-foreground text-sm truncate">{entry.name}</span>
                      {isMe && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-bold">나</span>}
                      {entryBadges.map((b: any) => (
                        <span key={b.id} className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${getBadgeColor(b.badge_type)}`}>
                          {getBadgeLabel(b.badge_type, b.custom_label)}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Shield className="w-3 h-3 text-primary" />
                      <span className="text-xs text-primary font-medium">Lv.{entry.level}</span>
                      <span className="text-xs text-muted-foreground">{levelInfo.name}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-foreground">{entry.total_xp.toLocaleString()}</div>
                    <div className="text-[10px] text-muted-foreground">이번 달 XP</div>
                  </div>
                  {isAdmin && (
                    <button onClick={() => setShowBadgeForm(showBadgeForm === entry.user_id ? null : entry.user_id)}
                      className="p-1.5 rounded-lg bg-secondary hover:bg-primary/10 text-muted-foreground hover:text-primary transition-all shrink-0" title="칭호 부여">
                      <Star className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {/* Badge award form */}
                {isAdmin && showBadgeForm === entry.user_id && (
                  <div className="ml-8 mt-2 p-3 rounded-xl bg-card border border-border space-y-2 animate-fade-in">
                    <div className="text-xs font-semibold text-foreground mb-1">칭호 부여: {entry.name}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {BADGE_PRESETS.map(bp => (
                        <button key={bp.value} onClick={() => awardBadge(entry.user_id, bp.value)}
                          disabled={awarding || entryBadges.some((b: any) => b.badge_type === bp.value)}
                          className={`text-[10px] px-2 py-1 rounded-full font-bold transition-all ${entryBadges.some((b: any) => b.badge_type === bp.value) ? "opacity-40 cursor-default" : "hover:opacity-80 cursor-pointer"} ${bp.color}`}>
                          {bp.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2 items-center">
                      <input type="text" value={customBadgeLabel} onChange={(e) => setCustomBadgeLabel(e.target.value)} placeholder="커스텀 칭호 입력..."
                        className="flex-1 text-xs px-3 py-1.5 rounded-lg bg-secondary border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
                      <button onClick={() => { if (customBadgeLabel.trim()) awardBadge(entry.user_id, "custom", customBadgeLabel.trim()); }}
                        disabled={awarding || !customBadgeLabel.trim()}
                        className="text-xs px-3 py-1.5 rounded-lg gradient-primary text-primary-foreground font-semibold disabled:opacity-50">
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {rankings.length === 0 && <p className="text-center text-muted-foreground py-12">아직 랭킹 데이터가 없습니다</p>}
        </TabsContent>

        <TabsContent value="attendance" className="space-y-3 mt-4">
          {/* Month-end reward info */}
          <div className="rounded-xl bg-yellow-500/10 border border-yellow-500/20 p-3">
            <p className="text-xs text-yellow-600 dark:text-yellow-400 font-medium">
              🏆 매월 말일 22:00 — 이번 달 출석왕에게 XP가 자동 지급됩니다!
            </p>
            <p className="text-xs text-muted-foreground mt-1">1위 +500 XP &nbsp;·&nbsp; 2위 +300 XP &nbsp;·&nbsp; 3위 +100 XP</p>
          </div>
          {isAdmin && attendanceRankings.length > 0 && (
            <button
              onClick={awardAttendanceKing}
              disabled={awardingAttendance}
              className="w-full py-2.5 rounded-xl gradient-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Trophy className="w-4 h-4" />
              {awardingAttendance ? "XP 지급 중..." : `${monthLabel} 출석왕 XP 지금 지급`}
            </button>
          )}
          {myAttendanceRank && (
            <div className="glass-card p-4 border-primary/30 bg-primary/5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2"><CalendarCheck className="w-5 h-5 text-primary" /><span className="text-sm font-semibold text-foreground">내 출석 현황</span></div>
                <div className="text-right">
                  <span className="text-lg font-bold text-primary">{myAttendanceRank}위</span>
                  <span className="text-sm text-muted-foreground ml-2">({myAttendanceCount}일 출석)</span>
                </div>
              </div>
            </div>
          )}
          {attendanceRankings.map((entry, idx) => {
            const isMe = entry.user_id === user?.id;
            return (
              <div key={entry.user_id} className={`glass-card p-4 flex items-center gap-3 animate-fade-in ${isMe ? "border-primary/30 bg-primary/5" : ""} ${idx < 3 ? "border-primary/20" : ""}`} style={{ animationDelay: `${idx * 0.06}s` }}>
                <div className="w-8 flex items-center justify-center shrink-0">{getMedalIcon(idx)}</div>
                <div className="w-10 h-10 rounded-xl bg-secondary overflow-hidden shrink-0">
                  {renderCharacter(entry.level, entry.character_type)}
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
          {attendanceRankings.length === 0 && <p className="text-center text-muted-foreground py-12">아직 이번 달 출석 데이터가 없습니다</p>}
        </TabsContent>

        <TabsContent value="guide" className="mt-4">
          <div className="glass-card p-5 space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <Gift className="w-5 h-5 text-primary" />
              <h3 className="font-display font-semibold text-foreground">XP 획득 방법</h3>
            </div>
            {[
              { icon: "📅", label: "출석 체크", desc: "앱에 접속하여 출석 체크", xp: 50 },
              { icon: "🏋️", label: "운동 일지 작성", desc: "운동 기록을 저장하면 지급", xp: 50 },
              { icon: "🥗", label: "식단 기록", desc: "식단을 기록하면 지급 (하루 1회)", xp: 30 },
              { icon: "🎯", label: "칼로리 달성", desc: "목표 칼로리 90~110% 달성", xp: 30 },
              { icon: "✨", label: "퍼펙트한 식단", desc: "칼로리 + 탄단지 모두 70% 이상 달성", xp: 100 },
              { icon: "💪", label: "PR 신기록", desc: "운동 중량 개인 최고 기록 달성", xp: 50 },
              { icon: "🏅", label: "칭호 획득", desc: "관리자로부터 칭호 부여 시", xp: 300 },
              { icon: "🔥", label: "3일 연속 출석", desc: "3일 연속으로 운동 기록 시", xp: 100 },
              { icon: "⚡", label: "7일 연속 출석", desc: "7일 연속으로 운동 기록 시", xp: 200 },
            ].map(({ icon, label, desc, xp }) => (
              <div key={label} className="flex items-center gap-3 p-3 rounded-xl bg-secondary/40 border border-border/50">
                <span className="text-2xl w-9 text-center shrink-0">{icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-foreground">{label}</div>
                  <div className="text-xs text-muted-foreground">{desc}</div>
                </div>
                <span className="text-sm font-bold text-primary shrink-0">+{xp} XP</span>
              </div>
            ))}
            <div className="mt-4 rounded-xl bg-yellow-500/10 border border-yellow-500/20 p-3">
              <div className="text-xs font-semibold text-yellow-600 dark:text-yellow-400 mb-2">🏆 월간 출석왕 보너스 (매월 말일 22:00 지급)</div>
              {[["🥇 1위", 500], ["🥈 2위", 300], ["🥉 3위", 100]].map(([rank, xp]) => (
                <div key={String(rank)} className="flex items-center justify-between py-1">
                  <span className="text-xs text-foreground">{rank}</span>
                  <span className="text-xs font-bold text-yellow-600 dark:text-yellow-400">+{xp} XP</span>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>
      </Tabs>
      </div>
    </Layout>
  );
};

export default Ranking;
