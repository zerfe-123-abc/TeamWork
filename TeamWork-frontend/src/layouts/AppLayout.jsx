import { useState } from "react";
import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import { useAuth } from "../context/useAuth";
import { useNotifications } from "../context/useNotifications";

const AppLayout = () => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const { user: currentUser } = useAuth();
  const { unreadCount } = useNotifications();

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900 font-sans antialiased">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Top Navbar */}
      <Navbar
        onToggleMobileMenu={() => setMobileSidebarOpen((prev) => !prev)}
        mobileMenuOpen={mobileSidebarOpen}
        currentUser={currentUser}
        unreadCount={unreadCount}
      />

      {/* Main Container: Sidebar + Content */}
      <div className="flex flex-1 relative">
        <Sidebar
          mobileOpen={mobileSidebarOpen}
          onClose={() => setMobileSidebarOpen(false)}
          unreadCount={unreadCount}
          currentUser={currentUser}
        />

        {/* Dynamic page content */}
        <main id="main-content" tabIndex={-1} className="flex-1 w-full min-w-0 p-4 sm:p-6 md:p-8 focus:outline-none">
          <div className="mx-auto w-full max-w-7xl">
            <Outlet context={{ currentUser }} />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
