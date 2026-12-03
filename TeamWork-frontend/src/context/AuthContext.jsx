import { useState, useEffect, useCallback, useMemo } from "react";
import apiClient, { setUnauthorizedHandler } from "../api/client";
import AuthContext from "./authContext";

const TOKEN_STORAGE_KEY = "token";
const SELECTED_TEAM_STORAGE_KEY = "selectedTeamId";

function clearStoredAuth() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(SELECTED_TEAM_STORAGE_KEY);
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );

  const logout = useCallback(() => {
    clearStoredAuth();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      setUser(null);
      return null;
    }

    try {
      const res = await apiClient.get("/auth/me", {
        skipUnauthorizedHandler: true,
      });
      const currentUser = res.data?.user ?? null;
      if (!currentUser) {
        clearStoredAuth();
        setUser(null);
        return null;
      }
      setUser(currentUser);
      return currentUser;
    } catch {
      clearStoredAuth();
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [logout]);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      return;
    }

    let isMounted = true;

    const restoreSession = async () => {
      try {
        const res = await apiClient.get("/auth/me", {
          skipUnauthorizedHandler: true,
        });
        if (!isMounted) return;
        const currentUser = res.data?.user ?? null;
        if (currentUser) {
          setUser(currentUser);
        } else {
          clearStoredAuth();
          setUser(null);
        }
      } catch {
        if (!isMounted) return;
        clearStoredAuth();
        setUser(null);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(
    async (credentials) => {
      const response = await apiClient.post("/auth/login", credentials, {
        skipUnauthorizedHandler: true,
      });

      const token = response.data?.token;
      const loggedInUser = response.data?.user ?? null;

      if (!token) {
        throw new Error("Authentication token missing from server response.");
      }

      localStorage.setItem(TOKEN_STORAGE_KEY, token);

      if (loggedInUser) {
        setUser(loggedInUser);
      } else {
        await refreshUser();
      }

      return response.data;
    },
    [refreshUser]
  );

  const updateUser = useCallback((updatedUser) => {
    setUser((prev) =>
      typeof updatedUser === "function" ? updatedUser(prev) : updatedUser
    );
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      logout,
      updateUser,
      refreshUser,
    }),
    [user, isLoading, login, logout, updateUser, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
