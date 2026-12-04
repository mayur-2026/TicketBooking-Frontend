import type { HoldSelection, PriceBreakdown, Show, TicketType } from "./types";

export const HOLD_DURATION_MS = 10 * 60 * 1000;

export function getAvailableQuantity(total: number, sold: number, activeHeld: number): number {
  return Math.max(0, total - sold - activeHeld);
}

export function getHoldExpiry(nowMs: number): string {
  return new Date(nowMs + HOLD_DURATION_MS).toISOString();
}

export function getRemainingHoldMs(expiresAt: string, nowMs: number): number {
  const expiryMs = Date.parse(expiresAt);
  if (!Number.isFinite(expiryMs)) return 0;
  return Math.max(0, expiryMs - nowMs);
}

export function selectionCount(selection: HoldSelection): number {
  return selection.seatIds.length + Object.values(selection.quantities).reduce((sum, quantity) => sum + quantity, 0);
}

export function calculateDemoPrice(show: Show, selection: HoldSelection): PriceBreakdown {
  const seatTotal = show.seatMap
    .filter((seat) => selection.seatIds.includes(seat.id))
    .reduce((sum, seat) => sum + seat.price, 0);
  const ticketTotal = show.ticketTypes.reduce((sum, ticket) => sum + ticket.price * (selection.quantities[ticket.id] ?? 0), 0);
  const subtotal = seatTotal + ticketTotal;
  const convenienceFee = selectionCount(selection) * 25;
  const gst = Math.round(convenienceFee * 0.18);
  return { subtotal, convenienceFee, gst, discount: 0, total: subtotal + convenienceFee + gst };
}

export function ticketAvailability(ticket: TicketType): number {
  return getAvailableQuantity(ticket.totalQuantity, ticket.soldQuantity, ticket.heldQuantity);
}