import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Info,
  Languages,
  MapPin,
  Sparkles,
  Star,
  Ticket,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ticketAvailability } from "@/lib/tiqora/booking-math";
import type { Show, Venue } from "@/lib/tiqora/types";
import { useTiqora } from "@/lib/tiqora/use-tiqora";

export const Route = createFileRoute("/events/$eventId")({
  head: () => ({
    meta: [
      { title: "Event Details & Showtimes — Tiqora" },
      {
        name: "description",
        content: "View dates, venues, formats, ticket prices, and showtimes on Tiqora.",
      },
    ],
  }),
  component: EventDetailPage,
});

function summarizeShowAvailability(show: Show): { available: number; minPrice: number } {
  if (show.inventoryModel === "assigned") {
    const availableSeats = show.seatMap.filter((s) => s.status === "AVAILABLE");
    const prices = show.seatMap.map((s) => s.price);
    return {
      available: availableSeats.length,
      minPrice: prices.length > 0 ? Math.min(...prices) : 0,
    };
  }
  const available = show.ticketTypes.reduce((sum, t) => sum + ticketAvailability(t), 0);
  const prices = show.ticketTypes.map((t) => t.price);
  return {
    available,
    minPrice: prices.length > 0 ? Math.min(...prices) : 0,
  };
}

function EventDetailPage() {
  const { eventId } = Route.useParams();
  const { api } = useTiqora();

  const eventQuery = useQuery({
    queryKey: ["event-detail", api.mode, eventId],
    queryFn: () => api.events.get(eventId),
  });

  const showsQuery = useQuery({
    queryKey: ["event-shows", api.mode, eventId],
    queryFn: () => api.events.shows(eventId),
  });

  const venuesQuery = useQuery({
    queryKey: ["all-venues", api.mode],
    queryFn: () => api.venues.list(),
  });

  const event = eventQuery.data;
  const shows = useMemo(() => showsQuery.data ?? [], [showsQuery.data]);
  const venueMap = useMemo(() => {
    const map = new Map<string, Venue>();
    (venuesQuery.data ?? []).forEach((v) => map.set(v.id, v));
    return map;
  }, [venuesQuery.data]);

  const availableDates = useMemo(
    () => Array.from(new Set(shows.map((s) => s.date))).sort(),
    [shows],
  );
  const availableFormats = useMemo(
    () => Array.from(new Set(shows.map((s) => s.format))).sort(),
    [shows],
  );

  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedFormat, setSelectedFormat] = useState<string>("all");
  const [selectedShowId, setSelectedShowId] = useState<string>("");

  useEffect(() => {
    if (availableDates.length > 0 && !availableDates.includes(selectedDate)) {
      setSelectedDate(availableDates[0] ?? "");
    }
  }, [availableDates, selectedDate]);

  const matchingShows = useMemo(
    () =>
      shows.filter(
        (s) =>
          (!selectedDate || s.date === selectedDate) &&
          (selectedFormat === "all" || s.format === selectedFormat),
      ),
    [shows, selectedDate, selectedFormat],
  );

  useEffect(() => {
    if (matchingShows.length === 0) {
      setSelectedShowId("");
      return;
    }
    if (!matchingShows.some((s) => s.id === selectedShowId)) {
      setSelectedShowId(matchingShows[0]?.id ?? "");
    }
  }, [matchingShows, selectedShowId]);

  const selectedShow = useMemo(
    () => matchingShows.find((s) => s.id === selectedShowId) ?? matchingShows[0] ?? null,
    [matchingShows, selectedShowId],
  );

  const showsByVenue = useMemo(() => {
    const groups = new Map<string, Show[]>();
    matchingShows.forEach((show) => {
      const existing = groups.get(show.venueId) ?? [];
      existing.push(show);
      groups.set(show.venueId, existing);
    });
    return Array.from(groups.entries());
  }, [matchingShows]);

  if (eventQuery.isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-80 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  if (eventQuery.isError || !event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <Card>
          <CardContent className="space-y-4 py-12">
            <h1 className="text-2xl font-bold">Event not found</h1>
            <p className="text-sm text-muted-foreground">
              This movie, show, or event is unavailable or may have been removed.
            </p>
            <Button asChild>
              <Link to="/explore">Browse All Listings</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const selectedVenue = selectedShow ? venueMap.get(selectedShow.venueId) : undefined;

  const assignedSectionSummary =
    selectedShow && selectedShow.inventoryModel === "assigned"
      ? Array.from(
          selectedShow.seatMap
            .reduce((acc, seat) => {
              const key = `${seat.section}-${seat.price}`;
              const prev = acc.get(key) ?? {
                section: seat.section,
                price: seat.price,
                available: 0,
                total: 0,
              };
              prev.total += 1;
              if (seat.status === "AVAILABLE") prev.available += 1;
              acc.set(key, prev);
              return acc;
            }, new Map<string, { section: string; price: number; available: number; total: number }>())
            .values(),
        )
      : [];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1.5 text-muted-foreground">
          <Link to="/explore">
            <ArrowLeft className="h-4 w-4" />
            Back to listings
          </Link>
        </Button>
      </div>

      {/* Hero / Banner */}
      <section className="overflow-hidden rounded-2xl border bg-slate-950 text-white shadow-md">
        <div className="grid md:grid-cols-12">
          <div className="relative min-h-[260px] md:col-span-5">
            <img src={event.imageUrl} alt={event.title} className="h-full w-full object-cover" />
          </div>
          <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 md:col-span-7">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{event.categoryLabel}</Badge>
                <Badge variant="outline" className="border-white/25 text-white">
                  {event.format}
                </Badge>
                {event.rating !== null && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {event.rating.toFixed(1)} / 10
                  </span>
                )}
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">{event.title}</h1>
              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                {event.description}
              </p>

              <div className="grid gap-2.5 pt-1 text-xs text-slate-300 sm:grid-cols-2 sm:text-sm">
                <div className="flex items-center gap-2">
                  <Languages className="h-4 w-4 text-primary" />
                  <span>{event.language}</span>
                </div>
                {event.durationMinutes !== null && (
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary" />
                    <span>{event.durationMinutes} mins</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-primary" />
                  <span>
                    {event.venueNames.join(", ") || event.city} · {event.city}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" />
                  <span>Starts {event.startsOn}</span>
                </div>
              </div>

              {event.artists.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                    <Users className="h-3.5 w-3.5" />
                    Featuring:
                  </span>
                  {event.artists.map((artist) => (
                    <Badge key={artist} variant="secondary" className="bg-white/10 text-white">
                      {artist}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
              <div>
                <div className="text-xs text-slate-400">Tickets starting from</div>
                <div className="text-2xl font-bold">${event.priceFrom.toLocaleString("en-US")}</div>
              </div>
              {selectedShow && (
                <Button asChild size="lg" className="gap-2">
                  <Link to="/shows/$showId/select" params={{ showId: selectedShow.id }}>
                    <Ticket className="h-4 w-4" />
                    Book Tickets
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Showtimes & Pricing Selector */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <Card>
            <CardHeader>
              <CardTitle>Choose Date, Format &amp; Showtime</CardTitle>
              <CardDescription>
                Select your preferred venue and timing to view available seats or ticket passes.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {showsQuery.isLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : shows.length === 0 ? (
                <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                  No published shows are currently scheduled for this listing.
                </div>
              ) : (
                <>
                  {/* Dates */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Available Dates
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {availableDates.map((d) => (
                        <Button
                          key={d}
                          type="button"
                          size="sm"
                          variant={selectedDate === d ? "default" : "outline"}
                          onClick={() => setSelectedDate(d)}
                        >
                          {d}
                        </Button>
                      ))}
                    </div>
                  </div>

                  {/* Formats */}
                  {availableFormats.length > 1 && (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Format
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant={selectedFormat === "all" ? "default" : "outline"}
                          onClick={() => setSelectedFormat("all")}
                        >
                          All Formats
                        </Button>
                        {availableFormats.map((fmt) => (
                          <Button
                            key={fmt}
                            type="button"
                            size="sm"
                            variant={selectedFormat === fmt ? "default" : "outline"}
                            onClick={() => setSelectedFormat(fmt)}
                          >
                            {fmt}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Venues + Showtimes */}
                  <div className="space-y-3">
                    <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Venues &amp; Showtimes
                    </div>
                    {showsByVenue.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        No showtimes match the selected date and format.
                      </p>
                    ) : (
                      showsByVenue.map(([venueId, venueShows]) => {
                        const venue = venueMap.get(venueId);
                        return (
                          <div key={venueId} className="rounded-xl border p-4 space-y-3">
                            <div>
                              <div className="font-semibold">
                                {venue?.name ?? "Venue details loading"}
                              </div>
                              {venue && (
                                <div className="text-xs text-muted-foreground">
                                  {venue.address}, {venue.city} · {venue.kind}
                                </div>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-2.5">
                              {venueShows.map((show) => {
                                const summary = summarizeShowAvailability(show);
                                const isSelected = selectedShow?.id === show.id;
                                return (
                                  <button
                                    key={show.id}
                                    type="button"
                                    onClick={() => setSelectedShowId(show.id)}
                                    className={`rounded-lg border px-3.5 py-2 text-left transition-all cursor-pointer ${
                                      isSelected
                                        ? "border-primary bg-primary/10 ring-1 ring-primary"
                                        : "hover:border-primary/50 hover:bg-secondary/50"
                                    }`}
                                  >
                                    <div className="text-sm font-bold">{show.startTime}</div>
                                    <div className="text-[11px] text-muted-foreground">
                                      {show.format}
                                    </div>
                                    <div className="mt-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                      {summary.available} left · ${summary.minPrice}+
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Selected Show Summary + Terms */}
        <div className="space-y-5 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 text-primary" />
                Ticket Categories &amp; Prices
              </CardTitle>
              <CardDescription>
                {selectedShow
                  ? `${selectedShow.date} · ${selectedShow.startTime} (${selectedShow.format})`
                  : "Pick a showtime to view categories"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {selectedShow ? (
                <>
                  {selectedShow.inventoryModel === "assigned" ? (
                    <div className="space-y-2">
                      {assignedSectionSummary.map((row) => (
                        <div
                          key={`${row.section}-${row.price}`}
                          className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
                        >
                          <div>
                            <div className="font-semibold">{row.section}</div>
                            <div className="text-xs text-muted-foreground">
                              {row.available} of {row.total} seats available
                            </div>
                          </div>
                          <div className="font-bold">${row.price}</div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {selectedShow.ticketTypes.map((ticket) => {
                        const left = ticketAvailability(ticket);
                        return (
                          <div
                            key={ticket.id}
                            className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm"
                          >
                            <div>
                              <div className="font-semibold">{ticket.name}</div>
                              <div className="text-xs text-muted-foreground">
                                {ticket.description} · {left} left
                              </div>
                            </div>
                            <div className="shrink-0 font-bold">
                              ${ticket.price.toLocaleString("en-US")}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {selectedVenue && (
                    <div className="rounded-lg bg-secondary/50 p-3 text-xs text-muted-foreground">
                      <strong className="text-foreground">{selectedVenue.name}</strong>
                      <div>{selectedVenue.address}</div>
                    </div>
                  )}

                  <Button asChild className="w-full gap-2" size="lg">
                    <Link to="/shows/$showId/select" params={{ showId: selectedShow.id }}>
                      <Ticket className="h-4 w-4" />
                      {selectedShow.inventoryModel === "assigned"
                        ? "Select Seats"
                        : "Choose Tickets"}
                    </Link>
                  </Button>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">No showtime selected.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Info className="h-4 w-4 text-primary" />
                Booking Terms &amp; Info
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 text-xs text-muted-foreground">
              <p>• Selected seats or tickets are held for 10 minutes during checkout.</p>
              <p>• Convenience fee and 10% tax on the fee are calculated before payment.</p>
              <p>• Entry requires the unique QR ticket generated upon confirmation.</p>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
