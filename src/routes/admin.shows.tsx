import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarClock, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TiqoraApiError } from "@/lib/tiqora/api";
import { buildSeatsFromTemplate, loadVenueLayoutTemplate } from "@/lib/tiqora/seat-layout";
import type { InventoryModel, Show, TicketType } from "@/lib/tiqora/types";
import { useTiqora } from "@/lib/tiqora/use-tiqora";

export const Route = createFileRoute("/admin/shows")({
  head: () => ({
    meta: [{ title: "Admin Shows — Tiqora" }],
  }),
  component: AdminShowsPage,
});

function AdminShowsPage() {
  const { api } = useTiqora();
  const queryClient = useQueryClient();

  const eventsQuery = useQuery({
    queryKey: ["admin-events", api.mode],
    queryFn: () => api.admin.events(),
  });
  const venuesQuery = useQuery({
    queryKey: ["admin-venues", api.mode],
    queryFn: () => api.admin.venues(),
  });
  const showsQuery = useQuery({
    queryKey: ["admin-shows", api.mode],
    queryFn: () => api.admin.shows(),
  });

  const events = eventsQuery.data ?? [];
  const venues = venuesQuery.data ?? [];
  const shows = showsQuery.data ?? [];

  const [eventId, setEventId] = useState("");
  const [venueId, setVenueId] = useState("");
  const [date, setDate] = useState("2026-12-10");
  const [startTime, setStartTime] = useState("19:00");
  const [endTime, setEndTime] = useState("21:15");
  const [format, setFormat] = useState("2D · English");
  const [inventoryModel, setInventoryModel] = useState<InventoryModel>("assigned");
  const [status, setStatus] = useState<Show["status"]>("published");
  const [ticketTypes, setTicketTypes] = useState<TicketType[]>([
    {
      id: "vip",
      name: "VIP",
      description: "Front-stage access",
      price: 75,
      totalQuantity: 100,
      soldQuantity: 0,
      heldQuantity: 0,
      perCustomerLimit: 6,
    },
    {
      id: "general",
      name: "General",
      description: "Standard admission",
      price: 35,
      totalQuantity: 400,
      soldQuantity: 0,
      heldQuantity: 0,
      perCustomerLimit: 6,
    },
  ]);

  const effectiveEventId = eventId || events[0]?.id || "";
  const effectiveVenueId = venueId || venues[0]?.id || "";

  const saveMutation = useMutation({
    mutationFn: (payload: Parameters<typeof api.admin.saveShow>[0]) => api.admin.saveShow(payload),
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ["admin-shows"] });
      void queryClient.invalidateQueries({ queryKey: ["event-shows"] });
      toast.success(`Show scheduled for ${saved.date} at ${saved.startTime} (${saved.status}).`);
    },
    onError: (err) => {
      toast.error(err instanceof TiqoraApiError ? err.message : "Could not save show.");
    },
  });

  function addTicketTier() {
    setTicketTypes((prev) => [
      ...prev,
      {
        id: `tier-${Date.now()}`,
        name: "Premium",
        description: "Priority seating",
        price: 55,
        totalQuantity: 150,
        soldQuantity: 0,
        heldQuantity: 0,
        perCustomerLimit: 6,
      },
    ]);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!effectiveEventId || !effectiveVenueId) {
      toast.error("Create at least one Venue and Event before adding a Show.");
      return;
    }
    if (endTime <= startTime) {
      toast.error("End time must be after start time.");
      return;
    }

    const overlaps = shows.some(
      (s) =>
        s.venueId === effectiveVenueId &&
        s.date === date &&
        !(endTime <= s.startTime || startTime >= s.endTime),
    );
    if (overlaps) {
      toast.error("This venue already has an overlapping showtime on that date.");
      return;
    }

    const seatMap =
      inventoryModel === "assigned"
        ? buildSeatsFromTemplate(loadVenueLayoutTemplate(effectiveVenueId))
        : [];

    if (inventoryModel === "assigned" && seatMap.length === 0) {
      toast.error("Selected venue has no active seats configured.");
      return;
    }

    saveMutation.mutate({
      eventId: effectiveEventId,
      venueId: effectiveVenueId,
      date,
      startTime,
      endTime,
      format: format.trim() || "Live",
      inventoryModel,
      seatMap,
      ticketTypes: inventoryModel === "general" ? ticketTypes : [],
      status,
    });
  }

  const eventMap = new Map(events.map((e) => [e.id, e.title]));
  const venueMap = new Map(venues.map((v) => [v.id, v.name]));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Shows &amp; Ticket Pricing</h2>
        <p className="text-xs text-muted-foreground">
          Step 3 of inventory setup: link an Event + Venue with date, showtime, and pricing.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarClock className="h-4 w-4 text-primary" />
            Schedule a New Show
          </CardTitle>
          <CardDescription>
            Assigned-seating shows inherit the venue&apos;s seat layout automatically.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1">
                <Label>Event</Label>
                <Select value={effectiveEventId} onValueChange={setEventId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose event" />
                  </SelectTrigger>
                  <SelectContent>
                    {events.map((ev) => (
                      <SelectItem key={ev.id} value={ev.id}>
                        {ev.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>Venue</Label>
                <Select value={effectiveVenueId} onValueChange={setVenueId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose venue" />
                  </SelectTrigger>
                  <SelectContent>
                    {venues.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.name} ({v.city})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>Booking Model</Label>
                <Select
                  value={inventoryModel}
                  onValueChange={(v) => setInventoryModel(v as InventoryModel)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="assigned">Assigned Seating (Seat Map)</SelectItem>
                    <SelectItem value="general">General Admission (Ticket Tiers)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="show-date">Date</Label>
                <Input
                  id="show-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="show-start">Start Time</Label>
                <Input
                  id="show-start"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="show-end">End Time</Label>
                <Input
                  id="show-end"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="show-format">Format</Label>
                <Input
                  id="show-format"
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label>Status</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as Show["status"])}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {inventoryModel === "general" && (
              <div className="space-y-3 rounded-xl border p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Ticket Categories &amp; Quantities
                  </span>
                  <Button type="button" variant="outline" size="sm" onClick={addTicketTier}>
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Add Tier
                  </Button>
                </div>

                <div className="space-y-2">
                  {ticketTypes.map((tier, idx) => (
                    <div key={tier.id} className="grid gap-2 sm:grid-cols-5">
                      <Input
                        placeholder="Tier name"
                        value={tier.name}
                        onChange={(e) =>
                          setTicketTypes((prev) =>
                            prev.map((t, i) => (i === idx ? { ...t, name: e.target.value } : t)),
                          )
                        }
                      />
                      <Input
                        placeholder="Description"
                        value={tier.description}
                        onChange={(e) =>
                          setTicketTypes((prev) =>
                            prev.map((t, i) =>
                              i === idx ? { ...t, description: e.target.value } : t,
                            ),
                          )
                        }
                      />
                      <Input
                        type="number"
                        placeholder="Price"
                        value={tier.price}
                        onChange={(e) =>
                          setTicketTypes((prev) =>
                            prev.map((t, i) =>
                              i === idx ? { ...t, price: Number(e.target.value) || 0 } : t,
                            ),
                          )
                        }
                      />
                      <Input
                        type="number"
                        placeholder="Total qty"
                        value={tier.totalQuantity}
                        onChange={(e) =>
                          setTicketTypes((prev) =>
                            prev.map((t, i) =>
                              i === idx ? { ...t, totalQuantity: Number(e.target.value) || 0 } : t,
                            ),
                          )
                        }
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={ticketTypes.length <= 1}
                        onClick={() => setTicketTypes((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Button type="submit" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? "Scheduling..." : "Publish Show"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Scheduled Shows ({shows.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Event</TableHead>
                <TableHead>Venue</TableHead>
                <TableHead>Schedule</TableHead>
                <TableHead>Model</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shows.map((show) => (
                <TableRow key={show.id}>
                  <TableCell className="font-medium">
                    {eventMap.get(show.eventId) ?? show.eventId}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {venueMap.get(show.venueId) ?? show.venueId}
                  </TableCell>
                  <TableCell className="text-xs">
                    {show.date} · {show.startTime}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{show.inventoryModel}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={show.status === "published" ? "default" : "secondary"}>
                      {show.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        saveMutation.mutate({
                          ...show,
                          status: show.status === "published" ? "draft" : "published",
                        })
                      }
                    >
                      {show.status === "published" ? "Unpublish" : "Publish"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
