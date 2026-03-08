import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { supabase } from "@/integrations/supabase/client";
import { Search, ChevronRight } from "lucide-react";
import { Link, Navigate } from "react-router-dom";

interface MemberProfile {
  user_id: string;
  name: string;
  gender: string | null;
  goal: string;
  age: number | null;
}

const Members = () => {
  const { isAdmin } = useAuth();
  const { memberUpdates } = useNotifications();
  const [search, setSearch] = useState("");
  const [members, setMembers] = useState<MemberProfile[]>([]);

  useEffect(() => {
    const fetchMembers = async () => {
      const { data } = await supabase.from("profiles").select("*");
      setMembers((data as MemberProfile[]) || []);
    };
    fetchMembers();
  }, []);

  if (!isAdmin) return <Navigate to="/" replace />;

  const filtered = members.filter(
    (m) => m.name?.includes(search) || m.goal?.includes(search)
  );

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-foreground">회원 관리</h1>
        <p className="text-muted-foreground mt-1">전체 회원을 관리하고 진행 상황을 확인하세요</p>
      </div>

      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="회원 이름 또는 목표로 검색..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-11 pr-4 py-3 rounded-xl bg-card border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
        />
      </div>

      <div className="space-y-3">
        {filtered.map((member, i) => (
          <Link
            key={member.user_id}
            to={`/members/${member.user_id}`}
            className="glass-card p-5 flex items-center gap-4 hover:border-primary/30 transition-all duration-300 group animate-fade-in opacity-0"
            style={{ animationDelay: `${i * 0.08}s` }}
          >
            <div className="relative w-12 h-12 rounded-full gradient-primary flex items-center justify-center text-sm font-bold text-primary-foreground shrink-0">
              {member.name?.slice(0, 2) || "U"}
              {memberUpdates.has(member.user_id) && (
                <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-green-500 border-2 border-card" />
              )}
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
                {member.age && <span className="text-sm text-muted-foreground">{member.age}세</span>}
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
          </Link>
        ))}
        {filtered.length === 0 && (
          <p className="text-center text-muted-foreground py-12">검색 결과가 없습니다</p>
        )}
      </div>
    </Layout>
  );
};

export default Members;
