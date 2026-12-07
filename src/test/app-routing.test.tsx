import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it.each([
    "/",
    "/explore",
    "/movies",
    "/shows",
    "/events",
    "/concerts",
    "/events/after-the-rain",
    "/shows/show-rain-1900/select",
    "/checkout/hold-123",
    "/bookings",
    "/bookings/booking-123",
    "/user",
    "/admin",
    "/admin/venues",
    "/admin/events",
    "/admin/shows",
    "/admin/bookings",
    "/admin/reports",
    "/about",
    "/contact",
    "/help",
    "/terms",
    "/privacy",
  ])("matches %s instead of falling back to not found", (path) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes(path);
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
