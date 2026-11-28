import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, Bell, ChevronDown, LogOut, User } from "lucide-react";
import Avatar from "./ui/Avatar";

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "U";

const getAvatarColor = (name = "") => {
  const colors = [
    "bg-indigo-600",
    "bg-purple-600",
    "bg-emerald-600",
    "bg-amber-600",
    "bg-rose-600",
  ];
  const index = (name || "user").length % colors.length;
  return colors[index];
};

const Navbar = ({ onToggleMobileMenu, currentUser, unreadCount = 0 }) => {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);
  const workspaceMenuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleClickOutside(event) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
      if (workspaceMenuRef.current && !workspaceMenuRef.current.contains(event.target)) {
        setWorkspaceMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSignOut = () => {
    localStorage.removeItem("token");
    setUserMenuOpen(false);
    navigate("/");
  };

  return (
    <header className="h-16 border-b border-gray-200 bg-white px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
      {/* Left side: Mobile menu toggle + Logo + Workspace Context */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          className="md:hidden p-2 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition focus:outline-none"
          aria-label="Toggle mobile menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white font-bold text-base shadow-xs">
            TF
          </div>
          <span className="text-xl font-bold text-gray-900 tracking-tight hidden sm:inline-block">
            TeamFlow
          </span>
        </Link>
      </div>

      {/* Right side: Notification Bell + User Profile Menu */}
      <div className="flex items-center gap-3">
        {/* Notifications Icon */}
        <Link
          to="/notifications"
          className="relative rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition focus:outline-none"
          title="Notifications"
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white ring-2 ring-white">
              {unreadCount}
            </span>
          )}
        </Link>

        <div className="h-6 w-px bg-gray-200 hidden sm:block" />

        {/* User / Avatar Menu */}
        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => setUserMenuOpen((prev) => !prev)}
            className="flex items-center gap-2.5 p-1 rounded-xl hover:bg-gray-50 transition focus:outline-none"
            aria-expanded={userMenuOpen}
          >
            <Avatar
              name={currentUser?.name || "User"}
              initials={getInitials(currentUser?.name || "User")}
              badgeColor={getAvatarColor(currentUser?.name || "User")}
              size="sm"
            />
            <div className="text-left hidden lg:block">
              <p className="text-xs font-semibold text-gray-900 leading-tight">
                {currentUser?.name || "User"}
              </p>
              <p className="text-[11px] text-gray-500 leading-tight">
                {currentUser?.email || ""}
              </p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 hidden sm:block" />
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg z-50">
              <div className="px-3 py-2 border-b border-gray-100">
                <p className="text-xs font-semibold text-gray-900">{currentUser?.name || "User"}</p>
                <p className="text-[11px] text-gray-500 truncate">{currentUser?.email || ""}</p>
              </div>

              <div className="py-1">
                <Link
                  to="/profile"
                  onClick={() => setUserMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 rounded-lg transition"
                >
                  <User className="w-3.5 h-3.5 text-gray-400" />
                  <span>My Profile</span>
                </Link>
                <Link
                  to="/notifications"
                  onClick={() => setUserMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 rounded-lg transition"
                >
                  <Bell className="w-3.5 h-3.5 text-gray-400" />
                  <span>Notification Center</span>
                </Link>
              </div>

              <div className="border-t border-gray-100 pt-1 mt-1">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex items-center gap-2 w-full px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 rounded-lg font-medium transition cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 text-red-500" />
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
