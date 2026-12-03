import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  MessageSquare,
  FolderKanban,
  UserCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { useNotifications } from "../context/useNotifications";
import { useToast } from "../context/useToast";

import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";
import EmptyState from "../components/ui/EmptyState";
import PageLoader from "../components/ui/PageLoader";

const PAGE_LIMIT = 20;

const NOTIFICATION_LABELS = {
  TASK_ASSIGNED: "Task Assigned",
  TASK_COMMENT: "Task Comment",
  PROJECT_UPDATED: "Project Updated",
};

const formatNotificationType = (type) => {
  if (!type) return "Notification";
  if (NOTIFICATION_LABELS[type]) return NOTIFICATION_LABELS[type];
  return type
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

const Notifications = () => {
  const navigate = useNavigate();
  const {
    notifications,
    pagination,
    unreadCount,
    allCount,
    loading,
    error,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  const [filter, setFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [markingIds, setMarkingIds] = useState({});
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [actionError, setActionError] = useState("");
  const { showToast } = useToast();

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchNotifications({
        page: currentPage,
        limit: PAGE_LIMIT,
        unread: filter === "UNREAD",
      }).catch(() => {});
    }, 0);

    return () => clearTimeout(timer);
  }, [currentPage, filter, fetchNotifications]);

  useEffect(() => {
    if (!loading && pagination.totalPages > 0 && currentPage > pagination.totalPages) {
      const timer = setTimeout(() => {
        setCurrentPage(pagination.totalPages);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [loading, pagination.totalPages, currentPage]);

  const handleFilterChange = (nextFilter) => {
    if (nextFilter === filter) return;
    setActionError("");
    setFilter(nextFilter);
    setCurrentPage(1);
  };

  const handleRetry = () => {
    setActionError("");
    fetchNotifications({
      page: currentPage,
      limit: PAGE_LIMIT,
      unread: filter === "UNREAD",
      force: true,
    }).catch(() => {});
  };

  const syncUnreadPageAfterMark = async (markedId) => {
    if (filter !== "UNREAD") return;

    const remainingOnPage = notifications.filter(
      (item) => (item._id || item.id) !== markedId && !item.readAt
    ).length;

    if (remainingOnPage === 0 && currentPage > 1) {
      setCurrentPage((prev) => Math.max(1, prev - 1));
      return;
    }

    await fetchNotifications({
      page: currentPage,
      limit: PAGE_LIMIT,
      unread: true,
      force: true,
    }).catch(() => {});
  };

  const handleMarkAsRead = async (id) => {
    if (!id || markingIds[id] || isMarkingAll) return;

    try {
      setActionError("");
      setMarkingIds((prev) => ({ ...prev, [id]: true }));
      await markAsRead(id);
      await syncUnreadPageAfterMark(id);
    } catch (err) {
      setActionError(err.message || "Failed to mark notification as read.");
    } finally {
      setMarkingIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  const handleOpenDestination = async (e, notification, destinationPath) => {
    const notifId = notification._id || notification.id;
    const isRead = Boolean(notification.readAt);

    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      if (!isRead && notifId) {
        markAsRead(notifId).catch(() => {});
      }
      return;
    }

    e.preventDefault();

    if (isRead) {
      navigate(destinationPath);
      return;
    }

    if (!notifId || markingIds[notifId] || isMarkingAll) return;

    try {
      setActionError("");
      setMarkingIds((prev) => ({ ...prev, [notifId]: true }));
      await markAsRead(notifId);
      navigate(destinationPath);
    } catch (err) {
      setActionError(
        err.message || "Failed to mark notification as read before opening."
      );
    } finally {
      setMarkingIds((prev) => {
        const next = { ...prev };
        delete next[notifId];
        return next;
      });
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0 || isMarkingAll) return;

    try {
      setIsMarkingAll(true);
      setActionError("");
      await markAllAsRead();
      if (filter === "UNREAD" && currentPage !== 1) {
        setCurrentPage(1);
      }
      showToast({
        type: "success",
        message: "All notifications marked as read.",
        duration: 3000,
      });
    } catch (err) {
      setActionError(
        err.message || "Failed to mark all notifications as read."
      );
    } finally {
      setIsMarkingAll(false);
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case "TASK_ASSIGNED":
        return <UserCheck className="w-4 h-4 text-indigo-600" />;
      case "TASK_COMMENT":
        return <MessageSquare className="w-4 h-4 text-blue-600" />;
      case "PROJECT_UPDATED":
        return <FolderKanban className="w-4 h-4 text-purple-600" />;
      default:
        return <Bell className="w-4 h-4 text-slate-500" />;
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

  const totalPages = pagination.totalPages ?? 0;
  const totalMatching = pagination.total ?? notifications.length;
  const safePage = totalPages > 0 ? Math.min(currentPage, totalPages) : 1;
  const displayedAllCount = filter === "ALL" ? totalMatching : allCount;
  const displayedError = actionError || error;

  if (loading && notifications.length === 0) {
    return <PageLoader message="Loading notifications..." />;
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Error */}
      {displayedError && (
        <Alert
          variant="error"
          message={displayedError}
          onDismiss={actionError ? () => setActionError("") : undefined}
          action={
            error && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleRetry}
                disabled={loading}
              >
                <span className="inline-flex items-center gap-1.5">
                  <RefreshCw className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  <span>Retry</span>
                </span>
              </Button>
            )
          }
        />
      )}

      {/* Header */}
      <PageHeader
        title="Notifications"
        description="Stay up to date with assignments, comments, and project updates."
        actions={
          unreadCount > 0 && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={isMarkingAll}
              loadingText="Marking all..."
              onClick={handleMarkAllAsRead}
            >
              <CheckCheck className="w-4 h-4 text-slate-500" />
              <span>Mark all as read</span>
            </Button>
          )
        }
      />

      {/* Filters */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => handleFilterChange("ALL")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
            filter === "ALL"
              ? "bg-indigo-50 text-indigo-700"
              : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
          }`}
        >
          All{displayedAllCount !== null ? ` (${displayedAllCount})` : ""}
        </button>

        <button
          type="button"
          onClick={() => handleFilterChange("UNREAD")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
            filter === "UNREAD"
              ? "bg-indigo-50 text-indigo-700"
              : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {/* Notification List */}
      {loading ? (
        <PageLoader message="Loading notifications..." />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="All caught up!"
          description="There are no notifications matching your current filter."
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden divide-y divide-slate-100">
          {notifications.map((notification) => {
            const notifId = notification._id || notification.id;
            const isRead = Boolean(notification.readAt);
            const isBusy = Boolean(markingIds[notifId]) || isMarkingAll;
            const relatedLink = getRelatedLink(notification);

            return (
              <div
                key={notifId}
                className={`p-4 sm:p-5 flex items-start justify-between gap-4 transition ${
                  isRead ? "bg-white" : "bg-indigo-50/35"
                }`}
              >
                <div className="flex items-start gap-3.5 flex-1 min-w-0">
                  {/* Type icon */}
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 shrink-0">
                    {getTypeIcon(notification.type)}
                  </div>

                  {/* Notification content */}
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        {formatNotificationType(notification.type)}
                      </span>

                      {!isRead && (
                        <>
                          <span
                            className="h-2 w-2 rounded-full bg-indigo-600 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="sr-only">Unread notification</span>
                        </>
                      )}
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed">
                      {notification.message}
                    </p>

                    <div className="flex items-center gap-3 text-xs text-slate-500 pt-1">
                      <span>{formatDate(notification.createdAt)}</span>

                      {relatedLink && (
                        <>
                          <span aria-hidden="true">&bull;</span>
                          <Link
                            to={relatedLink.to}
                            onClick={(e) =>
                              handleOpenDestination(
                                e,
                                notification,
                                relatedLink.to
                              )
                            }
                            className="text-indigo-600 hover:underline font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded-sm"
                          >
                            {isBusy && !isRead
                              ? "Opening..."
                              : relatedLink.label}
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
                    disabled={isBusy}
                    onClick={() => handleMarkAsRead(notifId)}
                    aria-label="Mark notification as read"
                    className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:cursor-not-allowed disabled:opacity-40"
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

      {/* Pagination */}
      {!loading && totalPages > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
          <p className="text-sm text-slate-500">
            Page {safePage} of {totalPages} ({totalMatching}{" "}
            {totalMatching === 1 ? "notification" : "notifications"})
          </p>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={loading || safePage <= 1}
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={loading || safePage >= totalPages}
              onClick={() =>
                setCurrentPage((page) => Math.min(totalPages, page + 1))
              }
              aria-label="Next page"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Notifications;
