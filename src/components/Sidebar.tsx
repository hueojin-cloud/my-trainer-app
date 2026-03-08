import { Dumbbell, Users, BarChart3, Home, BookOpen, Settings, Crown, ClipboardList, CalendarDays } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

const Sidebar = () => {
  const location = useLocation();
  const { profile, isAdmin, signOut } = useAuth();

  const navItems = [
    { icon: Home, label: "대시보드", path: "/", show: true },
    { icon: Users, label: "회원 관리", path: "/members", show: isAdmin },
    { icon: ClipboardList, label: "관리", path: `/members/me`, show: !isAdmin },
    { icon: BookOpen, label: "운동 방법", path: "/equipment", show: true },
    { icon: CalendarDays, label: "스케줄", path: "/schedule", show: isAdmin },
    { icon: Crown, label: "랭킹", path: "/ranking", show: true },
    { icon: BarChart3, label: "리포트", path: "/report/me", show: true },
    { icon: Settings, label: "설정", path: "/settings", show: true },
  ];

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-card border-r border-border flex-col z-50 hidden md:flex">
      <div className="p-6 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center">
            <Dumbbell className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-display font-bold text-lg text-foreground">The Coach. HJ</h1>
            <p className="text-xs text-muted-foreground">박현진의 밀착관리</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {navItems.filter((i) => i.show).map((item) => {
          const isActive = location.pathname === item.path ||
            (item.path !== "/" && location.pathname.startsWith(item.path));
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive
                  ? "bg-primary/10 text-primary glow-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
              }`}
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border">
        <div className="flex items-center gap-3 px-4 py-3">
          <div className="w-9 h-9 rounded-full gradient-primary flex items-center justify-center text-sm font-bold text-primary-foreground">
            {profile?.name?.slice(0, 2) || "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">{profile?.name || "사용자"}</p>
            <p className="text-xs text-muted-foreground">{isAdmin ? "관리자" : "회원"}</p>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
