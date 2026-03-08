import { Users, Home, BookOpen, Settings, Crown, ClipboardList, CalendarDays } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

const MobileBottomNav = () => {
  const location = useLocation();
  const { isAdmin } = useAuth();

  const navItems = [
    { icon: Home, label: "홈", path: "/", show: true },
    { icon: Users, label: "회원", path: "/members", show: isAdmin },
    { icon: ClipboardList, label: "관리", path: `/members/me`, show: !isAdmin },
    { icon: CalendarDays, label: "스케줄", path: "/schedule", show: isAdmin },
    { icon: BookOpen, label: "운동법", path: "/equipment", show: !isAdmin },
    { icon: Crown, label: "랭킹", path: "/ranking", show: true },
    { icon: Settings, label: "설정", path: "/settings", show: true },
  ];

  const visibleItems = navItems.filter((i) => i.show);

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border md:hidden safe-bottom">
      <div className="flex items-center justify-around px-1 py-2">
        {visibleItems.map((item) => {
          const isActive =
            location.pathname === item.path ||
            (item.path !== "/" && location.pathname.startsWith(item.path));
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-medium transition-colors ${
                isActive
                  ? "text-primary"
                  : "text-muted-foreground"
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileBottomNav;
