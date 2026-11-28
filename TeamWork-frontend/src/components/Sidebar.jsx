import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Users,
  Bell,
  Activity,
  X,
  Sparkles,
} from "lucide-react";

const navItems = [
  {
    name: "Dashboard",
    path: "/",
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

const Sidebar = ({ mobileOpen, onClose, unreadCount = 0 }) => {

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      {/* Top Nav Section */}
      <div>
        <div className="p-4 flex items-center justify-between border-b border-gray-100 md:hidden">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold text-sm">
              TF
            </div>
            <span className="font-bold text-gray-900 tracking-tight">TeamFlow</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 pt-4 pb-2">
          <h2 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
            Workspace
          </h2>
        </div>

        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const hasBadge = item.badgeKey === "notifications" && unreadCount > 0;

            return (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={onClose}
                end={item.path === "/"}
                className={({ isActive }) =>
                  `group flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? "bg-indigo-50 text-indigo-700 font-semibold shadow-xs"
                      : "text-gray-600 hover:bg-gray-100/70 hover:text-gray-900"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-3">
                      <Icon
                        className={`w-4 h-4 shrink-0 transition ${
                          isActive
                            ? "text-indigo-600"
                            : "text-gray-400 group-hover:text-gray-600"
                        }`}
                      />
                      <span>{item.name}</span>
                    </div>
                    {hasBadge && (
                      <span className="inline-flex items-center justify-center px-2 py-0.5 text-xs font-semibold rounded-full bg-indigo-100 text-indigo-700">
                        {unreadCount}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom Pro / Info Box */}
      <div className="p-4 border-t border-gray-100">
        <div className="rounded-xl bg-gradient-to-br from-indigo-50/80 to-blue-50/60 p-3.5 border border-indigo-100/70">
          <div className="flex items-center gap-2 text-indigo-900 font-semibold text-xs mb-1">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>TeamFlow Pro</span>
          </div>
          <p className="text-[11px] text-gray-600 leading-relaxed">
            Collaborative planning, real-time board updates, and audit streaming.
          </p>
          <div className="mt-2 text-[10px] text-indigo-700 font-medium">
            v1.0.0 &bull; Frontend Ready
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden md:flex w-64 border-r border-gray-200 bg-white flex-col shrink-0 min-h-[calc(100vh-4rem)]">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer with Backdrop */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="fixed inset-0 bg-gray-900/50 backdrop-blur-xs transition-opacity"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative flex flex-col w-72 max-w-xs h-full bg-white shadow-2xl z-50">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};

export default Sidebar;
