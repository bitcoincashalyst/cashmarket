import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { setAuthTokenGetter } from "@workspace/api-client-react";

const ADMIN_KEY = "cashmarket_admin_secret";

interface AdminContextValue {
  adminSecret: string | null;
  setAdminSecret: (secret: string) => void;
  clearAdminSecret: () => void;
}

const AdminContext = createContext<AdminContextValue>({
  adminSecret: null,
  setAdminSecret: () => {},
  clearAdminSecret: () => {},
});

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [adminSecret, setAdminSecretState] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(ADMIN_KEY);
    } catch {
      return null;
    }
  });

  const setAdminSecret = useCallback((secret: string) => {
    try {
      sessionStorage.setItem(ADMIN_KEY, secret);
    } catch {
      // sessionStorage unavailable
    }
    setAdminSecretState(secret);
  }, []);

  const clearAdminSecret = useCallback(() => {
    try {
      sessionStorage.removeItem(ADMIN_KEY);
    } catch {
      // sessionStorage unavailable
    }
    setAdminSecretState(null);
  }, []);

  // Wire the auth token getter so all API calls include the Bearer token
  useEffect(() => {
    setAuthTokenGetter(adminSecret ? () => adminSecret : null);
    return () => {
      setAuthTokenGetter(null);
    };
  }, [adminSecret]);

  return (
    <AdminContext.Provider value={{ adminSecret, setAdminSecret, clearAdminSecret }}>
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  return useContext(AdminContext);
}
