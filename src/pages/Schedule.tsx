import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/Layout";
import { CalendarDays, ChevronLeft, ChevronRight, Save } from "lucide-react";
import { toast } from "sonner";

const TIME_SLOTS: string[] = [];
for (let h = 6; h <= 23; h++) {
  TIME_SLOTS.push(`${String(h).padStart(2, "0")}:00`);
  if (h < 23) TIME_SLOTS.push(`${String(h).padStart(2, "0")}:30`);
}

const DAY_LABELS = ["월", "화", "수", "목", "금", "토", "일"];

const getMonday = (date: Date): Date => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
};

const formatDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const addDays = (d: Date, n: number) => {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
};

const Schedule = () => {
  const { user, isAdmin } = useAuth();
  const [weekOffset, setWeekOffset] = useState(0);
  const [scheduleData, setScheduleData] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const today = new Date();
  const monday = getMonday(today);
  const currentMonday = addDays(monday, weekOffset * 7);
  const weekStart = formatDate(currentMonday);

  const weekLabel = weekOffset === 0 ? "이번 주" : weekOffset === 1 ? "다음 주" : weekOffset === -1 ? "지난 주" : `${weekOffset > 0 ? "+" : ""}${weekOffset}주`;
  const monthDay = (idx: number) => {
    const d = addDays(currentMonday, idx);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  };

  const fetchSchedule = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("trainer_schedules")
      .select("day_of_week, time_slot, content")
      .eq("week_start", weekStart);

    const map: Record<string, string> = {};
    (data || []).forEach((row: any) => {
      map[`${row.day_of_week}-${row.time_slot.replace(":", "-")}`] = row.content;
    });
    setScheduleData(map);
    setLoading(false);
  }, [weekStart]);

  useEffect(() => { fetchSchedule(); }, [fetchSchedule]);

  const updateCell = (dayIdx: number, timeSlot: string, value: string) => {
    setScheduleData(prev => ({ ...prev, [`${dayIdx}-${timeSlot}`]: value }));
  };

  const handleSave = async () => {
    if (!user || !isAdmin) return;
    setSaving(true);
    await supabase.from("trainer_schedules").delete().eq("week_start", weekStart).eq("admin_user_id", user.id);
    const rows = Object.entries(scheduleData)
      .filter(([, v]) => v.trim())
      .map(([key, content]) => {
        const parts = key.split("-");
        const dayOfWeek = parseInt(parts[0]);
        const timeSlot = parts.slice(1).join(":");
        return { admin_user_id: user.id, week_start: weekStart, day_of_week: dayOfWeek, time_slot: timeSlot, content };
      });
    if (rows.length > 0) {
      const { error } = await supabase.from("trainer_schedules").insert(rows as any);
      if (error) { toast.error("저장 실패"); setSaving(false); return; }
    }
    toast.success("스케줄이 저장되었습니다!");
    setSaving(false);
  };

  const cellKey = (dayIdx: number, time: string) => `${dayIdx}-${time.replace(":", "-")}`;

  return (
    <Layout>
      {/* Header */}
      <div className="mb-4 flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
          <CalendarDays className="w-5 h-5" />
        </div>
        <h1 className="text-xl font-display font-bold text-foreground">스케줄</h1>
      </div>

      {/* Week navigation - compact */}
      <div className="flex items-center justify-between mb-3 glass-card px-4 py-2.5">
        <button
          onClick={() => setWeekOffset(weekOffset - 1)}
          className="p-1.5 rounded-lg bg-secondary text-foreground hover:bg-secondary/80 transition-all"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="text-center">
          <span className="text-sm font-bold text-foreground">{weekLabel}</span>
          <span className="text-xs text-muted-foreground ml-2">
            {monthDay(0)} ~ {monthDay(6)}
          </span>
        </div>
        <button
          onClick={() => setWeekOffset(weekOffset + 1)}
          className="p-1.5 rounded-lg bg-secondary text-foreground hover:bg-secondary/80 transition-all"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {loading ? (
        <div className="text-center text-muted-foreground py-12 text-sm">로딩 중...</div>
      ) : (
        <>
          {/* Compact schedule grid */}
          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full border-collapse min-w-[520px]">
              <thead>
                <tr>
                  <th className="sticky left-0 bg-background z-10 p-1 text-[10px] text-muted-foreground font-medium w-12 border-b border-border" />
                  {DAY_LABELS.map((day, idx) => {
                    const isToday = formatDate(addDays(currentMonday, idx)) === formatDate(today);
                    return (
                      <th
                        key={idx}
                        className={`p-1 text-center border-b border-border ${isToday ? "text-primary" : "text-foreground"}`}
                      >
                        <div className={`text-[11px] font-bold ${isToday ? "bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center mx-auto" : ""}`}>
                          {day}
                        </div>
                        <div className="text-[9px] text-muted-foreground mt-0.5">{monthDay(idx)}</div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {TIME_SLOTS.map((time, timeIdx) => (
                  <tr key={time} className={timeIdx % 2 === 0 ? "" : "bg-secondary/20"}>
                    <td className="sticky left-0 bg-background z-10 p-0.5 text-[10px] text-muted-foreground font-mono text-right pr-1.5 border-r border-border whitespace-nowrap">
                      {time}
                    </td>
                    {DAY_LABELS.map((_, dayIdx) => {
                      const key = cellKey(dayIdx, time);
                      const value = scheduleData[key] || "";
                      const isToday = formatDate(addDays(currentMonday, dayIdx)) === formatDate(today);
                      return (
                        <td key={dayIdx} className={`p-0 border-r border-b border-border/50 ${isToday ? "bg-primary/5" : ""}`}>
                          {isAdmin ? (
                            <input
                              type="text"
                              value={value}
                              onChange={(e) => updateCell(dayIdx, time.replace(":", "-"), e.target.value)}
                              className="w-full px-1 py-1 text-[16px] sm:text-[11px] bg-transparent text-foreground focus:outline-none focus:bg-primary/10 text-center min-h-[28px]"
                            />
                          ) : (
                            <div className={`px-1 py-1 text-[11px] text-center min-h-[28px] flex items-center justify-center ${value ? "text-foreground font-medium" : "text-transparent"}`}>
                              {value || "."}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {isAdmin && (
            <div className="mt-3">
              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full py-3 rounded-xl gradient-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
              >
                <Save className="w-4 h-4" /> {saving ? "저장 중..." : "스케줄 저장"}
              </button>
            </div>
          )}
        </>
      )}
    </Layout>
  );
};

export default Schedule;
