import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { UserProfile } from "@/lib/tiqora/types";

const sampleUser: UserProfile = {
  id: "user-uuid-1",
  displayName: "mayur",
  email: "mayur@example.com",
  phone: "",
  avatarUrl: "",
  role: "CUSTOMER",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("Tiqora email & password auth and booking flows", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("handles Supabase email + password login, token forwarding, and logout", async () => {
    const sbAuth = {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      signInWithPassword: vi.fn().mockResolvedValue({
        data: { session: { access_token: "sb-access-123" } },
        error: null,
      }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
    };

    vi.doMock("@/lib/tiqora/supabase", () => ({
      getSupabaseClient: () => ({ auth: sbAuth }),
      isSupabaseAuthEnabled: () => true,
    }));

    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(sampleUser));
    vi.stubGlobal("fetch", fetchMock);

    const { createTiqoraApi } = await import("@/lib/tiqora/api");
    const api = createTiqoraApi();
    expect(api.mode).toBe("live");

    const user = await api.auth.login("mayur@example.com", "strongpass123");
    expect(user).toEqual(sampleUser);
    expect(sbAuth.signInWithPassword).toHaveBeenCalledWith({
      email: "mayur@example.com",
      password: "strongpass123",
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = new Headers(init.headers);
    expect(headers.get("Authorization")).toBe("Bearer sb-access-123");

    await api.auth.logout();
    expect(sbAuth.signOut).toHaveBeenCalledTimes(1);
    const currentAfterLogout = await api.auth.currentUser();
    expect(currentAfterLogout).toBeNull();
  });

  it("registers using email + password only and authenticates immediately when session is issued", async () => {
    const sbAuth = {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      signUp: vi.fn().mockResolvedValue({
        data: {
          user: { id: "sb-user-1", identities: [{ id: "id-1" }] },
          session: { access_token: "sb-signup-token" },
        },
        error: null,
      }),
    };

    vi.doMock("@/lib/tiqora/supabase", () => ({
      getSupabaseClient: () => ({ auth: sbAuth }),
      isSupabaseAuthEnabled: () => true,
    }));

    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(sampleUser));
    vi.stubGlobal("fetch", fetchMock);

    const { createTiqoraApi } = await import("@/lib/tiqora/api");
    const api = createTiqoraApi();

    const regResult = await api.auth.register({
      email: "mayur@example.com",
      password: "strongpass123",
    });

    expect(regResult).toEqual({ status: "authenticated", user: sampleUser });
    expect(sbAuth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "mayur@example.com",
        password: "strongpass123",
      }),
    );
  });

  it("rejects duplicate signup email cleanly when Supabase returns empty identities", async () => {
    const sbAuth = {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      signUp: vi.fn().mockResolvedValue({
        data: {
          user: { id: "existing-id", identities: [] },
          session: null,
        },
        error: null,
      }),
    };

    vi.doMock("@/lib/tiqora/supabase", () => ({
      getSupabaseClient: () => ({ auth: sbAuth }),
      isSupabaseAuthEnabled: () => true,
    }));

    const { createTiqoraApi, TiqoraApiError } = await import("@/lib/tiqora/api");
    const api = createTiqoraApi();

    await expect(
      api.auth.register({
        email: "existing@example.com",
        password: "strongpass123",
      }),
    ).rejects.toMatchObject({
      name: TiqoraApiError.name,
      status: 409,
    });
  });

  it("refreshes expired Supabase token on 401 and emits unauthorized event if refresh fails", async () => {
    const sbAuth = {
      getSession: vi.fn().mockResolvedValue({
        data: { session: { access_token: "stale-token" } },
      }),
      refreshSession: vi
        .fn()
        .mockResolvedValueOnce({
          data: { session: { access_token: "fresh-token" } },
          error: null,
        })
        .mockResolvedValueOnce({
          data: { session: null },
          error: new Error("Refresh expired"),
        }),
    };

    vi.doMock("@/lib/tiqora/supabase", () => ({
      getSupabaseClient: () => ({ auth: sbAuth }),
      isSupabaseAuthEnabled: () => true,
    }));

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ detail: "Expired" }, 401))
      .mockResolvedValueOnce(jsonResponse([]))
      .mockResolvedValueOnce(jsonResponse({ detail: "Expired" }, 401));
    vi.stubGlobal("fetch", fetchMock);

    const { createTiqoraApi, TIQORA_UNAUTHORIZED_EVENT } = await import("@/lib/tiqora/api");
    const api = createTiqoraApi();

    const bookings = await api.bookings.list();
    expect(bookings).toEqual([]);
    expect(sbAuth.refreshSession).toHaveBeenCalledTimes(1);

    const unauthorizedSpy = vi.fn();
    window.addEventListener(TIQORA_UNAUTHORIZED_EVENT, unauthorizedSpy);
    await expect(api.bookings.list()).rejects.toMatchObject({ status: 401 });
    expect(unauthorizedSpy).toHaveBeenCalledTimes(1);
    window.removeEventListener(TIQORA_UNAUTHORIZED_EVENT, unauthorizedSpy);
  });

  it("propagates backend conflict details on holds and creates Stripe checkout session", async () => {
    vi.doMock("@/lib/tiqora/supabase", () => ({
      getSupabaseClient: () => null,
      isSupabaseAuthEnabled: () => false,
    }));

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ detail: "One or more seats were just taken. Please choose again." }, 409),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          sessionId: "cs_test_live",
          checkoutUrl: "https://checkout.stripe.com/c/pay/cs_test_live",
          publishableKey: "pk_test_123",
          amount: 3500,
          currency: "usd",
          bookingId: "booking-1",
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const { createTiqoraApi, TiqoraApiError } = await import("@/lib/tiqora/api");
    const api = createTiqoraApi();

    await expect(
      api.holds.create({ showId: "show-1", selection: { seatIds: ["A1"], quantities: {} } }),
    ).rejects.toMatchObject({
      name: TiqoraApiError.name,
      status: 409,
      message: "One or more seats were just taken. Please choose again.",
    });

    const session = await api.payments.createSession("hold-1");
    expect(session.sessionId).toBe("cs_test_live");
    expect(session.checkoutUrl).toContain("stripe.com");
  });

  it("isolates adminAuth session from customer auth and rejects admin login on customer portal", async () => {
    const sbAuth = {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      signInWithPassword: vi.fn().mockResolvedValue({
        data: { session: { access_token: "sb-admin-denied" } },
        error: null,
      }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
    };

    vi.doMock("@/lib/tiqora/supabase", () => ({
      getSupabaseClient: () => ({ auth: sbAuth }),
      isSupabaseAuthEnabled: () => true,
    }));

    const adminProfile: UserProfile = {
      id: "admin-1",
      displayName: "Admin Boss",
      email: "boss@tiqora.in",
      phone: "",
      avatarUrl: "",
      role: "ADMIN",
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(adminProfile))
      .mockResolvedValueOnce(jsonResponse({ accessToken: "admin-jwt-999", user: adminProfile }))
      .mockResolvedValueOnce(jsonResponse([]))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    const { ADMIN_SESSION_STORAGE_KEY, createTiqoraApi, TiqoraApiError } =
      await import("@/lib/tiqora/api");
    const api = createTiqoraApi();

    // Admin account cannot log in through Customer portal
    await expect(api.auth.login("boss@tiqora.in", "adminpass123")).rejects.toMatchObject({
      name: TiqoraApiError.name,
      status: 403,
    });
    expect(sbAuth.signOut).toHaveBeenCalledTimes(1);

    // Admin signs in via isolated adminAuth and uses admin token for admin endpoints
    const loggedAdmin = await api.adminAuth.login("boss@tiqora.in", "adminpass123");
    expect(loggedAdmin.role).toBe("ADMIN");
    expect(window.localStorage.getItem(ADMIN_SESSION_STORAGE_KEY)).toBe("admin-jwt-999");

    await api.admin.events();
    const [, adminInit] = fetchMock.mock.calls[2] as [string, RequestInit];
    expect(new Headers(adminInit.headers).get("Authorization")).toBe("Bearer admin-jwt-999");

    await api.adminAuth.logout();
    expect(window.localStorage.getItem(ADMIN_SESSION_STORAGE_KEY)).toBeNull();
  });

  it("passes city, search, and category query parameters when listing events and venues", async () => {
    vi.doMock("@/lib/tiqora/supabase", () => ({
      getSupabaseClient: () => null,
      isSupabaseAuthEnabled: () => false,
    }));

    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse([])));
    vi.stubGlobal("fetch", fetchMock);

    const { createTiqoraApi } = await import("@/lib/tiqora/api");
    const api = createTiqoraApi();

    await api.events.list({ city: "New York", search: "rain", category: "movies" });
    await api.venues.list({ city: "Austin" });

    expect(fetchMock.mock.calls[0]?.[0]).toContain(
      "/api/v1/events?search=rain&city=New+York&category=movies",
    );
    expect(fetchMock.mock.calls[1]?.[0]).toContain("/api/v1/venues?city=Austin");
  });

  it("skips unauthenticated /auth/me and /refresh calls when no prior session exists", async () => {
    vi.doMock("@/lib/tiqora/supabase", () => ({
      getSupabaseClient: () => null,
      isSupabaseAuthEnabled: () => false,
    }));

    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ detail: "Unexpected" }, 500));
    vi.stubGlobal("fetch", fetchMock);

    const { createTiqoraApi } = await import("@/lib/tiqora/api");
    const api = createTiqoraApi();

    expect(await api.auth.currentUser()).toBeNull();
    expect(await api.adminAuth.currentUser()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
