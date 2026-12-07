import { getSupabaseClient } from "./supabase";
import type {
  AdminFilters,
  BookingRecord,
  DashboardSummary,
  EventListing,
  HoldRequest,
  InventoryHold,
  RegisterResult,
  RegistrationInput,
  Seat,
  Show,
  StripeCheckoutSession,
  TicketType,
  TiqoraApi,
  UserProfile,
  Venue,
} from "./types";

const API_BASE_URL =
  import.meta.env["VITE_API_BASE_URL"]?.replace(/\/$/, "") ?? "http://localhost:8000";

export const TIQORA_UNAUTHORIZED_EVENT = "tiqora:unauthorized";
export const TIQORA_ADMIN_UNAUTHORIZED_EVENT = "tiqora:admin-unauthorized";
export const ADMIN_SESSION_STORAGE_KEY = "tiqora-admin-session-v1";
const CUSTOMER_SESSION_HINT_KEY = "tiqora-customer-session-hint-v1";
const ADMIN_SESSION_HINT_KEY = "tiqora-admin-session-hint-v1";

export class TiqoraApiError extends Error {
  readonly status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = "TiqoraApiError";
    this.status = status;
  }
}

function publicStatusMessage(status: number): string {
  if (status === 401 || status === 403) return "Please sign in again to continue.";
  if (status === 404) return "This item is no longer available.";
  if (status === 409) return "Availability changed. Refresh and choose again.";
  if (status === 422) return "Some of the information needs attention.";
  if (status >= 500) return "The booking service is temporarily unavailable. Please try again.";
  return "We couldn't complete that request. Please check and try again.";
}

async function extractErrorMessage(response: Response): Promise<string> {
  if (response.status < 500) {
    try {
      const payload = (await response.json()) as { detail?: unknown; message?: unknown };
      if (typeof payload.detail === "string" && payload.detail.trim()) return payload.detail.trim();
      if (typeof payload.message === "string" && payload.message.trim())
        return payload.message.trim();
    } catch {
      // Fall back to default message for non-JSON error responses
    }
  }
  return publicStatusMessage(response.status);
}

function emailRedirectOption(): { emailRedirectTo?: string } {
  return typeof window !== "undefined" ? { emailRedirectTo: window.location.origin } : {};
}

function appendFilters(filters?: AdminFilters & { category?: string }): string {
  if (!filters) return "";
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.city) params.set("city", filters.city);
  if (filters.status) params.set("status", filters.status);
  if (filters.category) params.set("category", filters.category);
  const query = params.toString();
  return query ? `?${query}` : "";
}

function emitEvent(name: string): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(name));
  }
}

function readStoredAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ADMIN_SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

function saveStoredAdminToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!token) window.localStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
    else window.localStorage.setItem(ADMIN_SESSION_STORAGE_KEY, token);
  } catch {
    // Ignore storage errors
  }
}

function readSessionFlag(key: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeSessionFlag(key: string, active: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (active) window.localStorage.setItem(key, "1");
    else window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

export function createTiqoraApi(): TiqoraApi {
  let customerAccessToken: string | null = null;
  let adminAccessToken: string | null = readStoredAdminToken();

  async function resolveCustomerToken(): Promise<string | null> {
    if (customerAccessToken) return customerAccessToken;
    const sb = getSupabaseClient();
    if (sb) {
      const { data } = await sb.auth.getSession();
      if (data.session?.access_token) {
        customerAccessToken = data.session.access_token;
        return customerAccessToken;
      }
    }
    return customerAccessToken;
  }

  function resolveAdminToken(): string | null {
    if (adminAccessToken) return adminAccessToken;
    adminAccessToken = readStoredAdminToken();
    return adminAccessToken;
  }

  function setAdminToken(token: string | null): void {
    adminAccessToken = token;
    saveStoredAdminToken(token);
  }

  async function tryRefreshCustomerSession(): Promise<boolean> {
    const sb = getSupabaseClient();
    if (sb) {
      const { data, error } = await sb.auth.refreshSession();
      if (!error && data.session?.access_token) {
        customerAccessToken = data.session.access_token;
        return true;
      }
      customerAccessToken = null;
      return false;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        customerAccessToken = null;
        writeSessionFlag(CUSTOMER_SESSION_HINT_KEY, false);
        return false;
      }
      const data = (await res.json()) as { accessToken?: string; access_token?: string };
      const next = data.accessToken ?? data.access_token ?? null;
      customerAccessToken = next;
      writeSessionFlag(CUSTOMER_SESSION_HINT_KEY, Boolean(next));
      return Boolean(next);
    } catch {
      return false;
    }
  }

  async function tryRefreshAdminSession(): Promise<boolean> {
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/admin/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        setAdminToken(null);
        writeSessionFlag(ADMIN_SESSION_HINT_KEY, false);
        return false;
      }
      const data = (await res.json()) as { accessToken?: string; access_token?: string };
      const next = data.accessToken ?? data.access_token ?? null;
      setAdminToken(next);
      writeSessionFlag(ADMIN_SESSION_HINT_KEY, Boolean(next));
      return Boolean(next);
    } catch {
      return false;
    }
  }

  async function requestCustomer<T>(
    path: string,
    init?: RequestInit,
    allowRetry = true,
  ): Promise<T> {
    const headers = new Headers(init?.headers);
    const token = await resolveCustomerToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    if (init?.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        ...init,
        headers,
        credentials: "include",
      });
    } catch {
      throw new TiqoraApiError("The booking service couldn't be reached. Please try again.");
    }

    if (
      response.status === 401 &&
      allowRetry &&
      token &&
      !path.startsWith("/api/v1/auth/refresh")
    ) {
      const refreshed = await tryRefreshCustomerSession();
      if (refreshed) {
        return requestCustomer<T>(path, init, false);
      }
      emitEvent(TIQORA_UNAUTHORIZED_EVENT);
    }

    if (!response.ok) {
      throw new TiqoraApiError(await extractErrorMessage(response), response.status);
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  async function requestAdmin<T>(path: string, init?: RequestInit, allowRetry = true): Promise<T> {
    const headers = new Headers(init?.headers);
    const token = resolveAdminToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    if (init?.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        ...init,
        headers,
        credentials: "include",
      });
    } catch {
      throw new TiqoraApiError("The booking service couldn't be reached. Please try again.");
    }

    if (
      response.status === 401 &&
      allowRetry &&
      token &&
      !path.startsWith("/api/v1/admin/auth/refresh")
    ) {
      const refreshed = await tryRefreshAdminSession();
      if (refreshed) {
        return requestAdmin<T>(path, init, false);
      }
      emitEvent(TIQORA_ADMIN_UNAUTHORIZED_EVENT);
    }

    if (!response.ok) {
      throw new TiqoraApiError(await extractErrorMessage(response), response.status);
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  async function ensureCustomerRole(profile: UserProfile): Promise<UserProfile> {
    if (profile.role !== "CUSTOMER") {
      const sb = getSupabaseClient();
      if (sb) await sb.auth.signOut();
      customerAccessToken = null;
      throw new TiqoraApiError(
        "Admin accounts must sign in through the isolated Admin Portal (/admin).",
        403,
      );
    }
    return profile;
  }

  function rememberCustomerAuthResult(result: {
    accessToken?: string;
    access_token?: string;
    user: UserProfile;
  }): UserProfile {
    customerAccessToken = result.accessToken ?? result.access_token ?? null;
    writeSessionFlag(CUSTOMER_SESSION_HINT_KEY, Boolean(customerAccessToken));
    return result.user;
  }

  function rememberAdminAuthResult(result: {
    accessToken?: string;
    access_token?: string;
    user: UserProfile;
  }): UserProfile {
    const token = result.accessToken ?? result.access_token ?? null;
    setAdminToken(token);
    writeSessionFlag(ADMIN_SESSION_HINT_KEY, Boolean(token));
    return result.user;
  }

  return {
    mode: "live",
    events: {
      list: (filters) => requestCustomer<EventListing[]>(`/api/v1/events${appendFilters(filters)}`),
      get: (eventId) =>
        requestCustomer<EventListing>(`/api/v1/events/${encodeURIComponent(eventId)}`),
      shows: (eventId) =>
        requestCustomer<Show[]>(`/api/v1/events/${encodeURIComponent(eventId)}/shows`),
    },
    venues: {
      list: (filters) => requestCustomer<Venue[]>(`/api/v1/venues${appendFilters(filters)}`),
      get: (venueId) => requestCustomer<Venue>(`/api/v1/venues/${encodeURIComponent(venueId)}`),
    },
    shows: {
      get: (showId) => requestCustomer<Show>(`/api/v1/shows/${encodeURIComponent(showId)}`),
      seats: (showId) =>
        requestCustomer<Seat[]>(`/api/v1/shows/${encodeURIComponent(showId)}/seats`),
      ticketTypes: (showId) =>
        requestCustomer<TicketType[]>(`/api/v1/shows/${encodeURIComponent(showId)}/ticket-types`),
    },
    holds: {
      create: (input) =>
        requestCustomer<InventoryHold>("/api/v1/holds", {
          method: "POST",
          body: JSON.stringify(input),
        }),
      get: (holdId) =>
        requestCustomer<InventoryHold>(`/api/v1/holds/${encodeURIComponent(holdId)}`),
      release: (holdId) =>
        requestCustomer<void>(`/api/v1/holds/${encodeURIComponent(holdId)}`, { method: "DELETE" }),
    },
    auth: {
      setAccessToken: (token) => {
        customerAccessToken = token;
      },
      currentUser: async () => {
        const sb = getSupabaseClient();
        if (sb) {
          const { data } = await sb.auth.getSession();
          if (!data.session?.access_token) {
            customerAccessToken = null;
            return null;
          }
          customerAccessToken = data.session.access_token;
          try {
            const profile = await requestCustomer<UserProfile>("/api/v1/auth/me");
            if (profile.role !== "CUSTOMER") return null;
            return profile;
          } catch (error) {
            if (error instanceof TiqoraApiError && error.status === 401) {
              customerAccessToken = null;
              return null;
            }
            throw error;
          }
        }

        if (!customerAccessToken) {
          if (!readSessionFlag(CUSTOMER_SESSION_HINT_KEY)) {
            return null;
          }
          const refreshed = await tryRefreshCustomerSession();
          if (!refreshed) return null;
        }

        try {
          const profile = await requestCustomer<UserProfile>("/api/v1/auth/me", undefined, false);
          return profile.role === "CUSTOMER" ? profile : null;
        } catch (error) {
          if (!(error instanceof TiqoraApiError) || error.status !== 401) throw error;
          const refreshed = await tryRefreshCustomerSession();
          if (!refreshed) return null;
          try {
            const profile = await requestCustomer<UserProfile>("/api/v1/auth/me", undefined, false);
            return profile.role === "CUSTOMER" ? profile : null;
          } catch {
            customerAccessToken = null;
            writeSessionFlag(CUSTOMER_SESSION_HINT_KEY, false);
            return null;
          }
        }
      },
      login: async (email, password) => {
        const sb = getSupabaseClient();
        if (sb) {
          const { data, error } = await sb.auth.signInWithPassword({ email, password });
          if (error || !data.session) {
            throw new TiqoraApiError(error?.message ?? "Invalid email or password.", 401);
          }
          customerAccessToken = data.session.access_token;
          const profile = await requestCustomer<UserProfile>("/api/v1/auth/me");
          return ensureCustomerRole(profile);
        }
        const result = await requestCustomer<{
          accessToken?: string;
          access_token?: string;
          user: UserProfile;
        }>("/api/v1/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
        await ensureCustomerRole(result.user);
        return rememberCustomerAuthResult(result);
      },
      register: async (input: RegistrationInput): Promise<RegisterResult> => {
        const trimmedEmail = input.email.trim().toLowerCase();
        const sb = getSupabaseClient();
        if (sb) {
          const { data, error } = await sb.auth.signUp({
            email: trimmedEmail,
            password: input.password,
            options: {
              ...emailRedirectOption(),
              data: {
                display_name: trimmedEmail.split("@")[0] || "Tiqora User",
              },
            },
          });
          if (error) throw new TiqoraApiError(error.message, 422);
          if (
            data.user &&
            Array.isArray(data.user.identities) &&
            data.user.identities.length === 0
          ) {
            throw new TiqoraApiError(
              "An account with this email already exists. Please sign in instead.",
              409,
            );
          }
          if (!data.session) {
            return {
              status: "confirmation_required",
              email: trimmedEmail,
              message: `Account created for ${trimmedEmail}. Please click the confirmation link sent to your email (or disable Confirm Email in Supabase Auth settings for instant login).`,
            };
          }
          customerAccessToken = data.session.access_token;
          const profile = await requestCustomer<UserProfile>("/api/v1/auth/me");
          return { status: "authenticated", user: await ensureCustomerRole(profile) };
        }
        const result = await requestCustomer<{
          accessToken?: string;
          access_token?: string;
          user: UserProfile;
        }>("/api/v1/auth/register", {
          method: "POST",
          body: JSON.stringify({ email: trimmedEmail, password: input.password }),
        });
        return { status: "authenticated", user: rememberCustomerAuthResult(result) };
      },
      logout: async () => {
        const sb = getSupabaseClient();
        if (sb) {
          await sb.auth.signOut();
          customerAccessToken = null;
          return;
        }
        try {
          await requestCustomer<void>("/api/v1/auth/logout", { method: "POST" });
        } finally {
          customerAccessToken = null;
          writeSessionFlag(CUSTOMER_SESSION_HINT_KEY, false);
        }
      },
    },
    adminAuth: {
      setAccessToken: (token) => {
        setAdminToken(token);
        writeSessionFlag(ADMIN_SESSION_HINT_KEY, Boolean(token));
      },
      currentUser: async () => {
        if (!resolveAdminToken()) {
          if (!readSessionFlag(ADMIN_SESSION_HINT_KEY)) {
            return null;
          }
          const refreshed = await tryRefreshAdminSession();
          if (!refreshed) return null;
        }
        try {
          return await requestAdmin<UserProfile>("/api/v1/admin/auth/me");
        } catch (error) {
          if (error instanceof TiqoraApiError && (error.status === 401 || error.status === 403)) {
            setAdminToken(null);
            writeSessionFlag(ADMIN_SESSION_HINT_KEY, false);
            return null;
          }
          throw error;
        }
      },
      login: async (email, password) => {
        const result = await requestAdmin<{
          accessToken?: string;
          access_token?: string;
          user: UserProfile;
        }>(
          "/api/v1/admin/auth/login",
          { method: "POST", body: JSON.stringify({ email: email.trim(), password }) },
          false,
        );
        return rememberAdminAuthResult(result);
      },
      register: async (input) => {
        const result = await requestAdmin<{
          accessToken?: string;
          access_token?: string;
          user: UserProfile;
        }>(
          "/api/v1/admin/auth/register",
          {
            method: "POST",
            body: JSON.stringify({ email: input.email.trim(), password: input.password }),
          },
          false,
        );
        return rememberAdminAuthResult(result);
      },
      logout: async () => {
        try {
          await requestAdmin<void>("/api/v1/admin/auth/logout", { method: "POST" }, false);
        } finally {
          setAdminToken(null);
          writeSessionFlag(ADMIN_SESSION_HINT_KEY, false);
        }
      },
    },
    bookings: {
      list: () => requestCustomer<BookingRecord[]>("/api/v1/bookings"),
      get: async (bookingId) => {
        const customerToken = await resolveCustomerToken();
        if (customerToken) {
          return requestCustomer<BookingRecord>(
            `/api/v1/bookings/${encodeURIComponent(bookingId)}`,
          );
        }
        if (resolveAdminToken()) {
          return requestAdmin<BookingRecord>(`/api/v1/bookings/${encodeURIComponent(bookingId)}`);
        }
        return requestCustomer<BookingRecord>(`/api/v1/bookings/${encodeURIComponent(bookingId)}`);
      },
      cancel: (bookingId) =>
        requestCustomer<BookingRecord>(`/api/v1/bookings/${encodeURIComponent(bookingId)}/cancel`, {
          method: "POST",
        }),
    },
    payments: {
      createSession: (holdId) =>
        requestCustomer<StripeCheckoutSession>("/api/v1/payments/create-session", {
          method: "POST",
          body: JSON.stringify({ holdId }),
        }),
      verify: (input) =>
        requestCustomer<BookingRecord>("/api/v1/payments/verify", {
          method: "POST",
          body: JSON.stringify(input),
        }),
    },
    admin: {
      dashboard: (filters) =>
        requestAdmin<DashboardSummary>(`/api/v1/admin/dashboard${appendFilters(filters)}`),
      events: () => requestAdmin<EventListing[]>("/api/v1/admin/events"),
      saveEvent: (event) =>
        requestAdmin<EventListing>(
          event.id
            ? `/api/v1/admin/events/${encodeURIComponent(event.id)}`
            : "/api/v1/admin/events",
          { method: event.id ? "PUT" : "POST", body: JSON.stringify(event) },
        ),
      venues: () => requestAdmin<Venue[]>("/api/v1/admin/venues"),
      saveVenue: (venue) =>
        requestAdmin<Venue>(
          venue.id
            ? `/api/v1/admin/venues/${encodeURIComponent(venue.id)}`
            : "/api/v1/admin/venues",
          { method: venue.id ? "PUT" : "POST", body: JSON.stringify(venue) },
        ),
      shows: () => requestAdmin<Show[]>("/api/v1/admin/shows"),
      saveShow: (show) =>
        requestAdmin<Show>(
          show.id ? `/api/v1/admin/shows/${encodeURIComponent(show.id)}` : "/api/v1/admin/shows",
          { method: show.id ? "PUT" : "POST", body: JSON.stringify(show) },
        ),
      bookings: (filters) =>
        requestAdmin<BookingRecord[]>(`/api/v1/admin/bookings${appendFilters(filters)}`),
      cancelBooking: (bookingId) =>
        requestAdmin<BookingRecord>(`/api/v1/bookings/${encodeURIComponent(bookingId)}/cancel`, {
          method: "POST",
        }),
      reports: (filters) =>
        requestAdmin<DashboardSummary>(`/api/v1/admin/reports${appendFilters(filters)}`),
    },
  };
}
