import { ReactNode } from "react";
import Sidebar from "./Sidebar";
import MobileBottomNav from "./MobileBottomNav";
import NotificationBell from "./NotificationBell";
import { useAuth } from "@/hooks/useAuth";

const Layout = ({ children }: { children: ReactNode }) => {
  const { isAdmin } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <MobileBottomNav />
      <main className="md:ml-64 p-4 md:p-8 pb-20 md:pb-8">
        {isAdmin && (
          <div className="flex justify-end mb-2 md:mb-0 md:fixed md:top-4 md:right-6 z-40">
            <NotificationBell />
          </div>
        )}
        {children}
      </main>
    </div>
  );
};

export default Layout;
