import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export interface MemberNotification {
  id: string;
  user_id: string;
  type: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export const useMemberNotifications = () => {
  const { user, isAdmin } = useAuth();
  const [notifications, setNotifications] = useState<MemberNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = useCallback(async () => {
    if (!user || isAdmin) return;
    const { data } = await supabase
      .from("member_notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(30);

    if (data) {
      const typed = data as unknown as MemberNotification[];
      setNotifications(typed);
      setUnreadCount(typed.filter((n) => !n.is_read).length);
    }
  }, [user, isAdmin]);

  const markAsRead = async (id: string) => {
    await supabase.from("member_notifications").update({ is_read: true } as any).eq("id", id);
    fetchNotifications();
  };

  const markAllAsRead = async () => {
    if (!user) return;
    await supabase.from("member_notifications").update({ is_read: true } as any).eq("user_id", user.id).eq("is_read", false);
    fetchNotifications();
  };

  useEffect(() => {
    fetchNotifications();
    if (!user || isAdmin) return;

    const channel = supabase
      .channel("member-notifications-realtime")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "member_notifications", filter: `user_id=eq.${user.id}` }, () => {
        fetchNotifications();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, isAdmin, fetchNotifications]);

  return { notifications, unreadCount, markAsRead, markAllAsRead };
};
