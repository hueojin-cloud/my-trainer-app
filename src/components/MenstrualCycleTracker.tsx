import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Heart, Plus, Trash2 } from "lucide-react";

interface Cycle {
  id: string;
  start_date: string;
  end_date: string | null;
  notes: string;
}

const MenstrualCycleTracker = () => {
  const { user } = useAuth();
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchCycles = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("menstrual_cycles")
      .select("*")
      .eq("user_id", user.id)
      .order("start_date", { ascending: false })
      .limit(10);
    setCycles((data as Cycle[]) || []);
  };

  useEffect(() => { fetchCycles(); }, [user]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !startDate) return;
    setSaving(true);
    const { error } = await supabase.from("menstrual_cycles").insert({
      user_id: user.id,
      start_date: startDate,
      end_date: endDate || null,
      notes,
    });
    if (error) toast.error("저장 실패: " + error.message);
    else {
      toast.success("기록이 추가되었습니다");
      setStartDate(""); setEndDate(""); setNotes("");
      fetchCycles();
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("menstrual_cycles").delete().eq("id", id);
    if (error) toast.error("삭제 실패");
    else fetchCycles();
  };

  return (
    <div className="glass-card p-6">
      <div className="flex items-center gap-2 mb-4">
        <Heart className="w-5 h-5 text-destructive" />
        <h2 className="text-lg font-display font-semibold text-foreground">생리 주기 기록</h2>
      </div>

      <form onSubmit={handleAdd} className="space-y-3 mb-6">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-muted-foreground block mb-1">시작일</label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required
              className="w-full px-3 py-2.5 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground block mb-1">종료일</label>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
        </div>
        <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="다음 예상일을 기록해주시면 감사하겠습니다 😊"
          className="w-full px-3 py-2.5 rounded-lg bg-secondary border border-border text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
        <button type="submit" disabled={saving}
          className="w-full py-2.5 rounded-xl bg-destructive/10 text-destructive border border-destructive/20 font-medium text-sm hover:bg-destructive/20 transition-colors flex items-center justify-center gap-2 disabled:opacity-50">
          <Plus className="w-4 h-4" /> {saving ? "저장 중..." : "기록 추가"}
        </button>
      </form>

      <div className="space-y-2">
        {cycles.map((c) => (
          <div key={c.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 border border-border/50">
            <div>
              <p className="text-sm text-foreground font-medium">{c.start_date} ~ {c.end_date || "진행 중"}</p>
              {c.notes && <p className="text-xs text-muted-foreground mt-0.5">{c.notes}</p>}
            </div>
            <button onClick={() => handleDelete(c.id)} className="text-muted-foreground hover:text-destructive transition-colors">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
        {cycles.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">기록이 없습니다</p>}
      </div>
    </div>
  );
};

export default MenstrualCycleTracker;
