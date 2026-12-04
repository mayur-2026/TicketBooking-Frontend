import type { EventListing, Seat, Show, TicketType, Venue } from "./types";

export const cities = ["Mumbai", "Pune", "Delhi", "Bengaluru", "Hyderabad", "Chennai", "Goa"];

export const venues: Venue[] = [
  { id: "venue-northstar", name: "Northstar Cinemas · BKC", city: "Mumbai", address: "Jio World Drive, Bandra East", kind: "Cinema", timezone: "Asia/Kolkata", capacity: 220, active: true },
  { id: "venue-sharda", name: "Rang Sharda Auditorium", city: "Mumbai", address: "Bandra Reclamation, Bandra West", kind: "Theatre", timezone: "Asia/Kolkata", capacity: 380, active: true },
  { id: "venue-garden", name: "Jio World Garden", city: "Mumbai", address: "BKC, Bandra East", kind: "Open-air venue", timezone: "Asia/Kolkata", capacity: 1800, active: true },
  { id: "venue-rooftop", name: "The Rooftop Room", city: "Mumbai", address: "Lower Parel, Mumbai", kind: "Live music venue", timezone: "Asia/Kolkata", capacity: 260, active: true },
  { id: "venue-pune", name: "Mahalaxmi Lawns", city: "Pune", address: "Koregaon Park Annexe, Pune", kind: "Festival grounds", timezone: "Asia/Kolkata", capacity: 2400, active: true },
  { id: "venue-bengaluru", name: "Lalbagh Glass House", city: "Bengaluru", address: "Mavalli, Bengaluru", kind: "Event venue", timezone: "Asia/Kolkata", capacity: 950, active: true },
];

export const events: EventListing[] = [
  {
    id: "after-the-rain", title: "After the Rain", category: "movies", categoryLabel: "Movie", imageUrl: "/images/after-the-rain.png", city: "Mumbai", venueNames: ["Northstar Cinemas · BKC"], rating: 8.6, language: "Hindi", durationMinutes: 132, description: "Two strangers cross paths through a monsoon city, discovering that some goodbyes are only another way home.", startsOn: "2026-12-05", priceFrom: 220, format: "2D · IMAX", artists: ["Anaya Mehta", "Kabir Rao"], featured: true, status: "published",
  },
  {
    id: "raag-echoes", title: "Raag Echoes — Live", category: "concerts", categoryLabel: "Concert", imageUrl: "/images/raag-echoes.png", city: "Mumbai", venueNames: ["Jio World Garden", "Lalbagh Glass House"], rating: 9.2, language: "Hindi · Instrumental", durationMinutes: 150, description: "An open-air evening where the pulse of the city meets the timeless warmth of Indian classical music.", startsOn: "2026-12-06", priceFrom: 800, format: "Live · Open air", artists: ["Mira Sen", "The Echo Collective"], featured: true, status: "published",
  },
  {
    id: "the-last-bus", title: "The Last Bus Home", category: "shows", categoryLabel: "Theatre", imageUrl: "/images/last-bus-theatre.png", city: "Mumbai", venueNames: ["Rang Sharda Auditorium"], rating: 8.9, language: "Hindi · English", durationMinutes: 115, description: "A late-night bus, a city that will not sleep, and four lives that were never meant to meet.", startsOn: "2026-12-05", priceFrom: 650, format: "Live theatre", artists: ["Rhea Kapoor", "Aarav Kulkarni"], featured: true, status: "published",
  },
  {
    id: "rooftop-jazz", title: "Blue Hour: Rooftop Jazz", category: "concerts", categoryLabel: "Live music", imageUrl: "/images/rooftop-jazz.png", city: "Mumbai", venueNames: ["The Rooftop Room"], rating: 8.7, language: "Instrumental", durationMinutes: 105, description: "A small-room jazz set above the city, with a live trio, candlelight and one long golden hour.", startsOn: "2026-12-07", priceFrom: 950, format: "Intimate set", artists: ["The Blue Hour Trio"], featured: false, status: "published",
  },
  {
    id: "city-of-colors", title: "City of Colors Festival", category: "events", categoryLabel: "Festival", imageUrl: "/images/city-colors.png", city: "Pune", venueNames: ["Mahalaxmi Lawns"], rating: 9.0, language: "All ages", durationMinutes: 360, description: "A sunlit weekend of independent art, local food, live sets and the people who make a city feel like home.", startsOn: "2026-12-12", priceFrom: 500, format: "Day festival", artists: ["Independent artists & makers"], featured: true, status: "published",
  },
  {
    id: "afterglow", title: "Afterglow: The City Sessions", category: "concerts", categoryLabel: "Concert", imageUrl: "/images/tiqora-live-hero.png", city: "Bengaluru", venueNames: ["Lalbagh Glass House"], rating: 8.8, language: "Hindi · English", durationMinutes: 180, description: "A one-night-only collaboration of independent voices, close to the crowd and under the open sky.", startsOn: "2026-12-19", priceFrom: 1200, format: "Open-air concert", artists: ["Nikhil D'Souza", "Mira Sen"], featured: false, status: "published",
  },
];

function makeSeats(section: string, price: number, rows: string[], seatsPerRow: number): Seat[] {
  return rows.flatMap((row, rowIndex) =>
    Array.from({ length: seatsPerRow }, (_, seatIndex) => {
      const number = seatIndex + 1;
      const status = (rowIndex === 0 && number === 1) || (rowIndex === 2 && number === 7) ? "BOOKED" : "AVAILABLE";
      return { id: `${row}${number}`, row, number, section, price, status } satisfies Seat;
    }),
  );
}

function ticketType(id: string, name: string, description: string, price: number, totalQuantity: number, soldQuantity: number, perCustomerLimit = 6): TicketType {
  return { id, name, description, price, totalQuantity, soldQuantity, heldQuantity: 0, perCustomerLimit };
}

export const shows: Show[] = [
  { id: "show-rain-1900", eventId: "after-the-rain", venueId: "venue-northstar", date: "2026-12-05", startTime: "19:00", endTime: "21:12", format: "IMAX · Hindi", inventoryModel: "assigned", seatMap: makeSeats("Club", 320, ["A", "B", "C", "D", "E"], 10).map((seat) => ({ ...seat, price: seat.row <= "B" ? 420 : 320 })), ticketTypes: [], status: "published" },
  { id: "show-rain-2130", eventId: "after-the-rain", venueId: "venue-northstar", date: "2026-12-05", startTime: "21:30", endTime: "23:42", format: "2D · Hindi", inventoryModel: "assigned", seatMap: makeSeats("Classic", 220, ["A", "B", "C", "D", "E"], 10), ticketTypes: [], status: "published" },
  { id: "show-rain-sun", eventId: "after-the-rain", venueId: "venue-northstar", date: "2026-12-06", startTime: "18:30", endTime: "20:42", format: "2D · Hindi", inventoryModel: "assigned", seatMap: makeSeats("Classic", 220, ["A", "B", "C", "D", "E"], 10), ticketTypes: [], status: "published" },
  { id: "show-raag-mumbai", eventId: "raag-echoes", venueId: "venue-garden", date: "2026-12-06", startTime: "19:30", endTime: "22:00", format: "Live · Open air", inventoryModel: "general", seatMap: [], ticketTypes: [ticketType("vip", "VIP", "Front-stage access and lounge entry", 2500, 120, 26), ticketType("premium", "Premium", "Closer view with dedicated entry", 1500, 360, 98), ticketType("general", "General", "Open-air standing admission", 800, 900, 402)], status: "published" },
  { id: "show-raag-bengaluru", eventId: "raag-echoes", venueId: "venue-bengaluru", date: "2026-12-20", startTime: "19:00", endTime: "21:30", format: "Live · Open air", inventoryModel: "general", seatMap: [], ticketTypes: [ticketType("vip", "VIP", "Front-stage access and lounge entry", 2200, 100, 15), ticketType("premium", "Premium", "Reserved viewing area", 1400, 280, 62), ticketType("general", "General", "Open-air admission", 750, 700, 190)], status: "published" },
  { id: "show-bus-1830", eventId: "the-last-bus", venueId: "venue-sharda", date: "2026-12-05", startTime: "18:30", endTime: "20:25", format: "Hindi · English surtitles", inventoryModel: "assigned", seatMap: makeSeats("Orchestra", 650, ["A", "B", "C", "D", "E", "F"], 12).map((seat) => ({ ...seat, price: seat.row <= "B" ? 950 : seat.row <= "D" ? 750 : 650 })), ticketTypes: [], status: "published" },
  { id: "show-bus-2100", eventId: "the-last-bus", venueId: "venue-sharda", date: "2026-12-06", startTime: "21:00", endTime: "22:55", format: "Hindi · English surtitles", inventoryModel: "assigned", seatMap: makeSeats("Orchestra", 650, ["A", "B", "C", "D", "E", "F"], 12), ticketTypes: [], status: "published" },
  { id: "show-jazz-2000", eventId: "rooftop-jazz", venueId: "venue-rooftop", date: "2026-12-07", startTime: "20:00", endTime: "21:45", format: "Live trio", inventoryModel: "general", seatMap: [], ticketTypes: [ticketType("entry", "Entry", "Standing room · one drink included", 950, 100, 27, 4), ticketType("table", "Table for two", "Reserved two-person table", 2600, 30, 8, 2)], status: "published" },
  { id: "show-colors-1200", eventId: "city-of-colors", venueId: "venue-pune", date: "2026-12-12", startTime: "12:00", endTime: "18:00", format: "Day festival · All ages", inventoryModel: "general", seatMap: [], ticketTypes: [ticketType("early", "Early entry", "Access before 1 PM", 500, 300, 82), ticketType("day", "Day pass", "Full festival access", 850, 1200, 430), ticketType("family", "Family of four", "Four day passes", 2800, 150, 43, 1)], status: "published" },
  { id: "show-afterglow-1900", eventId: "afterglow", venueId: "venue-bengaluru", date: "2026-12-19", startTime: "19:00", endTime: "22:00", format: "Open-air concert", inventoryModel: "general", seatMap: [], ticketTypes: [ticketType("front", "Front stage", "Priority standing access", 2200, 200, 39), ticketType("lawn", "Lawn", "Open-air lawn admission", 1200, 750, 220)], status: "published" },
];

export function getEvent(eventId: string): EventListing | undefined {
  return events.find((event) => event.id === eventId);
}

export function getShow(showId: string): Show | undefined {
  return shows.find((show) => show.id === showId);
}

export function getVenue(venueId: string): Venue | undefined {
  return venues.find((venue) => venue.id === venueId);
}