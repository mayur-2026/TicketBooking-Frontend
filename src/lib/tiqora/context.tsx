import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ADMIN_SESSION_STORAGE_KEY,
  createTiqoraApi,
  TIQORA_ADMIN_UNAUTHORIZED_EVENT,
  TIQORA_UNAUTHORIZED_EVENT,
} from "./api";
import { cities } from "./catalog";
import { getSupabaseClient } from "./supabase";
import type { RegistrationInput, UserProfile } from "./types";
import { TiqoraContext, type AuthTab, type OpenAuthOptions } from "./use-tiqora";

const CITY_STORAGE_KEY = "tiqora-city-v1";

function readInitialCity(): string {
  if (typeof window === "undefined") return "all";
  const saved = window.localStorage.getItem(CITY_STORAGE_KEY);
  return saved === "all" || (saved && cities.includes(saved)) ? saved : "all";
}

export function TiqoraProvider({ children }: { children: ReactNode }) {
  const api = useMemo(() => createTiqoraApi(), []);
  const queryClient = useQueryClient();

  const [city, setCityState] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Isolated Customer session state
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authOpen, setAuthOpen] = useState(false);
  const [authDefaultTab, setAuthDefaultTab] = useState<AuthTab>("login");

  // Isolated Admin session state
  const [adminUser, setAdminUser] = useState<UserProfile | null>(null);
  const [adminAuthLoading, setAdminAuthLoading] = useState(true);

  const pendingAuthCallbackRef = useRef<((user: UserProfile) => void) | undefined>(undefined);
  const authOpenRef = useRef(authOpen);
  authOpenRef.current = authOpen;
  const userIdRef = useRef<string | null>(null);
  userIdRef.current = user?.id ?? null;
  const syncEpochRef = useRef(0);
  const adminSyncEpochRef = useRef(0);

  useEffect(() => {
    setCityState(readInitialCity());
  }, []);

  const clearCustomerCaches = useCallback(() => {
    queryClient.removeQueries({ queryKey: ["my-bookings"] });
    queryClient.removeQueries({ queryKey: ["booking-detail"] });
  }, [queryClient]);

  const clearAdminCaches = useCallback(() => {
    queryClient.removeQueries({ queryKey: ["admin-dashboard"] });
    queryClient.removeQueries({ queryKey: ["admin-events"] });
    queryClient.removeQueries({ queryKey: ["admin-venues"] });
    queryClient.removeQueries({ queryKey: ["admin-shows"] });
    queryClient.removeQueries({ queryKey: ["admin-bookings"] });
    queryClient.removeQueries({ queryKey: ["admin-reports"] });
  }, [queryClient]);

  const completeAuthSuccess = useCallback(
    (authenticatedUser: UserProfile) => {
      const changedUser = userIdRef.current !== authenticatedUser.id;
      setUser(authenticatedUser);
      setAuthLoading(false);
      if (changedUser) {
        void queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
      }
      const cb = pendingAuthCallbackRef.current;
      pendingAuthCallbackRef.current = undefined;
      setAuthOpen(false);
      cb?.(authenticatedUser);
    },
    [queryClient],
  );

  const refreshUser = useCallback(async (): Promise<UserProfile | null> => {
    const epoch = ++syncEpochRef.current;
    setAuthLoading(true);
    try {
      const current = await api.auth.currentUser();
      if (epoch !== syncEpochRef.current) return current;
      setUser(current);
      return current;
    } catch {
      if (epoch === syncEpochRef.current) setUser(null);
      return null;
    } finally {
      if (epoch === syncEpochRef.current) setAuthLoading(false);
    }
  }, [api]);

  const refreshAdminUser = useCallback(async (): Promise<UserProfile | null> => {
    const epoch = ++adminSyncEpochRef.current;
    setAdminAuthLoading(true);
    try {
      const current = await api.adminAuth.currentUser();
      if (epoch !== adminSyncEpochRef.current) return current;
      setAdminUser(current);
      return current;
    } catch {
      if (epoch === adminSyncEpochRef.current) setAdminUser(null);
      return null;
    } finally {
      if (epoch === adminSyncEpochRef.current) setAdminAuthLoading(false);
    }
  }, [api]);

  // Customer real-time auth session sync (Supabase)
  useEffect(() => {
    const sb = getSupabaseClient();
    if (!sb) {
      void refreshUser();
      return;
    }

    let active = true;

    async function syncFromSupabase(event: string, accessToken: string | null) {
      const epoch = ++syncEpochRef.current;
      api.auth.setAccessToken(accessToken);

      if (!accessToken || event === "SIGNED_OUT") {
        if (!active || epoch !== syncEpochRef.current) return;
        setUser(null);
        setAuthLoading(false);
        clearCustomerCaches();
        return;
      }

      try {
        const profile = await api.auth.currentUser();
        if (!active || epoch !== syncEpochRef.current) return;
        if (!profile) {
          setUser(null);
          setAuthLoading(false);
          return;
        }
        const prevUserId = userIdRef.current;
        setUser(profile);
        setAuthLoading(false);

        if (prevUserId !== profile.id) {
          void queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
        }

        if (event === "SIGNED_IN" && authOpenRef.current) {
          completeAuthSuccess(profile);
          toast.success(`Signed in as ${profile.displayName}.`);
        }
      } catch {
        if (!active || epoch !== syncEpochRef.current) return;
        setAuthLoading(false);
      }
    }

    void sb.auth.getSession().then(({ data }) => {
      if (!active) return;
      void syncFromSupabase("INITIAL_SESSION", data.session?.access_token ?? null);
    });

    const {
      data: { subscription },
    } = sb.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      void syncFromSupabase(event, session?.access_token ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [api, clearCustomerCaches, completeAuthSuccess, queryClient, refreshUser]);

  // Admin session bootstrap & cross-tab real-time sync
  useEffect(() => {
    void refreshAdminUser();

    if (typeof window === "undefined") return;
    function handleStorage(e: StorageEvent) {
      if (e.key !== ADMIN_SESSION_STORAGE_KEY) return;
      api.adminAuth.setAccessToken(e.newValue);
      if (!e.newValue) {
        setAdminUser(null);
        clearAdminCaches();
      } else {
        void refreshAdminUser();
      }
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [api, clearAdminCaches, refreshAdminUser]);

  // Session expiration handlers (strictly isolated)
  useEffect(() => {
    if (typeof window === "undefined") return;
    function handleCustomerUnauthorized() {
      api.auth.setAccessToken(null);
      setUser(null);
      clearCustomerCaches();
      toast.info("Your customer session expired. Please sign in again.");
    }
    function handleAdminUnauthorized() {
      api.adminAuth.setAccessToken(null);
      setAdminUser(null);
      clearAdminCaches();
      toast.info("Your admin session expired. Please sign in again.");
    }
    window.addEventListener(TIQORA_UNAUTHORIZED_EVENT, handleCustomerUnauthorized);
    window.addEventListener(TIQORA_ADMIN_UNAUTHORIZED_EVENT, handleAdminUnauthorized);
    return () => {
      window.removeEventListener(TIQORA_UNAUTHORIZED_EVENT, handleCustomerUnauthorized);
      window.removeEventListener(TIQORA_ADMIN_UNAUTHORIZED_EVENT, handleAdminUnauthorized);
    };
  }, [api, clearAdminCaches, clearCustomerCaches]);

  const setCity = useCallback((nextCity: string) => {
    setCityState(nextCity);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(CITY_STORAGE_KEY, nextCity);
    }
  }, []);

  const logout = useCallback(async () => {
    await api.auth.logout();
    setUser(null);
    clearCustomerCaches();
  }, [api, clearCustomerCaches]);

  const loginAdmin = useCallback(
    async (email: string, password: string) => {
      const profile = await api.adminAuth.login(email, password);
      setAdminUser(profile);
      setAdminAuthLoading(false);
      void queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-events"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-venues"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-shows"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-reports"] });
      return profile;
    },
    [api, queryClient],
  );

  const registerAdmin = useCallback(
    async (input: RegistrationInput) => {
      const profile = await api.adminAuth.register(input);
      setAdminUser(profile);
      setAdminAuthLoading(false);
      void queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-events"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-venues"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-shows"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-reports"] });
      return profile;
    },
    [api, queryClient],
  );

  const logoutAdmin = useCallback(async () => {
    await api.adminAuth.logout();
    setAdminUser(null);
    clearAdminCaches();
  }, [api, clearAdminCaches]);

  const openAuthModal = useCallback((options?: OpenAuthOptions) => {
    setAuthDefaultTab(options?.defaultTab ?? "login");
    pendingAuthCallbackRef.current = options?.onSuccess;
    setAuthOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    pendingAuthCallbackRef.current = undefined;
    setAuthOpen(false);
  }, []);

  const value = useMemo(
    () => ({
      api,
      city,
      setCity,
      searchQuery,
      setSearchQuery,
      user,
      authLoading,
      refreshUser,
      setSessionUser: setUser,
      logout,
      adminUser,
      adminAuthLoading,
      refreshAdminUser,
      loginAdmin,
      registerAdmin,
      logoutAdmin,
      authOpen,
      authDefaultTab,
      openAuthModal,
      closeAuthModal,
      completeAuthSuccess,
    }),
    [
      api,
      city,
      setCity,
      searchQuery,
      user,
      authLoading,
      refreshUser,
      logout,
      adminUser,
      adminAuthLoading,
      refreshAdminUser,
      loginAdmin,
      registerAdmin,
      logoutAdmin,
      authOpen,
      authDefaultTab,
      openAuthModal,
      closeAuthModal,
      completeAuthSuccess,
    ],
  );

  return <TiqoraContext.Provider value={value}>{children}</TiqoraContext.Provider>;
}
