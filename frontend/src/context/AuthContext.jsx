import React, { createContext, useContext, useEffect, useState } from "react";
import apiClient, { clearTokens, getAccessToken, setTokens } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState("light");

  const applyTheme = (mode) => {
    const next = mode === "dark" ? "dark" : "light";
    setTheme(next);
    if (next === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  const fetchProfile = async () => {
    const token = getAccessToken();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await apiClient.get("/auth/me/");
      setUser(res.data);
      applyTheme(res.data.theme_preference || "light");
    } catch {
      clearTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
    const handleUnauth = () => {
      clearTokens();
      setUser(null);
    };
    window.addEventListener("preptrack:unauthorized", handleUnauth);
    return () => window.removeEventListener("preptrack:unauthorized", handleUnauth);
  }, []);

  const login = async (usernameOrEmail, password) => {
    const res = await apiClient.post("/auth/login/", {
      username: usernameOrEmail,
      password,
    });
    setTokens(res.data.access, res.data.refresh);
    setUser(res.data.user);
    applyTheme(res.data.user?.theme_preference || "light");
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await apiClient.post("/auth/register/", payload);
    setTokens(res.data.access, res.data.refresh);
    setUser(res.data.user);
    applyTheme(res.data.user?.theme_preference || "light");
    return res.data.user;
  };

  const logout = () => {
    clearTokens();
    setUser(null);
  };

  const toggleTheme = async () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
    if (user) {
      try {
        const res = await apiClient.patch("/auth/me/", { theme_preference: nextTheme });
        setUser(res.data);
      } catch {
        // Keep UI theme responsive even if network hiccups
      }
    }
  };

  const updateProfile = async (payload) => {
    const res = await apiClient.patch("/auth/me/", payload);
    setUser(res.data);
    if (res.data.theme_preference) {
      applyTheme(res.data.theme_preference);
    }
    return res.data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        theme,
        login,
        register,
        logout,
        toggleTheme,
        updateProfile,
        refreshUser: fetchProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
