import { describe, expect, it } from "vitest";
import { calculateBookingPrice, getAvailableQuantity } from "@/lib/tiqora/booking-math";
import type { Show } from "@/lib/tiqora/types";

const sampleShow: Show = {
  id: "show-1",
  eventId: "event-1",
  venueId: "venue-1",
  date: "2026-12-20",
  startTime: "19:00",
  endTime: "21:30",
  format: "2D",
  inventoryModel: "assigned",
  seatMap: [
    { id: "A1", row: "A", number: 1, section: "Classic", price: 22, status: "AVAILABLE" },
    { id: "A2", row: "A", number: 2, section: "Classic", price: 22, status: "AVAILABLE" },
  ],
  ticketTypes: [],
  status: "published",
};

describe("Tiqora booking math", () => {
  it("computes remaining general admission quantity using total - sold - held", () => {
    expect(getAvailableQuantity(100, 25, 10)).toBe(65);
    expect(getAvailableQuantity(10, 8, 5)).toBe(0);
  });

  it("calculates USD convenience fee and 10% tax on fee", () => {
    const price = calculateBookingPrice(sampleShow, {
      seatIds: ["A1", "A2"],
      quantities: {},
    });

    expect(price.subtotal).toBe(44);
    expect(price.convenienceFee).toBe(6);
    expect(price.gst).toBe(1);
    expect(price.total).toBe(51);
  });
});
