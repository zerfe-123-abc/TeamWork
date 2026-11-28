import { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import apiClient from "../api/client";

const AppLayout = () => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let isMounted = true;
    const loadLayoutData = async () => {
      try {
        const [meRes, notifRes] = await Promise.allSettled([
          apiClient.get("/auth/me"),
          apiClient.get("/notifications"),
        ]);

        if (isMounted) {
          if (meRes.status === "fulfilled" && meRes.value?.data?.user) {
            setCurrentUser(meRes.value.data.user);
          }
          if (notifRes.status === "fulfilled") {
            const notifs = notifRes.value?.data?.notifications ?? notifRes.value?.data ?? [];
            const unread = Array.isArray(notifs)
              ? notifs.filter((n) => n.readAt === null).length
              : 0;
            setUnreadCount(unread);
          }
        }
      } catch (err) {
        console.error("Layout data load error:", err);
      }
    };

    loadLayoutData();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 text-gray-900 font-sans antialiased">
      {/* Top Navbar */}
      <Navbar
        onToggleMobileMenu={() => setMobileSidebarOpen((prev) => !prev)}
        currentUser={currentUser}
        unreadCount={unreadCount}
      />

      {/* Main Container: Sidebar + Content */}
      <div className="flex flex-1 relative">
        <Sidebar
          mobileOpen={mobileSidebarOpen}
          onClose={() => setMobileSidebarOpen(false)}
          unreadCount={unreadCount}
        />

        {/* Dynamic page content */}
        <main className="flex-1 w-full min-w-0 p-4 sm:p-6 md:p-8 overflow-y-auto">
          <Outlet context={{ currentUser }} />
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
