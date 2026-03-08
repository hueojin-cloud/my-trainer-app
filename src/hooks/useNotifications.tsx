import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export interface Notification {
  id: string;
  member_user_id: string;
  member_name: string;
  type: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export const useNotifications = () => {
  const { user, isAdmin } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [memberUpdates, setMemberUpdates] = useState<Set<string>>(new Set());
  const viewedMembersRef = useRef<Set<string>>(new Set());

  const fetchNotifications = useCallback(async () => {
    if (!user || !isAdmin) return;
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("admin_user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (data) {
      const typed = data as unknown as Notification[];
      setNotifications(typed);
      setUnreadCount(typed.filter((n) => !n.is_read).length);
      const updatedMembers = new Set(typed.filter((n) => !n.is_read).map((n) => n.member_user_id));
      viewedMembersRef.current.forEach((id) => updatedMembers.delete(id));
      setMemberUpdates(updatedMembers);
    }
  }, [user, isAdmin]);

  const markAsRead = async (id: string) => {
    await supabase.from("notifications").update({ is_read: true } as any).eq("id", id);
    fetchNotifications();
  };

  const markAllAsRead = async () => {
    if (!user) return;
    await supabase.from("notifications").update({ is_read: true } as any).eq("admin_user_id", user.id).eq("is_read", false);
    fetchNotifications();
  };

  const markMemberViewed = useCallback((memberUserId: string) => {
    viewedMembersRef.current.add(memberUserId);
    setMemberUpdates((prev) => {
      const next = new Set(prev);
      next.delete(memberUserId);
      return next;
    });
    if (user) {
      supabase.from("notifications").update({ is_read: true } as any)
        .eq("admin_user_id", user.id)
        .eq("member_user_id", memberUserId)
        .eq("is_read", false)
        .then(() => fetchNotifications());
    }
  }, [user, fetchNotifications]);

  useEffect(() => {
    fetchNotifications();

    if (!user || !isAdmin) return;

    const channel = supabase
      .channel("notifications-realtime")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications" }, () => {
        fetchNotifications();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, isAdmin, fetchNotifications]);

  return { notifications, unreadCount, memberUpdates, markAsRead, markAllAsRead, markMemberViewed, fetchNotifications };
};
