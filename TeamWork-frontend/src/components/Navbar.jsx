import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, Bell, ChevronDown, LogOut, User } from "lucide-react";
import Avatar from "./ui/Avatar";
import { useAuth } from "../context/useAuth";

const Navbar = ({
  onToggleMobileMenu,
  mobileMenuOpen = false,
  currentUser,
  unreadCount = 0,
}) => {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);
  const navigate = useNavigate();
  const { user: authUser, isAuthenticated, logout } = useAuth();
  const activeUser = currentUser || authUser;

  useEffect(() => {
    function handleClickOutside(event) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setUserMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleSignOut = () => {
    logout();
    setUserMenuOpen(false);
    navigate("/");
  };

  const notificationsLabel =
    unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 shadow-2xs sm:px-6">
      {/* Left side: Mobile menu toggle + Logo */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          aria-expanded={mobileMenuOpen}
          aria-label="Toggle navigation menu"
          className="md:hidden rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 cursor-pointer"
        >
          <Menu className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        </button>

        <Link
          to={isAuthenticated ? "/dashboard" : "/"}
          className="flex items-center gap-2.5 rounded-lg focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-base font-bold text-white shadow-xs">
            TF
          </div>
          <span className="hidden text-xl font-bold tracking-tight text-slate-900 sm:inline-block">
            TeamFlow
          </span>
        </Link>
      </div>

      {/* Right side: Notification Bell + User Profile Menu */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <Link
          to="/notifications"
          aria-label={notificationsLabel}
          title="Notifications"
          className="relative rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          <Bell className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Link>

        <div className="hidden h-6 w-px bg-slate-200 sm:block" aria-hidden="true" />

        {/* User / Avatar Menu */}
        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => setUserMenuOpen((prev) => !prev)}
            className="flex items-center gap-2.5 rounded-xl p-1 transition hover:bg-slate-50 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 cursor-pointer"
            aria-expanded={userMenuOpen}
            aria-haspopup="true"
            aria-label="Open account menu"
          >
            <Avatar
              name={activeUser?.name || "User"}
              colorKey={activeUser?.id || activeUser?._id || activeUser?.name || "User"}
              size="sm"
            />
            <div className="hidden text-left lg:block">
              <p className="text-xs font-semibold leading-tight text-slate-900">
                {activeUser?.name || "User"}
              </p>
              <p className="text-xs leading-tight text-slate-500">
                {activeUser?.email || ""}
              </p>
            </div>
            <ChevronDown
              className={`hidden h-4 w-4 text-slate-500 transition-transform sm:block ${
                userMenuOpen ? "rotate-180" : ""
              }`}
              strokeWidth={2}
              aria-hidden="true"
            />
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 z-50 mt-2 w-56 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
              <div className="border-b border-slate-100 px-3 py-2">
                <p className="truncate text-xs font-semibold text-slate-900">
                  {activeUser?.name || "User"}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {activeUser?.email || ""}
                </p>
              </div>

              <div className="py-1">
                <Link
                  to="/profile"
                  onClick={() => setUserMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  <User className="h-4 w-4 text-slate-500" strokeWidth={2} aria-hidden="true" />
                  <span>My Profile</span>
                </Link>
                <Link
                  to="/notifications"
                  onClick={() => setUserMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  <Bell className="h-4 w-4 text-slate-500" strokeWidth={2} aria-hidden="true" />
                  <span>Notification Center</span>
                </Link>
              </div>

              <div className="mt-1 border-t border-slate-100 pt-1">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 cursor-pointer"
                >
                  <LogOut className="h-4 w-4 text-red-500" strokeWidth={2} aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
