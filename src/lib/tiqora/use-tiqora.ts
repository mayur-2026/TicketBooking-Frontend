import { createContext, useContext } from "react";
import type { RegistrationInput, TiqoraApi, UserProfile } from "./types";

export type AuthTab = "login" | "register";

export interface OpenAuthOptions {
  defaultTab?: AuthTab | undefined;
  onSuccess?: ((user: UserProfile) => void) | undefined;
}

export interface TiqoraContextValue {
  api: TiqoraApi;
  city: string;
  setCity: (city: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  user: UserProfile | null;
  authLoading: boolean;
  refreshUser: () => Promise<UserProfile | null>;
  setSessionUser: (user: UserProfile | null) => void;
  logout: () => Promise<void>;
  adminUser: UserProfile | null;
  adminAuthLoading: boolean;
  refreshAdminUser: () => Promise<UserProfile | null>;
  loginAdmin: (email: string, password: string) => Promise<UserProfile>;
  registerAdmin: (input: RegistrationInput) => Promise<UserProfile>;
  logoutAdmin: () => Promise<void>;
  authOpen: boolean;
  authDefaultTab: AuthTab;
  openAuthModal: (options?: OpenAuthOptions) => void;
  closeAuthModal: () => void;
  completeAuthSuccess: (user: UserProfile) => void;
}

export const TiqoraContext = createContext<TiqoraContextValue | null>(null);

export function useTiqora(): TiqoraContextValue {
  const ctx = useContext(TiqoraContext);
  if (!ctx) {
    throw new Error("useTiqora must be used inside <TiqoraProvider>.");
  }
  return ctx;
}
