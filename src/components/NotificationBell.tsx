import { Bell } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useNotifications } from "@/hooks/useNotifications";
import { useMemberNotifications } from "@/hooks/useMemberNotifications";
import { useAuth } from "@/hooks/useAuth";
import { formatDistanceToNow } from "date-fns";
import { ko } from "date-fns/locale";
import { Link } from "react-router-dom";

const NotificationBell = () => {
  const { isAdmin } = useAuth();
  const adminNotifs = useNotifications();
  const memberNotifs = useMemberNotifications();

  const notifications = isAdmin
    ? adminNotifs.notifications.map(n => ({ id: n.id, message: n.message, is_read: n.is_read, created_at: n.created_at, link: `/members/${n.member_user_id}`, onRead: () => adminNotifs.markAsRead(n.id) }))
    : memberNotifs.notifications.map(n => ({ id: n.id, message: n.message, is_read: n.is_read, created_at: n.created_at, link: "/members/me", onRead: () => memberNotifs.markAsRead(n.id) }));

  const unreadCount = isAdmin ? adminNotifs.unreadCount : memberNotifs.unreadCount;
  const markAllAsRead = isAdmin ? adminNotifs.markAllAsRead : memberNotifs.markAllAsRead;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="relative p-2 rounded-lg hover:bg-secondary transition-colors">
          <Bell className="w-5 h-5 text-muted-foreground" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="p-3 border-b border-border flex items-center justify-between">
          <h4 className="font-semibold text-sm text-foreground">알림</h4>
          {unreadCount > 0 && (
            <button onClick={markAllAsRead} className="text-xs text-primary hover:text-primary/80">
              모두 읽음
            </button>
          )}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {notifications.length === 0 ? (
            <p className="text-center text-muted-foreground text-sm py-8">알림이 없습니다</p>
          ) : (
            notifications.slice(0, 20).map((n) => (
              <Link
                key={n.id}
                to={n.link}
                onClick={() => !n.is_read && n.onRead()}
                className={`block px-3 py-3 border-b border-border/50 hover:bg-secondary/50 transition-colors ${
                  !n.is_read ? "bg-primary/5" : ""
                }`}
              >
                <div className="flex items-start gap-2">
                  {!n.is_read && <span className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />}
                  <div className={!n.is_read ? "" : "ml-4"}>
                    <p className="text-sm text-foreground">{n.message}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: ko })}
                    </p>
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default NotificationBell;
