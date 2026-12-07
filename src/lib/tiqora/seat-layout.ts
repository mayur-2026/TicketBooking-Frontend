import type { Seat } from "./types";

export interface SeatSectionTier {
  name: string;
  price: number;
  rowCount: number;
}

export interface VenueSeatLayoutTemplate {
  venueId: string;
  screenName: string;
  rowsCount: number;
  seatsPerRow: number;
  tiers: SeatSectionTier[];
  blockedSeatIds: string[];
}

const LAYOUT_STORAGE_KEY = "tiqora-venue-layouts-v1";

export function defaultLayoutTemplate(venueId: string): VenueSeatLayoutTemplate {
  return {
    venueId,
    screenName: "Screen 1",
    rowsCount: 6,
    seatsPerRow: 12,
    tiers: [
      { name: "Recliner", price: 32, rowCount: 2 },
      { name: "Classic", price: 18, rowCount: 4 },
    ],
    blockedSeatIds: [],
  };
}

export function buildSeatsFromTemplate(template: VenueSeatLayoutTemplate): Seat[] {
  const seats: Seat[] = [];
  const totalRows = Math.min(20, Math.max(1, template.rowsCount));
  const seatsPerRow = Math.min(24, Math.max(1, template.seatsPerRow));
  const blocked = new Set(template.blockedSeatIds);

  let rowPointer = 0;
  const rowLabels = Array.from({ length: totalRows }, (_, i) => String.fromCharCode(65 + i));

  for (const tier of template.tiers) {
    for (let r = 0; r < tier.rowCount && rowPointer < totalRows; r += 1) {
      const rowLabel = rowLabels[rowPointer] ?? `R${rowPointer + 1}`;
      for (let num = 1; num <= seatsPerRow; num += 1) {
        const id = `${rowLabel}${num}`;
        if (!blocked.has(id)) {
          seats.push({
            id,
            row: rowLabel,
            number: num,
            section: tier.name,
            price: tier.price,
            status: "AVAILABLE",
          });
        }
      }
      rowPointer += 1;
    }
  }

  // Fill any remaining rows with the last tier or default Classic
  const fallbackTier = template.tiers[template.tiers.length - 1] ?? {
    name: "Classic",
    price: 18,
    rowCount: 1,
  };
  while (rowPointer < totalRows) {
    const rowLabel = rowLabels[rowPointer] ?? `R${rowPointer + 1}`;
    for (let num = 1; num <= seatsPerRow; num += 1) {
      const id = `${rowLabel}${num}`;
      if (!blocked.has(id)) {
        seats.push({
          id,
          row: rowLabel,
          number: num,
          section: fallbackTier.name,
          price: fallbackTier.price,
          status: "AVAILABLE",
        });
      }
    }
    rowPointer += 1;
  }

  return seats;
}

export function loadVenueLayoutTemplate(venueId: string): VenueSeatLayoutTemplate {
  if (typeof window === "undefined") return defaultLayoutTemplate(venueId);
  try {
    const raw = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (!raw) return defaultLayoutTemplate(venueId);
    const map = JSON.parse(raw) as Record<string, VenueSeatLayoutTemplate>;
    return map[venueId] ?? defaultLayoutTemplate(venueId);
  } catch {
    return defaultLayoutTemplate(venueId);
  }
}

export function saveVenueLayoutTemplate(template: VenueSeatLayoutTemplate): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, VenueSeatLayoutTemplate>) : {};
    map[template.venueId] = template;
    window.localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota issues
  }
}
