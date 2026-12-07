export type ListingCategory = "movies" | "shows" | "events" | "concerts";
export type InventoryModel = "assigned" | "general";
export type SeatStatus = "AVAILABLE" | "HELD" | "BOOKED";
export type AccountRole = "CUSTOMER" | "ADMIN" | "SUPER_ADMIN";

export interface EventListing {
  id: string;
  title: string;
  category: ListingCategory;
  categoryLabel: string;
  imageUrl: string;
  city: string;
  venueNames: string[];
  rating: number | null;
  language: string;
  durationMinutes: number | null;
  description: string;
  startsOn: string;
  priceFrom: number;
  format: string;
  artists: string[];
  featured: boolean;
  status: "published" | "draft" | "archived";
}

export interface Venue {
  id: string;
  name: string;
  city: string;
  address: string;
  kind: string;
  timezone: string;
  capacity: number;
  active: boolean;
}

export interface Seat {
  id: string;
  row: string;
  number: number;
  section: string;
  price: number;
  status: SeatStatus;
}

export interface TicketType {
  id: string;
  name: string;
  description: string;
  price: number;
  totalQuantity: number;
  soldQuantity: number;
  heldQuantity: number;
  perCustomerLimit: number;
}

export interface Show {
  id: string;
  eventId: string;
  venueId: string;
  date: string;
  startTime: string;
  endTime: string;
  format: string;
  inventoryModel: InventoryModel;
  seatMap: Seat[];
  ticketTypes: TicketType[];
  status: "published" | "draft" | "completed";
}

export interface PriceBreakdown {
  subtotal: number;
  convenienceFee: number;
  gst: number;
  discount: number;
  total: number;
}

export interface HoldSelection {
  seatIds: string[];
  quantities: Record<string, number>;
}

export interface InventoryHold {
  id: string;
  showId: string;
  eventId: string;
  venueId: string;
  selection: HoldSelection;
  status: "ACTIVE" | "EXPIRED" | "RELEASED" | "CONVERTED";
  expiresAt: string;
  price: PriceBreakdown;
}

export interface UserProfile {
  id: string;
  displayName: string;
  email: string;
  phone: string;
  avatarUrl: string;
  role: AccountRole;
}

export interface TicketRecord {
  id: string;
  qrToken: string;
  label: string;
  status: "valid" | "cancelled" | "used";
}

export interface BookingRecord {
  id: string;
  reference: string;
  userId: string;
  showId: string;
  eventId: string;
  eventTitle: string;
  eventImage: string;
  venueName: string;
  venueAddress: string;
  city: string;
  showDate: string;
  showTime: string;
  format: string;
  seatLabels: string[];
  ticketLines: Array<{ name: string; quantity: number; unitPrice: number }>;
  price: PriceBreakdown;
  status: "confirmed" | "cancelled" | "completed" | "refunded";
  paymentStatus: "pending" | "paid" | "failed" | "refunded";
  tickets: TicketRecord[];
  createdAt: string;
}

export interface DashboardSummary {
  events: number;
  shows: number;
  ticketsSold: number;
  bookings: number;
  revenue: number;
  occupancy: number;
}

export interface AdminFilters {
  search?: string;
  city?: string;
  status?: string;
}

export interface HoldRequest {
  showId: string;
  selection: HoldSelection;
}

export interface RegistrationInput {
  email: string;
  password: string;
}

export type RegisterResult =
  | { status: "authenticated"; user: UserProfile }
  | { status: "confirmation_required"; email: string; message: string };

export interface StripeCheckoutSession {
  sessionId: string;
  checkoutUrl: string;
  publishableKey: string;
  amount: number;
  currency: string;
  bookingId: string;
}

export interface TiqoraApi {
  readonly mode: "live";
  events: {
    list: (filters?: AdminFilters & { category?: string }) => Promise<EventListing[]>;
    get: (eventId: string) => Promise<EventListing>;
    shows: (eventId: string) => Promise<Show[]>;
  };
  venues: {
    list: (filters?: AdminFilters) => Promise<Venue[]>;
    get: (venueId: string) => Promise<Venue>;
  };
  shows: {
    get: (showId: string) => Promise<Show>;
    seats: (showId: string) => Promise<Seat[]>;
    ticketTypes: (showId: string) => Promise<TicketType[]>;
  };
  holds: {
    create: (input: HoldRequest) => Promise<InventoryHold>;
    get: (holdId: string) => Promise<InventoryHold>;
    release: (holdId: string) => Promise<void>;
  };
  auth: {
    setAccessToken: (token: string | null) => void;
    currentUser: () => Promise<UserProfile | null>;
    login: (email: string, password: string) => Promise<UserProfile>;
    register: (input: RegistrationInput) => Promise<RegisterResult>;
    logout: () => Promise<void>;
  };
  adminAuth: {
    setAccessToken: (token: string | null) => void;
    currentUser: () => Promise<UserProfile | null>;
    login: (email: string, password: string) => Promise<UserProfile>;
    register: (input: RegistrationInput) => Promise<UserProfile>;
    logout: () => Promise<void>;
  };
  bookings: {
    list: () => Promise<BookingRecord[]>;
    get: (bookingId: string) => Promise<BookingRecord>;
    cancel: (bookingId: string) => Promise<BookingRecord>;
  };
  payments: {
    createSession: (holdId: string) => Promise<StripeCheckoutSession>;
    verify: (input: { bookingId: string; sessionId: string }) => Promise<BookingRecord>;
  };
  admin: {
    dashboard: (filters?: AdminFilters) => Promise<DashboardSummary>;
    events: () => Promise<EventListing[]>;
    saveEvent: (
      event: Partial<EventListing> & Pick<EventListing, "title" | "category" | "city">,
    ) => Promise<EventListing>;
    venues: () => Promise<Venue[]>;
    saveVenue: (venue: Partial<Venue> & Pick<Venue, "name" | "city">) => Promise<Venue>;
    shows: () => Promise<Show[]>;
    saveShow: (
      show: Partial<Show> & Pick<Show, "eventId" | "venueId" | "date" | "startTime">,
    ) => Promise<Show>;
    bookings: (filters?: AdminFilters) => Promise<BookingRecord[]>;
    cancelBooking: (bookingId: string) => Promise<BookingRecord>;
    reports: (filters?: AdminFilters) => Promise<DashboardSummary>;
  };
}
