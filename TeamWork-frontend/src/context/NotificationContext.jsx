import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import apiClient from "../api/client";
import { useAuth } from "./useAuth";
import NotificationContext from "./notificationContext";

const DEFAULT_PAGE_LIMIT = 20;
const DEDUP_WINDOW_MS = 1500;
const FOCUS_REFRESH_COOLDOWN_MS = 10000;

const NotificationStateProvider = ({ userId, children }) => {
  const [notifications, setNotifications] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: DEFAULT_PAGE_LIMIT,
    total: 0,
    totalPages: 0,
  });
  const [unreadCount, setUnreadCount] = useState(0);
  const [allCount, setAllCount] = useState(null);
  const [loading, setLoading] = useState(Boolean(userId));
  const [error, setError] = useState("");

  const latestRequestIdRef = useRef(0);
  const inFlightRef = useRef(null);
  const lastFetchedRef = useRef({ key: null, timestamp: 0 });
  const lastQueryRef = useRef({
    page: 1,
    limit: DEFAULT_PAGE_LIMIT,
    unread: false,
  });
  const notificationsRef = useRef([]);
  const isMountedRef = useRef(true);

  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const executeFetch = useCallback(
    async ({
      page = 1,
      limit = DEFAULT_PAGE_LIMIT,
      unread = false,
      force = false,
      silent = false,
    } = {}) => {
      if (!userId) {
        return null;
      }

      const normalizedQuery = {
        page: Number(page) || 1,
        limit: Number(limit) || DEFAULT_PAGE_LIMIT,
        unread: Boolean(unread),
      };
      lastQueryRef.current = normalizedQuery;

      const queryKey = `${userId}|${normalizedQuery.page}|${normalizedQuery.limit}|${normalizedQuery.unread}`;
      const now = Date.now();

      if (
        !force &&
        inFlightRef.current &&
        inFlightRef.current.key === queryKey
      ) {
        return inFlightRef.current.promise;
      }

      if (
        !force &&
        lastFetchedRef.current.key === queryKey &&
        now - lastFetchedRef.current.timestamp < DEDUP_WINDOW_MS
      ) {
        return null;
      }

      const requestId = ++latestRequestIdRef.current;

      const runPromise = (async () => {
        try {
          if (!silent && isMountedRef.current) {
            setLoading(true);
            setError("");
          }

          const params = new URLSearchParams();
          params.set("page", String(normalizedQuery.page));
          params.set("limit", String(normalizedQuery.limit));
          if (normalizedQuery.unread) {
            params.set("unread", "true");
          } else {
            params.set("unread", "false");
          }

          const res = await apiClient.get(`/notifications?${params.toString()}`);

          if (
            !isMountedRef.current ||
            requestId !== latestRequestIdRef.current
          ) {
            return null;
          }

          const list = Array.isArray(res?.data?.notifications)
            ? res.data.notifications
            : [];
          const serverPagination = res?.data?.pagination;
          const nextPagination = {
            page: serverPagination?.page ?? normalizedQuery.page,
            limit: serverPagination?.limit ?? normalizedQuery.limit,
            total: serverPagination?.total ?? list.length,
            totalPages:
              serverPagination?.totalPages ?? (list.length > 0 ? 1 : 0),
          };
          const nextUnreadCount =
            typeof res?.data?.unreadCount === "number"
              ? res.data.unreadCount
              : list.filter((n) => !n.readAt).length;

          setNotifications(list);
          setPagination(nextPagination);
          setUnreadCount(nextUnreadCount);
          if (!normalizedQuery.unread) {
            setAllCount(nextPagination.total);
          }
          if (!silent) {
            setError("");
          }

          lastFetchedRef.current = { key: queryKey, timestamp: Date.now() };

          return {
            notifications: list,
            pagination: nextPagination,
            unreadCount: nextUnreadCount,
          };
        } catch (err) {
          if (
            !isMountedRef.current ||
            requestId !== latestRequestIdRef.current
          ) {
            return null;
          }

          if (!silent) {
            setError(err.message || "Failed to load notifications.");
          }
          throw err;
        } finally {
          if (inFlightRef.current?.requestId === requestId) {
            inFlightRef.current = null;
          }
          if (
            isMountedRef.current &&
            requestId === latestRequestIdRef.current
          ) {
            setLoading(false);
          }
        }
      })();

      inFlightRef.current = {
        key: queryKey,
        requestId,
        promise: runPromise,
      };

      return runPromise;
    },
    [userId]
  );

  // Fetch authoritative unread count + page 1 on authenticated initialization
  useEffect(() => {
    if (!userId) return;

    const timer = setTimeout(() => {
      executeFetch({
        page: 1,
        limit: DEFAULT_PAGE_LIMIT,
        unread: false,
      }).catch(() => {});
    }, 0);

    return () => clearTimeout(timer);
  }, [userId, executeFetch]);

  // Refresh notifications when user returns to the window/tab
  useEffect(() => {
    if (!userId) return;

    const maybeRefreshOnReturn = () => {
      if (document.visibilityState && document.visibilityState !== "visible") {
        return;
      }
      const elapsed = Date.now() - lastFetchedRef.current.timestamp;
      if (elapsed < FOCUS_REFRESH_COOLDOWN_MS) {
        return;
      }
      executeFetch({
        ...lastQueryRef.current,
        force: true,
        silent: true,
      }).catch(() => {});
    };

    window.addEventListener("focus", maybeRefreshOnReturn);
    document.addEventListener("visibilitychange", maybeRefreshOnReturn);
    return () => {
      window.removeEventListener("focus", maybeRefreshOnReturn);
      document.removeEventListener("visibilitychange", maybeRefreshOnReturn);
    };
  }, [userId, executeFetch]);

  const reconcileSilent = useCallback(async () => {
    try {
      await executeFetch({
        ...lastQueryRef.current,
        force: true,
        silent: true,
      });
    } catch {
      // Preserve caller's error banner if reconciliation also fails
    }
  }, [executeFetch]);

  const markAsRead = useCallback(
    async (notificationId) => {
      if (!userId || !notificationId) return null;

      try {
        const res = await apiClient.patch(`/notifications/${notificationId}`);
        if (!isMountedRef.current) return null;

        const updatedNotification = res?.data?.notification;
        const resolvedReadAt =
          updatedNotification?.readAt ?? new Date().toISOString();

        const targetItem = notificationsRef.current.find(
          (item) => (item._id || item.id) === notificationId
        );
        const wasUnread = targetItem ? !targetItem.readAt : true;

        setNotifications((prev) =>
          prev.map((item) => {
            const itemId = item._id || item.id;
            if (itemId !== notificationId) return item;
            return {
              ...item,
              ...(updatedNotification || {}),
              readAt: item.readAt ?? resolvedReadAt,
            };
          })
        );

        if (wasUnread) {
          setUnreadCount((prev) => Math.max(0, prev - 1));
        }
        setError("");

        // Invalidate dedup cache so returning/refetching gets latest server state
        lastFetchedRef.current.timestamp = 0;

        return updatedNotification || { _id: notificationId, readAt: resolvedReadAt };
      } catch (err) {
        await reconcileSilent();
        throw err;
      }
    },
    [userId, reconcileSilent]
  );

  const markAllAsRead = useCallback(async () => {
    if (!userId) return false;

    try {
      await apiClient.patch("/notifications/read-all");
      if (!isMountedRef.current) return false;

      const nowIso = new Date().toISOString();
      if (lastQueryRef.current.unread) {
        setNotifications([]);
        setPagination({
          page: 1,
          limit: lastQueryRef.current.limit || DEFAULT_PAGE_LIMIT,
          total: 0,
          totalPages: 0,
        });
      } else {
        setNotifications((prev) =>
          prev.map((item) => ({
            ...item,
            readAt: item.readAt ?? nowIso,
          }))
        );
      }
      setUnreadCount(0);
      setError("");
      lastFetchedRef.current.timestamp = 0;

      return true;
    } catch (err) {
      await reconcileSilent();
      throw err;
    }
  }, [userId, reconcileSilent]);

  const refreshNotifications = useCallback(
    (overrides = {}) => {
      return executeFetch({
        ...lastQueryRef.current,
        ...overrides,
      });
    },
    [executeFetch]
  );

  const value = useMemo(
    () => ({
      notifications,
      pagination,
      unreadCount,
      allCount,
      loading,
      error,
      fetchNotifications: executeFetch,
      refreshNotifications,
      markAsRead,
      markAllAsRead,
    }),
    [
      notifications,
      pagination,
      unreadCount,
      allCount,
      loading,
      error,
      executeFetch,
      refreshNotifications,
      markAsRead,
      markAllAsRead,
    ]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

export const NotificationProvider = ({ children }) => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const activeUserId =
    !isLoading && isAuthenticated ? user?.id || user?._id || null : null;

  return (
    <NotificationStateProvider
      key={activeUserId || "anon"}
      userId={activeUserId}
    >
      {children}
    </NotificationStateProvider>
  );
};
