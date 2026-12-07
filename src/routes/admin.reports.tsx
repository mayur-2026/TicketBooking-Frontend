import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useTiqora } from "@/lib/tiqora/use-tiqora";

export const Route = createFileRoute("/admin/reports")({
  head: () => ({
    meta: [{ title: "Admin Reports — Tiqora" }],
  }),
  component: AdminReportsPage,
});

function AdminReportsPage() {
  const { api } = useTiqora();
  const [dateFilter, setDateFilter] = useState("");

  const eventsQuery = useQuery({
    queryKey: ["admin-events", api.mode],
    queryFn: () => api.admin.events(),
  });
  const showsQuery = useQuery({
    queryKey: ["admin-shows", api.mode],
    queryFn: () => api.admin.shows(),
  });
  const bookingsQuery = useQuery({
    queryKey: ["admin-bookings", api.mode],
    queryFn: () => api.admin.bookings(),
  });

  const rows = useMemo(() => {
    const events = eventsQuery.data ?? [];
    const shows = showsQuery.data ?? [];
    const bookings = bookingsQuery.data ?? [];

    return events.map((event) => {
      const eventShows = shows.filter(
        (s) => s.eventId === event.id && (!dateFilter || s.date === dateFilter),
      );
      const eventBookings = bookings.filter(
        (b) =>
          b.eventId === event.id &&
          b.status !== "cancelled" &&
          b.status !== "refunded" &&
          (!dateFilter || b.showDate === dateFilter),
      );

      const capacity = eventShows.reduce(
        (sum, s) =>
          sum +
          (s.inventoryModel === "assigned"
            ? s.seatMap.length
            : s.ticketTypes.reduce((ts, t) => ts + t.totalQuantity, 0)),
        0,
      );
      const seededSold = eventShows.reduce(
        (sum, s) =>
          sum +
          (s.inventoryModel === "assigned"
            ? s.seatMap.filter((seat) => seat.status === "BOOKED").length
            : s.ticketTypes.reduce((ts, t) => ts + t.soldQuantity, 0)),
        0,
      );
      const bookingSold = eventBookings.reduce(
        (sum, b) => sum + b.seatLabels.length + b.ticketLines.reduce((ls, l) => ls + l.quantity, 0),
        0,
      );
      const ticketsSold = seededSold + bookingSold;
      const revenue = eventBookings.reduce((sum, b) => sum + b.price.total, 0);
      const occupancy =
        capacity === 0 ? 0 : Math.min(100, Math.round((ticketsSold / capacity) * 100));

      return {
        id: event.id,
        title: event.title,
        category: event.categoryLabel,
        city: event.city,
        showsCount: eventShows.length,
        ticketsSold,
        capacity,
        occupancy,
        revenue,
      };
    });
  }, [eventsQuery.data, showsQuery.data, bookingsQuery.data, dateFilter]);

  function exportCsv() {
    const header = [
      "Event",
      "Category",
      "City",
      "Shows",
      "Tickets Sold",
      "Capacity",
      "Occupancy (%)",
      "Order Revenue (USD)",
    ];
    const csvRows = [
      header.join(","),
      ...rows.map((r) =>
        [
          `"${r.title.replace(/"/g, '""')}"`,
          r.category,
          r.city,
          r.showsCount,
          r.ticketsSold,
          r.capacity,
          r.occupancy,
          r.revenue,
        ].join(","),
      ),
    ];
    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tiqora-sales-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Sales &amp; Occupancy Reports</h2>
          <p className="text-xs text-muted-foreground">
            Per-event performance and downloadable CSV summaries.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <Label htmlFor="report-date" className="text-xs">
              Filter by show date
            </Label>
            <Input
              id="report-date"
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="h-9 text-xs"
            />
          </div>
          {dateFilter && (
            <Button type="button" variant="ghost" size="sm" onClick={() => setDateFilter("")}>
              Clear
            </Button>
          )}
          <Button type="button" size="sm" className="gap-1.5" onClick={exportCsv}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Performance by Event</CardTitle>
          <CardDescription>
            Combines scheduled capacity and booking totals across matching dates.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Event</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>City</TableHead>
                <TableHead className="text-right">Shows</TableHead>
                <TableHead className="text-right">Sold / Cap</TableHead>
                <TableHead className="text-right">Occupancy</TableHead>
                <TableHead className="text-right">Order Revenue</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.title}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{r.category}</Badge>
                  </TableCell>
                  <TableCell className="text-xs">{r.city}</TableCell>
                  <TableCell className="text-right">{r.showsCount}</TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    {r.ticketsSold} / {r.capacity}
                  </TableCell>
                  <TableCell className="text-right">{r.occupancy}%</TableCell>
                  <TableCell className="text-right font-semibold">
                    ${r.revenue.toLocaleString("en-US")}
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
