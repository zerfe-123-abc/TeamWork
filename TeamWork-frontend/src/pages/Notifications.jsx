import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  MessageSquare,
  FolderKanban,
  UserCheck,
  Check,
} from "lucide-react";
import apiClient from "../api/client";

import PageHeader from "../components/ui/PageHeader";
import EmptyState from "../components/ui/EmptyState";
import PageLoader from "../components/ui/PageLoader";

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [toastMessage, setToastMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;
    apiClient
      .get("/notifications")
      .then((res) => {
        if (isMounted) {
          
          const list = res.data?.notifications ?? [];
          
          setNotifications(Array.isArray(list) ? list : []);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setErrorMessage(err.message || "Failed to load notifications.");
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const unreadCount = notifications.filter(
    (notification) => notification.readAt === null
  ).length;

  const handleMarkAsRead = async (id) => {
    try {
      await apiClient.patch(`/notifications/${id}`);

      setNotifications((prev) =>
        prev.map((notification) =>
          (notification._id || notification.id) === id
            ? {
              ...notification,
              readAt: new Date().toISOString(),
            }
            : notification
        )
      );
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
    }
  };

  const handleMarkAllAsRead = async () => {
    const unread = notifications.filter((n) => n.readAt === null);
    if (unread.length === 0) return;

    try {
      await Promise.allSettled(
        unread.map((n) => apiClient.patch(`/notifications/${n._id || n.id}`))
      );

      setNotifications((prev) =>
        prev.map((n) => ({
          ...n,
          readAt: n.readAt ?? new Date().toISOString(),
        }))
      );

      setToastMessage("All notifications marked as read.");
      setTimeout(() => {
        setToastMessage("");
      }, 3000);
    } catch (err) {
      console.error("Failed to mark all as read:", err);
    }
  };

  const filteredNotifications =
    filter === "UNREAD"
      ? notifications.filter((notification) => notification.readAt === null)
      : notifications;

  const getTypeIcon = (type) => {
    switch (type) {
      case "TASK_ASSIGNED":
        return <UserCheck className="w-4 h-4 text-indigo-600" />;
      case "TASK_COMMENT":
        return <MessageSquare className="w-4 h-4 text-blue-600" />;
      case "PROJECT_UPDATED":
        return <FolderKanban className="w-4 h-4 text-purple-600" />;
      default:
        return <Bell className="w-4 h-4 text-gray-500" />;
    }
  };

  const formatDate = (date) => {
    if (!date) return "";
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "";

    return parsed.toLocaleString([], {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const getRelatedLink = (notification) => {
    if (!notification.relatedId) return null;

    if (
      notification.type === "TASK_ASSIGNED" ||
      notification.type === "TASK_COMMENT"
    ) {
      return {
        to: `/tasks/${notification.relatedId}`,
        label: "View Task",
      };
    }

    if (notification.type === "PROJECT_UPDATED") {
      return {
        to: `/projects/${notification.relatedId}`,
        label: "View Project",
      };
    }

    return null;
  };

  if (loading) {
    return (
      <PageLoader message="Loading notifications..." />
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Toast */}
      {toastMessage && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm font-medium text-emerald-800 shadow-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Error */}
      {errorMessage && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-sm font-medium text-rose-800 shadow-xs">
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Header */}
      <PageHeader
        title="Notifications"
        description="Stay up to date with assignments, comments, and project updates."
        actions={
          unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllAsRead}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
            >
              <CheckCheck className="w-4 h-4 text-gray-500" />
              <span>Mark all as read</span>
            </button>
          )
        }
      />

      {/* Filters */}
      <div className="flex items-center gap-2 border-b border-gray-200 pb-2">
        <button
          type="button"
          onClick={() => setFilter("ALL")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${filter === "ALL"
              ? "bg-indigo-50 text-indigo-700"
              : "text-gray-500 hover:text-gray-800"
            }`}
        >
          All ({notifications.length})
        </button>

        <button
          type="button"
          onClick={() => setFilter("UNREAD")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${filter === "UNREAD"
              ? "bg-indigo-50 text-indigo-700"
              : "text-gray-500 hover:text-gray-800"
            }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {/* Notification List */}
      
      {filteredNotifications.length === 0 ? (
        
        <EmptyState
          icon={Bell}
          title="All caught up!"
          description="There are no notifications matching your current filter."
        />
      ) : (
        <div className="rounded-2xl border border-gray-200 bg-white shadow-xs overflow-hidden divide-y divide-gray-100">
          {filteredNotifications.map((notification) => {
            
            const notifId = notification._id || notification.id;
            const isRead = notification.readAt !== null;
            const relatedLink = getRelatedLink(notification);

            return (
              <div
                key={notifId}
                className={`p-4 sm:p-5 flex items-start justify-between gap-4 transition ${isRead ? "bg-white" : "bg-indigo-50/30"
                  }`}
              >
                <div className="flex items-start gap-3.5 flex-1 min-w-0">
                  {/* Type icon */}
                  <div className="p-2 rounded-xl bg-gray-50 border border-gray-100 shrink-0">
                    {getTypeIcon(notification.type)}
                  </div>

                  {/* Notification content */}
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-gray-900">
                        {notification.type ? notification.type.replaceAll("_", " ") : "NOTIFICATION"}
                      </span>

                      {!isRead && (
                        <span className="h-2 w-2 rounded-full bg-indigo-600 shrink-0" />
                      )}
                    </div>

                    <p className="text-xs text-gray-700 leading-relaxed">
                      {notification.message}
                    </p>

                    <div className="flex items-center gap-3 text-[11px] text-gray-400 pt-1">
                      <span>{formatDate(notification.createdAt)}</span>

                      {relatedLink && (
                        <>
                          <span>&bull;</span>
                          <Link
                            to={relatedLink.to}
                            className="text-indigo-600 hover:underline font-semibold"
                          >
                            {relatedLink.label}
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Mark as read */}
                {!isRead && (
                  <button
                    type="button"
                    onClick={() => handleMarkAsRead(notifId)}
                    className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-gray-100 rounded-lg transition shrink-0 cursor-pointer"
                    title="Mark as read"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Notifications;