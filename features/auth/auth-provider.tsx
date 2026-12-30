"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { isApiError } from "@/lib/api/client";
import { authService } from "./auth.service";
import type { AuthStatus, AuthUser } from "./types";

interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  errorMessage: string | null;
  isAdmin: boolean;
  isLoggingOut: boolean;
  ensureSessionChecked: () => Promise<void>;
  refreshSession: () => Promise<void>;
  setAuthenticatedUser: (user: AuthUser) => void;
  clearSession: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const hasCheckedRef = useRef(false);
  const inFlightRef = useRef<Promise<void> | null>(null);

  const refreshSession = useCallback(async () => {
    if (inFlightRef.current) {
      return inFlightRef.current;
    }

    const checkPromise = (async () => {
      setStatus("loading");
      setErrorMessage(null);

      try {
        const currentUser = await authService.getMe();
        setUser(currentUser);
        setStatus("authenticated");
      } catch (error) {
        if (isApiError(error) && error.isUnauthorized) {
          setUser(null);
          setStatus("unauthenticated");
          setErrorMessage(null);
        } else {
          setUser(null);
          setStatus("error");
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "No pudimos verificar tu sesión."
          );
        }
      } finally {
        hasCheckedRef.current = true;
        inFlightRef.current = null;
      }
    })();

    inFlightRef.current = checkPromise;
    return checkPromise;
  }, []);

  const ensureSessionChecked = useCallback(async () => {
    if (hasCheckedRef.current) {
      return;
    }
    return refreshSession();
  }, [refreshSession]);

  const setAuthenticatedUser = useCallback((nextUser: AuthUser) => {
    hasCheckedRef.current = true;
    setUser(nextUser);
    setStatus("authenticated");
    setErrorMessage(null);
  }, []);

  const clearSession = useCallback(() => {
    hasCheckedRef.current = true;
    setUser(null);
    setStatus("unauthenticated");
    setErrorMessage(null);
  }, []);

  const logout = useCallback(async () => {
    setIsLoggingOut(true);
    try {
      await authService.logout();
    } catch {
    } finally {
      hasCheckedRef.current = true;
      setUser(null);
      setStatus("unauthenticated");
      setErrorMessage(null);
      setIsLoggingOut(false);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      errorMessage,
      isAdmin: user?.role === "ADMIN",
      isLoggingOut,
      ensureSessionChecked,
      refreshSession,
      setAuthenticatedUser,
      clearSession,
      logout,
    }),
    [
      user,
      status,
      errorMessage,
      isLoggingOut,
      ensureSessionChecked,
      refreshSession,
      setAuthenticatedUser,
      clearSession,
      logout,
    ]
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}
