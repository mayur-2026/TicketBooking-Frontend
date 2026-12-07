import { calculateDemoPrice, getAvailableQuantity, getHoldExpiry } from "./booking-math";
import { events as seedEvents, getEvent, getShow, getVenue, shows as seedShows, venues as seedVenues } from "./catalog";
import type {
  AdminFilters,
  BookingRecord,
  DashboardSummary,
  EventListing,
  HoldRequest,
  InventoryHold,
  PriceBreakdown,
  RazorpayOrder,
  RegistrationInput,
  Seat,
  Show,
  TicketRecord,
  TicketType,
  TiqoraApi,
  UserProfile,
  Venue,
} from "./types";

const DEMO_STORAGE_KEY = "tiqora-demo-v1";
const DEMO_OTP = "246810";
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") ?? "http://localhost:8000";
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === "true";

export class TiqoraApiError extends Error {
  readonly status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = "TiqoraApiError";
    this.status = status;
  }
}

interface DemoState {
  events: EventListing[];
  venues: Venue[];
  shows: Show[];
  holds: InventoryHold[];
  bookings: BookingRecord[];
}

function copy<T>(value: T): T {
  return structuredClone(value);
}

function emptySelection(): HoldRequest["selection"] {
  return { seatIds: [], quantities: {} };
}

function readDemoState(): DemoState {
  const seeded: DemoState = {
    events: copy(seedEvents),
    venues: copy(seedVenues),
    shows: copy(seedShows),
    holds: [],
    bookings: [],
  };
  if (typeof window === "undefined") return seeded;

  try {
    const stored = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!stored) return seeded;
    const parsed: unknown = JSON.parse(stored);
    if (typeof parsed !== "object" || parsed === null) return seeded;
    const value = parsed as Partial<DemoState>;
    return {
      events: Array.isArray(value.events) ? value.events : seeded.events,
      venues: Array.isArray(value.venues) ? value.venues : seeded.venues,
      shows: Array.isArray(value.shows) ? value.shows : seeded.shows,
      holds: Array.isArray(value.holds) ? value.holds : seeded.holds,
      bookings: Array.isArray(value.bookings) ? value.bookings : seeded.bookings,
    };
  } catch {
    return seeded;
  }
}

function saveDemoState(state: DemoState): void {
  if (typeof window !== "undefined") window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
}

function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

function publicStatusMessage(status: number): string {
  if (status === 401 || status === 403) return "Please sign in again to continue.";
  if (status === 404) return "This item is no longer available.";
  if (status === 409) return "Availability changed. Refresh and choose again.";
  if (status === 422) return "Some of the information needs attention.";
  if (status >= 500) return "The booking service is temporarily unavailable. Please try again.";
  return "We couldn't complete that request. Please check and try again.";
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

function makeHttpApi(): TiqoraApi {
  let accessToken: string | null = null;

  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const headers = new Headers(init?.headers);
    if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
    if (init?.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers, credentials: "include" });
    } catch {
      throw new TiqoraApiError("The booking service couldn't be reached. Please try again.");
    }
    if (!response.ok) throw new TiqoraApiError(publicStatusMessage(response.status), response.status);
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  async function rememberAuthResult(result: { accessToken?: string; access_token?: string; user: UserProfile }): Promise<UserProfile> {
    accessToken = result.accessToken ?? result.access_token ?? null;
    return result.user;
  }

  const listBookings = () => request<BookingRecord[]>("/api/v1/bookings");

  return {
    mode: "production",
    events: {
      list: (filters) => request<EventListing[]>(`/api/v1/events${appendFilters(filters)}`),
      get: (eventId) => request<EventListing>(`/api/v1/events/${encodeURIComponent(eventId)}`),
      shows: (eventId) => request<Show[]>(`/api/v1/events/${encodeURIComponent(eventId)}/shows`),
    },
    venues: {
      list: (filters) => request<Venue[]>(`/api/v1/venues${appendFilters(filters)}`),
      get: (venueId) => request<Venue>(`/api/v1/venues/${encodeURIComponent(venueId)}`),
    },
    shows: {
      get: (showId) => request<Show>(`/api/v1/shows/${encodeURIComponent(showId)}`),
      seats: (showId) => request<Seat[]>(`/api/v1/shows/${encodeURIComponent(showId)}/seats`),
      ticketTypes: (showId) => request<TicketType[]>(`/api/v1/shows/${encodeURIComponent(showId)}/ticket-types`),
    },
    holds: {
      create: (input) => request<InventoryHold>("/api/v1/holds", { method: "POST", body: JSON.stringify(input) }),
      get: (holdId) => request<InventoryHold>(`/api/v1/holds/${encodeURIComponent(holdId)}`),
      release: (holdId) => request<void>(`/api/v1/holds/${encodeURIComponent(holdId)}`, { method: "DELETE" }),
    },
    auth: {
      currentUser: async () => {
        try {
          return await request<UserProfile>("/api/v1/auth/me");
        } catch (error) {
          if (!(error instanceof TiqoraApiError) || error.status !== 401) throw error;
          try {
            const refreshed = await request<{ accessToken?: string; access_token?: string }>("/api/v1/auth/refresh", { method: "POST" });
            accessToken = refreshed.accessToken ?? refreshed.access_token ?? null;
            return await request<UserProfile>("/api/v1/auth/me");
          } catch {
            accessToken = null;
            return null;
          }
        }
      },
      sendOtp: (phone) => request<{ expiresInSeconds: number }>("/api/v1/auth/send-otp", { method: "POST", body: JSON.stringify({ phone }) }),
      verifyOtp: async (phone, otp, displayName) => {
        const body = displayName ? { phone, otp, displayName } : { phone, otp };
        const result = await request<{ accessToken?: string; access_token?: string; user: UserProfile }>("/api/v1/auth/verify-otp", { method: "POST", body: JSON.stringify(body) });
        return rememberAuthResult(result);
      },
      login: async (email, password) => {
        const result = await request<{ accessToken?: string; access_token?: string; user: UserProfile }>("/api/v1/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
        return rememberAuthResult(result);
      },
      register: async (input: RegistrationInput) => {
        const result = await request<{ accessToken?: string; access_token?: string; user: UserProfile }>("/api/v1/auth/register", { method: "POST", body: JSON.stringify(input) });
        return rememberAuthResult(result);
      },
      signInDemo: async () => {
        throw new TiqoraApiError("Demo sign-in is available only in the clearly labeled demo mode.");
      },
      logout: async () => {
        try {
          await request<void>("/api/v1/auth/logout", { method: "POST" });
        } finally {
          accessToken = null;
        }
      },
    },
    bookings: {
      list: listBookings,
      get: (bookingId) => request<BookingRecord>(`/api/v1/bookings/${encodeURIComponent(bookingId)}`),
      cancel: (bookingId) => request<BookingRecord>(`/api/v1/bookings/${encodeURIComponent(bookingId)}/cancel`, { method: "POST" }),
      completeDemo: async () => {
        throw new TiqoraApiError("Demo checkout is unavailable while production mode is selected.");
      },
    },
    payments: {
      createOrder: (holdId) => request<RazorpayOrder>("/api/v1/payments/create-order", { method: "POST", body: JSON.stringify({ holdId }) }),
      verify: (input) => request<BookingRecord>("/api/v1/payments/verify", { method: "POST", body: JSON.stringify(input) }),
    },
    admin: {
      dashboard: (filters) => request<DashboardSummary>(`/api/v1/admin/dashboard${appendFilters(filters)}`),
      events: () => request<EventListing[]>("/api/v1/admin/events"),
      saveEvent: (event) => request<EventListing>(event.id ? `/api/v1/admin/events/${encodeURIComponent(event.id)}` : "/api/v1/admin/events", { method: event.id ? "PUT" : "POST", body: JSON.stringify(event) }),
      venues: () => request<Venue[]>("/api/v1/admin/venues"),
      saveVenue: (venue) => request<Venue>(venue.id ? `/api/v1/admin/venues/${encodeURIComponent(venue.id)}` : "/api/v1/admin/venues", { method: venue.id ? "PUT" : "POST", body: JSON.stringify(venue) }),
      shows: () => request<Show[]>("/api/v1/admin/shows"),
      saveShow: (show) => request<Show>(show.id ? `/api/v1/admin/shows/${encodeURIComponent(show.id)}` : "/api/v1/admin/shows", { method: show.id ? "PUT" : "POST", body: JSON.stringify(show) }),
      bookings: (filters) => request<BookingRecord[]>(`/api/v1/admin/bookings${appendFilters(filters)}`),
      reports: (filters) => request<DashboardSummary>(`/api/v1/admin/reports${appendFilters(filters)}`),
    },
  };
}

function makeDemoApi(): TiqoraApi {
  let session: UserProfile | null = null;

  function mutate<T>(action: (state: DemoState) => T): T {
    const state = readDemoState();
    const result = action(state);
    saveDemoState(state);
    return result;
  }

  function refreshExpired(state: DemoState): void {
    const now = Date.now();
    state.holds = state.holds.map((hold) =>
      hold.status === "ACTIVE" && Date.parse(hold.expiresAt) <= now ? { ...hold, status: "EXPIRED" } : hold,
    );
  }

  function getDemoShow(state: DemoState, showId: string): Show {
    refreshExpired(state);
    const base = state.shows.find((show) => show.id === showId) ?? getShow(showId);
    if (!base) throw new TiqoraApiError("This show is no longer available.", 404);
    const activeHolds = state.holds.filter((hold) => hold.showId === showId && hold.status === "ACTIVE");
    const bookedSeatIds = state.bookings
      .filter((booking) => booking.showId === showId && booking.status !== "cancelled" && booking.status !== "refunded")
      .flatMap((booking) => booking.seatLabels);
    const heldSeatIds = activeHolds.flatMap((hold) => hold.selection.seatIds);
    const seatMap = base.seatMap.map((seat) => {
      if (bookedSeatIds.includes(seat.id)) return { ...seat, status: "BOOKED" as const };
      if (heldSeatIds.includes(seat.id)) return { ...seat, status: "HELD" as const };
      return { ...seat, status: "AVAILABLE" as const };
    });
    const ticketTypes = base.ticketTypes.map((ticket) => {
      const soldQuantity = state.bookings
        .filter((booking) => booking.showId === showId && booking.status !== "cancelled" && booking.status !== "refunded")
        .reduce((sum, booking) => sum + (booking.ticketLines.find((line) => line.name === ticket.name)?.quantity ?? 0), 0);
      const heldQuantity = activeHolds.reduce((sum, hold) => sum + (hold.selection.quantities[ticket.id] ?? 0), 0);
      return { ...ticket, soldQuantity: ticket.soldQuantity + soldQuantity, heldQuantity };
    });
    return { ...base, seatMap, ticketTypes };
  }

  function requireActiveHold(state: DemoState, holdId: string): InventoryHold {
    refreshExpired(state);
    const hold = state.holds.find((candidate) => candidate.id === holdId);
    if (!hold) throw new TiqoraApiError("This ticket hold could not be found. Please select tickets again.", 404);
    if (hold.status !== "ACTIVE" || Date.parse(hold.expiresAt) <= Date.now()) {
      if (hold.status === "ACTIVE") hold.status = "EXPIRED";
      saveDemoState(state);
      throw new TiqoraApiError("Your 10-minute hold has expired. Select tickets again to continue.", 409);
    }
    return hold;
  }

  function dashboardSummary(state: DemoState): DashboardSummary {
    const allShows = state.shows.filter((show) => show.status === "published");
    const allTickets = allShows.flatMap((show) => show.ticketTypes);
    const ticketsSold = allTickets.reduce((sum, ticket) => sum + ticket.soldQuantity, 0);
    const capacity = allTickets.reduce((sum, ticket) => sum + ticket.totalQuantity, 0) + allShows.reduce((sum, show) => sum + show.seatMap.length, 0);
    const assignedSold = state.bookings
      .filter((booking) => booking.demo && booking.status !== "cancelled")
      .reduce((sum, booking) => sum + booking.seatLabels.length + booking.ticketLines.reduce((lineSum, line) => lineSum + line.quantity, 0), 0);
    return {
      events: state.events.filter((event) => event.status === "published").length,
      shows: allShows.length,
      ticketsSold: ticketsSold + assignedSold,
      bookings: state.bookings.length,
      revenue: state.bookings.filter((booking) => booking.paymentStatus === "paid").reduce((sum, booking) => sum + booking.price.total, 0),
      occupancy: capacity === 0 ? 0 : Math.round(((ticketsSold + assignedSold) / capacity) * 100),
    };
  }

  function filterListings<T extends { title?: string; name?: string; city: string; status?: string }>(rows: T[], filters?: AdminFilters): T[] {
    const query = filters?.search?.trim().toLowerCase();
    return rows.filter((row) => {
      const label = row.title ?? row.name ?? "";
      return (!query || label.toLowerCase().includes(query)) && (!filters?.city || row.city === filters.city) && (!filters?.status || row.status === filters.status);
    });
  }

  const getEventFromState = (state: DemoState, eventId: string) => {
    const event = state.events.find((item) => item.id === eventId) ?? getEvent(eventId);
    if (!event) throw new TiqoraApiError("This event is no longer available.", 404);
    return event;
  };

  function getBookingFromState(state: DemoState, bookingId: string): BookingRecord {
    const booking = state.bookings.find((item) => item.id === bookingId || item.reference === bookingId);
    if (!booking || (session?.role === "CUSTOMER" && booking.userId !== session.id)) throw new TiqoraApiError("This booking isn't available for this account.", 404);
    return booking;
  }

  function createUser(role: "CUSTOMER" | "ADMIN", info?: Partial<UserProfile>): UserProfile {
    return {
      id: newId(role.toLowerCase()),
      displayName: info?.displayName ?? (role === "ADMIN" ? "Tiqora Demo Admin" : "Demo Guest"),
      email: info?.email ?? (role === "ADMIN" ? "admin@tiqora.demo" : "guest@tiqora.demo"),
      phone: info?.phone ?? "",
      avatarUrl: "",
      role,
    };
  }

  return {
    mode: "demo",
    events: {
      list: async (filters) => filterListings(readDemoState().events, filters),
      get: async (eventId) => getEventFromState(readDemoState(), eventId),
      shows: async (eventId) => readDemoState().shows.filter((show) => show.eventId === eventId && show.status === "published"),
    },
    venues: {
      list: async (filters) => filterListings(readDemoState().venues, filters),
      get: async (venueId) => {
        const venue = readDemoState().venues.find((item) => item.id === venueId) ?? getVenue(venueId);
        if (!venue) throw new TiqoraApiError("This venue is no longer available.", 404);
        return venue;
      },
    },
    shows: {
      get: async (showId) => mutate((state) => getDemoShow(state, showId)),
      seats: async (showId) => mutate((state) => getDemoShow(state, showId).seatMap),
      ticketTypes: async (showId) => mutate((state) => getDemoShow(state, showId).ticketTypes),
    },
    holds: {
      create: async (input) => mutate((state) => {
        const show = getDemoShow(state, input.showId);
        if (show.status !== "published") throw new TiqoraApiError("This show is not open for booking.", 409);
        if (show.inventoryModel === "assigned") {
          if (input.selection.seatIds.length === 0 || Object.keys(input.selection.quantities).length > 0) throw new TiqoraApiError("Choose one or more available seats.", 422);
          const selected = input.selection.seatIds.map((seatId) => show.seatMap.find((seat) => seat.id === seatId));
          if (selected.some((seat) => !seat || seat.status !== "AVAILABLE")) throw new TiqoraApiError("One or more seats were just taken. Please choose again.", 409);
        } else {
          if (input.selection.seatIds.length > 0 || Object.values(input.selection.quantities).every((quantity) => quantity === 0)) throw new TiqoraApiError("Choose at least one ticket.", 422);
          for (const [ticketId, quantity] of Object.entries(input.selection.quantities)) {
            const ticket = show.ticketTypes.find((item) => item.id === ticketId);
            if (!ticket || !Number.isInteger(quantity) || quantity < 0 || quantity > ticket.perCustomerLimit || quantity > getAvailableQuantity(ticket.totalQuantity, ticket.soldQuantity, ticket.heldQuantity)) {
              throw new TiqoraApiError("Ticket availability changed. Adjust your quantity and try again.", 409);
            }
          }
        }
        const event = getEventFromState(state, show.eventId);
        const venue = state.venues.find((item) => item.id === show.venueId) ?? getVenue(show.venueId);
        if (!venue) throw new TiqoraApiError("This venue is no longer available.", 404);
        const hold: InventoryHold = {
          id: newId("hold"), showId: show.id, eventId: event.id, venueId: venue.id,
          selection: copy(input.selection), status: "ACTIVE", expiresAt: getHoldExpiry(Date.now()),
          price: calculateDemoPrice(show, input.selection), demo: true,
        };
        state.holds.push(hold);
        return hold;
      }),
      get: async (holdId) => mutate((state) => {
        refreshExpired(state);
        const hold = state.holds.find((item) => item.id === holdId);
        if (!hold) throw new TiqoraApiError("This ticket hold could not be found.", 404);
        return hold;
      }),
      release: async (holdId) => mutate((state) => {
        const hold = state.holds.find((item) => item.id === holdId);
        if (hold && hold.status === "ACTIVE") hold.status = "RELEASED";
      }),
    },
    auth: {
      currentUser: async () => session,
      sendOtp: async (phone) => {
        if (!/^\+?[0-9\s()-]{8,18}$/.test(phone.trim())) throw new TiqoraApiError("Enter a valid phone number.", 422);
        return { expiresInSeconds: 60, demoCode: DEMO_OTP };
      },
      verifyOtp: async (phone, otp, displayName) => {
        if (otp !== DEMO_OTP) throw new TiqoraApiError("That demo code is incorrect or expired.", 422);
        session = createUser("CUSTOMER", { phone, ...(displayName ? { displayName } : {}) });
        return session;
      },
      login: async (email, password) => {
        if (!email.includes("@") || password.trim().length < 8) throw new TiqoraApiError("Enter a valid email and a password of at least 8 characters.", 422);
        session = createUser("CUSTOMER", { email, displayName: email.split("@")[0] ?? "Demo Guest" });
        return session;
      },
      register: async (input: RegistrationInput) => {
        if (input.displayName.trim().length < 2 || !input.email.includes("@") || !/^\+?[0-9\s()-]{8,18}$/.test(input.phone.trim()) || input.password.length < 8) {
          throw new TiqoraApiError("Complete each field with valid account details.", 422);
        }
        session = createUser("CUSTOMER", { displayName: input.displayName.trim(), email: input.email.trim(), phone: input.phone.trim() });
        return session;
      },
      signInDemo: async (role) => {
        session = createUser(role);
        return session;
      },
      logout: async () => {
        session = null;
      },
    },
    bookings: {
      list: async () => {
        if (!session) throw new TiqoraApiError("Sign in to view your bookings.", 401);
        return readDemoState().bookings.filter((booking) => session?.role !== "CUSTOMER" || booking.userId === session.id);
      },
      get: async (bookingId) => getBookingFromState(readDemoState(), bookingId),
      cancel: async (bookingId) => mutate((state) => {
        const booking = getBookingFromState(state, bookingId);
        if (booking.status === "cancelled" || booking.status === "refunded") throw new TiqoraApiError("This booking has already been cancelled.", 409);
        booking.status = "cancelled";
        booking.tickets = booking.tickets.map((ticket) => ({ ...ticket, status: "cancelled" }));
        return booking;
      }),
      completeDemo: async (holdId) => mutate((state) => {
        if (!session) throw new TiqoraApiError("Sign in before completing the demo booking.", 401);
        const hold = requireActiveHold(state, holdId);
        const show = getDemoShow(state, hold.showId);
        const event = getEventFromState(state, hold.eventId);
        const venue = state.venues.find((item) => item.id === hold.venueId) ?? getVenue(hold.venueId);
        if (!venue) throw new TiqoraApiError("This venue is no longer available.", 404);
        const seatLabels = hold.selection.seatIds.slice();
        const ticketLines = show.ticketTypes
          .filter((ticket) => (hold.selection.quantities[ticket.id] ?? 0) > 0)
          .map((ticket) => ({ name: ticket.name, quantity: hold.selection.quantities[ticket.id] ?? 0, unitPrice: ticket.price }));
        const ticketCount = seatLabels.length + ticketLines.reduce((sum, line) => sum + line.quantity, 0);
        const tickets: TicketRecord[] = Array.from({ length: ticketCount }, (_, index) => {
          const seatLabel = seatLabels[index];
          const category = ticketLines.find((line) => line.quantity > index)?.name;
          return {
            id: newId("ticket"), qrToken: crypto.randomUUID(), label: seatLabel ? `Seat ${seatLabel}` : `${category ?? "General"} · ${index + 1}`,
            status: "preview",
          };
        });
        const booking: BookingRecord = {
          id: newId("booking"), reference: `TQ-DEMO-${Date.now().toString(36).toUpperCase()}`,
          userId: session.id, showId: show.id, eventId: event.id, eventTitle: event.title, eventImage: event.imageUrl,
          venueName: venue.name, venueAddress: venue.address, city: venue.city, showDate: show.date, showTime: show.startTime,
          format: show.format, seatLabels, ticketLines, price: hold.price, status: "demo", paymentStatus: "not_connected",
          tickets, createdAt: new Date().toISOString(), demo: true,
        };
        hold.status = "CONVERTED";
        state.bookings.unshift(booking);
        return booking;
      }),
    },
    payments: {
      createOrder: async () => {
        throw new TiqoraApiError("Razorpay credentials and the payment service are not connected in demo mode.");
      },
      verify: async () => {
        throw new TiqoraApiError("Demo bookings do not process or verify payments.");
      },
    },
    admin: {
      dashboard: async () => dashboardSummary(readDemoState()),
      events: async () => readDemoState().events,
      saveEvent: async (input) => mutate((state) => {
        const next: EventListing = {
          id: input.id ?? newId("event"), title: input.title, category: input.category,
          categoryLabel: input.categoryLabel ?? input.category, imageUrl: input.imageUrl ?? "/images/city-colors.png",
          city: input.city, venueNames: input.venueNames ?? [], rating: input.rating ?? null,
          language: input.language ?? "All languages", durationMinutes: input.durationMinutes ?? null,
          description: input.description ?? "A new Tiqora experience.", startsOn: input.startsOn ?? "2026-12-26",
          priceFrom: input.priceFrom ?? 500, format: input.format ?? "Live event", artists: input.artists ?? [],
          featured: input.featured ?? false, status: input.status ?? "draft",
        };
        const existing = state.events.findIndex((event) => event.id === next.id);
        if (existing >= 0) state.events[existing] = next;
        else state.events.unshift(next);
        return next;
      }),
      venues: async () => readDemoState().venues,
      saveVenue: async (input) => mutate((state) => {
        const next: Venue = {
          id: input.id ?? newId("venue"), name: input.name, city: input.city, address: input.address ?? "Address to be confirmed",
          kind: input.kind ?? "Event venue", timezone: input.timezone ?? "Asia/Kolkata", capacity: input.capacity ?? 300, active: input.active ?? true,
        };
        const existing = state.venues.findIndex((venue) => venue.id === next.id);
        if (existing >= 0) state.venues[existing] = next;
        else state.venues.unshift(next);
        return next;
      }),
      shows: async () => readDemoState().shows,
      saveShow: async (input) => mutate((state) => {
        const show: Show = {
          id: input.id ?? newId("show"), eventId: input.eventId, venueId: input.venueId,
          date: input.date, startTime: input.startTime, endTime: input.endTime ?? input.startTime,
          format: input.format ?? "Live event", inventoryModel: input.inventoryModel ?? "general",
          seatMap: input.seatMap ?? [], ticketTypes: input.ticketTypes ?? [{ id: "general", name: "General", description: "General admission", price: 500, totalQuantity: 200, soldQuantity: 0, heldQuantity: 0, perCustomerLimit: 6 }],
          status: input.status ?? "draft",
        };
        const existing = state.shows.findIndex((item) => item.id === show.id);
        if (existing >= 0) state.shows[existing] = show;
        else state.shows.unshift(show);
        return show;
      }),
      bookings: async (filters) => filterListings(readDemoState().bookings.map((booking) => ({ ...booking, city: booking.city, title: booking.eventTitle, status: booking.status })), filters),
      reports: async () => dashboardSummary(readDemoState()),
    },
  };
}

export function createTiqoraApi(): TiqoraApi {
  return DEMO_MODE ? makeDemoApi() : makeHttpApi();
}

export function getDemoOtp(): string | null {
  return DEMO_MODE ? DEMO_OTP : null;
}

export const demoModeEnabled = DEMO_MODE;

export function unavailablePromoMessage(): string {
  return "Promo validation is not part of the supplied FastAPI contract yet. This code is available in demo mode only.";
}

export function emptyDemoPrice(): PriceBreakdown {
  return { subtotal: 0, convenienceFee: 0, gst: 0, discount: 0, total: 0 };
}

export function emptyDemoSelection(): HoldRequest["selection"] {
  return emptySelection();
}