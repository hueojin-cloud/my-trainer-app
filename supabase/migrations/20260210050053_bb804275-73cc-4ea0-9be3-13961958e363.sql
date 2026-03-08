
-- Fix: restrict notification inserts to admin or via trigger (security definer handles it)
DROP POLICY IF EXISTS "System can insert notifications" ON public.notifications;
CREATE POLICY "Admin can insert notifications"
ON public.notifications FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Also allow admin to delete notifications
CREATE POLICY "Admin can delete own notifications"
ON public.notifications FOR DELETE
USING (admin_user_id = auth.uid());
