import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertCircle, ArrowLeft, Calendar, Clock, MapPin, RefreshCw, Ticket } from "lucide-react";
import { toast } from "sonner";
import { SeatMapPicker } from "@/components/tiqora/SeatMapPicker";
import { TicketQuantityPicker } from "@/components/tiqora/TicketQuantityPicker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TiqoraApiError } from "@/lib/tiqora/api";
import { ticketAvailability } from "@/lib/tiqora/booking-math";
import { useTiqora } from "@/lib/tiqora/use-tiqora";

export const Route = createFileRoute("/shows/$showId/select")({
  head: () => ({
    meta: [
      { title: "Select Seats or Tickets — Tiqora" },
      {
        name: "description",
        content: "Choose your seats or ticket quantities and hold them for 10 minutes.",
      },
    ],
  }),
  component: ShowSelectPage,
});

function ShowSelectPage() {
  const { showId } = Route.useParams();
  const { api } = useTiqora();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [conflictError, setConflictError] = useState<string | null>(null);

  const showQuery = useQuery({
    queryKey: ["show-detail", api.mode, showId],
    queryFn: () => api.shows.get(showId),
  });

  const show = showQuery.data;

  const eventQuery = useQuery({
    queryKey: ["show-event", api.mode, show?.eventId],
    enabled: Boolean(show?.eventId),
    queryFn: () => api.events.get(show!.eventId),
  });

  const venueQuery = useQuery({
    queryKey: ["show-venue", api.mode, show?.venueId],
    enabled: Boolean(show?.venueId),
    queryFn: () => api.venues.get(show!.venueId),
  });

  const siblingShowsQuery = useQuery({
    queryKey: ["show-siblings", api.mode, show?.eventId],
    enabled: Boolean(show?.eventId),
    queryFn: () => api.events.shows(show!.eventId),
  });

  useEffect(() => {
    setSelectedSeatIds([]);
    setQuantities({});
    setConflictError(null);
  }, [showId]);

  // Prune any selected seats or quantities that are no longer available after a refresh
  useEffect(() => {
    if (!show) return;
    if (show.inventoryModel === "assigned") {
      const availableIds = new Set(
        show.seatMap.filter((s) => s.status === "AVAILABLE").map((s) => s.id),
      );
      setSelectedSeatIds((prev) => prev.filter((id) => availableIds.has(id)));
    } else {
      setQuantities((prev) => {
        const next: Record<string, number> = {};
        for (const ticket of show.ticketTypes) {
          const current = prev[ticket.id] ?? 0;
          const cap = Math.min(ticketAvailability(ticket), ticket.perCustomerLimit);
          if (current > 0 && cap > 0) {
            next[ticket.id] = Math.min(current, cap);
          }
        }
        return next;
      });
    }
  }, [show]);

  const createHoldMutation = useMutation({
    mutationFn: async () => {
      if (!show) throw new Error("Show not loaded.");
      const cleanedQuantities = Object.fromEntries(
        Object.entries(quantities).filter(([, qty]) => qty > 0),
      );
      return api.holds.create({
        showId: show.id,
        selection:
          show.inventoryModel === "assigned"
            ? { seatIds: selectedSeatIds, quantities: {} }
            : { seatIds: [], quantities: cleanedQuantities },
      });
    },
    onSuccess: (hold) => {
      setConflictError(null);
      void queryClient.invalidateQueries({ queryKey: ["show-detail", api.mode, showId] });
      toast.success("Inventory held for 10 minutes.");
      void navigate({ to: "/checkout/$holdId", params: { holdId: hold.id } });
    },
    onError: (err) => {
      const message =
        err instanceof TiqoraApiError
          ? err.message
          : "Availability changed. Please refresh and choose again.";
      setConflictError(message);
      toast.error(message);
      void showQuery.refetch();
    },
  });

  const selectedSeats = useMemo(() => {
    if (!show || show.inventoryModel !== "assigned") return [];
    return show.seatMap.filter((s) => selectedSeatIds.includes(s.id));
  }, [show, selectedSeatIds]);

  const selectedLines = useMemo(() => {
    if (!show || show.inventoryModel !== "general") return [];
    return show.ticketTypes
      .filter((t) => (quantities[t.id] ?? 0) > 0)
      .map((t) => ({
        id: t.id,
        name: t.name,
        quantity: quantities[t.id] ?? 0,
        unitPrice: t.price,
      }));
  }, [show, quantities]);

  const selectionCount =
    show?.inventoryModel === "assigned"
      ? selectedSeats.length
      : selectedLines.reduce((sum, line) => sum + line.quantity, 0);

  const estimatedSubtotal =
    show?.inventoryModel === "assigned"
      ? selectedSeats.reduce((sum, s) => sum + s.price, 0)
      : selectedLines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);

  function handleToggleSeat(seatId: string) {
    setConflictError(null);
    setSelectedSeatIds((prev) =>
      prev.includes(seatId) ? prev.filter((id) => id !== seatId) : [...prev, seatId],
    );
  }

  function handleQuantityChange(ticketId: string, nextQty: number) {
    setConflictError(null);
    setQuantities((prev) => ({ ...prev, [ticketId]: nextQty }));
  }

  if (showQuery.isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (showQuery.isError || !show) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <Card>
          <CardContent className="space-y-4 py-10">
            <h1 className="text-2xl font-bold">Show not found</h1>
            <p className="text-sm text-muted-foreground">
              This showtime could not be loaded or is no longer open for booking.
            </p>
            <Button asChild>
              <Link to="/explore">Browse Listings</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const event = eventQuery.data;
  const venue = venueQuery.data;
  const siblingShows = (siblingShowsQuery.data ?? []).filter((s) => s.date === show.date);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {event ? (
          <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1.5 text-muted-foreground">
            <Link to="/events/$eventId" params={{ eventId: event.id }}>
              <ArrowLeft className="h-4 w-4" />
              Back to {event.title}
            </Link>
          </Button>
        ) : (
          <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1.5 text-muted-foreground">
            <Link to="/explore">
              <ArrowLeft className="h-4 w-4" />
              Back to listings
            </Link>
          </Button>
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void showQuery.refetch()}
          disabled={showQuery.isFetching}
          className="gap-1.5"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${showQuery.isFetching ? "animate-spin" : ""}`} />
          Refresh Availability
        </Button>
      </div>

      {/* Show Header */}
      <Card>
        <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{event?.categoryLabel ?? "Show"}</Badge>
              <Badge variant="outline">{show.format}</Badge>
              <Badge variant="secondary">
                {show.inventoryModel === "assigned" ? "Assigned Seating" : "General Admission"}
              </Badge>
            </div>
            <h1 className="text-xl font-extrabold sm:text-2xl">
              {event?.title ?? "Select Tickets"}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground sm:text-sm">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-primary" />
                {venue ? `${venue.name}, ${venue.city}` : show.venueId}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-primary" />
                {show.date}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-primary" />
                {show.startTime} – {show.endTime}
              </span>
            </div>
          </div>

          {siblingShows.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {siblingShows.map((alt) => (
                <Button
                  key={alt.id}
                  asChild
                  size="sm"
                  variant={alt.id === show.id ? "default" : "outline"}
                >
                  <Link to="/shows/$showId/select" params={{ showId: alt.id }}>
                    {alt.startTime}
                  </Link>
                </Button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {conflictError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>{conflictError}</div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Card>
            <CardHeader>
              <CardTitle>
                {show.inventoryModel === "assigned"
                  ? "Choose Your Seats"
                  : "Choose Ticket Categories"}
              </CardTitle>
              <CardDescription>
                {show.inventoryModel === "assigned"
                  ? "Select one or more available seats. Held and booked seats cannot be picked."
                  : "Adjust quantities up to available inventory and per-customer limits."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {show.inventoryModel === "assigned" ? (
                <SeatMapPicker
                  seats={show.seatMap}
                  selectedSeatIds={selectedSeatIds}
                  onToggleSeat={handleToggleSeat}
                  isCinema={event?.category === "movies"}
                />
              ) : (
                <TicketQuantityPicker
                  ticketTypes={show.ticketTypes}
                  quantities={quantities}
                  onChangeQuantity={handleQuantityChange}
                />
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-4">
          <Card className="sticky top-28">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Ticket className="h-4 w-4 text-primary" />
                Selection Summary
              </CardTitle>
              <CardDescription>Click Proceed to lock inventory for 10 minutes.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {selectionCount === 0 ? (
                <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                  {show.inventoryModel === "assigned"
                    ? "Pick at least 1 seat from the map to continue."
                    : "Select at least 1 ticket to continue."}
                </p>
              ) : (
                <div className="space-y-2 text-sm">
                  {show.inventoryModel === "assigned" ? (
                    <div className="space-y-1.5">
                      {selectedSeats.map((seat) => (
                        <div key={seat.id} className="flex items-center justify-between">
                          <span>
                            Seat <strong>{seat.id}</strong>{" "}
                            <span className="text-xs text-muted-foreground">({seat.section})</span>
                          </span>
                          <span>${seat.price}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {selectedLines.map((line) => (
                        <div key={line.id} className="flex items-center justify-between">
                          <span>
                            {line.quantity} × <strong>{line.name}</strong>
                          </span>
                          <span>${(line.unitPrice * line.quantity).toLocaleString("en-US")}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t pt-3 font-bold">
                    <span>Estimated Subtotal ({selectionCount})</span>
                    <span>${estimatedSubtotal.toLocaleString("en-US")}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Convenience fee and tax are calculated on the server when your 10-minute hold is
                    created.
                  </p>
                </div>
              )}

              <Button
                type="button"
                className="w-full"
                size="lg"
                disabled={selectionCount === 0 || createHoldMutation.isPending}
                onClick={() => createHoldMutation.mutate()}
              >
                {createHoldMutation.isPending ? "Holding inventory..." : "Proceed"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
