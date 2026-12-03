import { useEffect } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Activity,
  Bell,
  CheckSquare,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Users,
  X,
} from "lucide-react";
import Avatar from "./ui/Avatar";
import { useAuth } from "../context/useAuth";

const NAV_ITEMS = [
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Projects",
    path: "/projects",
    icon: FolderKanban,
  },
  {
    name: "Tasks",
    path: "/tasks",
    icon: CheckSquare,
  },
  {
    name: "Team",
    path: "/team",
    icon: Users,
  },
  {
    name: "Notifications",
    path: "/notifications",
    icon: Bell,
    badgeKey: "notifications",
  },
  {
    name: "Activity",
    path: "/activity",
    icon: Activity,
  },
];

const Sidebar = ({ mobileOpen, onClose, unreadCount = 0, currentUser }) => {
  const navigate = useNavigate();
  const { user: authUser, logout } = useAuth();
  const activeUser = currentUser || authUser;

  useEffect(() => {
    if (!mobileOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose?.();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen, onClose]);

  const handleSignOut = () => {
    logout();
    onClose?.();
    navigate("/");
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-[#1E1B4B] text-slate-100">
      {/* Top Brand (Mobile Drawer) + Workspace Navigation */}
      <div className="flex-1 overflow-y-auto">
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4 md:hidden">
          <Link
            to="/dashboard"
            onClick={onClose}
            className="flex items-center gap-2.5 rounded-lg focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-base font-bold text-white shadow-xs ring-1 ring-white/15">
              TF
            </div>
            <span className="text-lg font-bold tracking-tight text-white">TeamFlow</span>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-indigo-200 transition hover:bg-white/10 hover:text-white focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="px-4 pt-5 pb-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-indigo-300/80">
            Workspace
          </h2>
        </div>

        <nav aria-label="Primary" className="px-3 pb-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const hasBadge = item.badgeKey === "notifications" && unreadCount > 0;

            return (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={onClose}
                end={item.path === "/"}
                className={({ isActive }) =>
                  `group relative flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                    isActive
                      ? "bg-indigo-600 text-white font-semibold shadow-xs ring-1 ring-indigo-400/30"
                      : "text-indigo-100/80 hover:bg-white/8 hover:text-white"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="flex min-w-0 items-center gap-3">
                      <Icon
                        className={`h-4 w-4 shrink-0 transition ${
                          isActive
                            ? "text-white"
                            : "text-indigo-300/80 group-hover:text-white"
                        }`}
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.name}</span>
                    </div>

                    {hasBadge && (
                      <span
                        className={`ml-2 inline-flex min-w-5 items-center justify-center rounded-full px-2 py-0.5 text-xs font-semibold leading-none ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-indigo-500/80 text-white"
                        }`}
                      >
                        {unreadCount > 99 ? "99+" : unreadCount}
                        <span className="sr-only"> unread notifications</span>
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom User & Account Section */}
      <div className="border-t border-white/10 p-3 space-y-1.5">
        <Link
          to="/profile"
          onClick={onClose}
          className="group flex items-center gap-3 rounded-lg p-2 transition hover:bg-white/8 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Avatar
            name={activeUser?.name || "User"}
            colorKey={activeUser?.id || activeUser?._id || activeUser?.name || "User"}
            size="sm"
            className="ring-2 ring-white/15"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white group-hover:text-indigo-100">
              {activeUser?.name || "User"}
            </p>
            <p className="truncate text-xs text-indigo-200/80">
              {activeUser?.email || "View profile"}
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-indigo-200/85 transition hover:bg-white/8 hover:text-white focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0 text-indigo-300/80" strokeWidth={2} aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden md:flex md:sticky md:top-16 md:h-[calc(100vh-4rem)] w-64 shrink-0 flex-col border-r border-indigo-950/60 bg-[#1E1B4B]">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer with Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace navigation"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-50 flex h-full w-72 max-w-[calc(100vw-3rem)] flex-col bg-[#1E1B4B] shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}
    </>
  );
};

export default Sidebar;
