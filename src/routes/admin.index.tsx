import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Calendar, DollarSign, Percent, Ticket, TrendingUp } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cities } from "@/lib/tiqora/catalog";
import { useTiqora } from "@/lib/tiqora/use-tiqora";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [{ title: "Admin Dashboard — Tiqora" }],
  }),
  component: AdminDashboardPage,
});

function AdminDashboardPage() {
  const { api } = useTiqora();
  const [cityFilter, setCityFilter] = useState("all");

  const dashboardQuery = useQuery({
    queryKey: ["admin-dashboard", api.mode, cityFilter],
    queryFn: () => api.admin.dashboard(cityFilter === "all" ? undefined : { city: cityFilter }),
  });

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

  const bookingsQuery = useQuery({
    queryKey: ["admin-bookings", api.mode],
    queryFn: () => api.admin.bookings(),
  });

  const eventMap = useMemo(
    () => new Map((eventsQuery.data ?? []).map((e) => [e.id, e])),
    [eventsQuery.data],
  );
  const venueMap = useMemo(
    () => new Map((venuesQuery.data ?? []).map((v) => [v.id, v])),
    [venuesQuery.data],
  );

  const showAnalytics = useMemo(() => {
    const bookings = bookingsQuery.data ?? [];
    return (showsQuery.data ?? [])
      .filter((show) => {
        if (cityFilter === "all") return true;
        return venueMap.get(show.venueId)?.city === cityFilter;
      })
      .map((show) => {
        const event = eventMap.get(show.eventId);
        const venue = venueMap.get(show.venueId);
        const showBookings = bookings.filter(
          (b) => b.showId === show.id && b.status !== "cancelled" && b.status !== "refunded",
        );

        const capacity =
          show.inventoryModel === "assigned"
            ? show.seatMap.length
            : show.ticketTypes.reduce((sum, t) => sum + t.totalQuantity, 0);

        const seededSold =
          show.inventoryModel === "assigned"
            ? show.seatMap.filter((s) => s.status === "BOOKED").length
            : show.ticketTypes.reduce((sum, t) => sum + t.soldQuantity, 0);

        const bookedCount = showBookings.reduce(
          (sum, b) =>
            sum +
            b.seatLabels.length +
            b.ticketLines.reduce((lineSum, l) => lineSum + l.quantity, 0),
          0,
        );

        const sold = Math.max(seededSold, bookedCount);
        const occupancy = capacity === 0 ? 0 : Math.min(100, Math.round((sold / capacity) * 100));
        const bookingRevenue = showBookings.reduce((sum, b) => sum + b.price.total, 0);

        return {
          id: show.id,
          label: `${event?.title ?? show.eventId} (${show.startTime})`,
          shortLabel: `${(event?.title ?? show.eventId).slice(0, 14)} · ${show.startTime}`,
          venueName: venue?.name ?? show.venueId,
          date: show.date,
          sold,
          capacity,
          occupancy,
          revenue: bookingRevenue,
          status: show.status,
        };
      });
  }, [showsQuery.data, bookingsQuery.data, eventMap, venueMap, cityFilter]);

  const recentBookings = (bookingsQuery.data ?? []).slice(0, 5);
  const summary = dashboardQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Overview</h2>
          <p className="text-xs text-muted-foreground">
            Live ticket sales, show occupancy, and recent bookings.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Select value={cityFilter} onValueChange={setCityFilter}>
            <SelectTrigger className="h-9 w-[150px] text-xs">
              <SelectValue placeholder="All cities" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All cities</SelectItem>
              {cities.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button asChild size="sm" variant="outline">
            <Link to="/admin/shows">+ Add Show</Link>
          </Button>
        </div>
      </div>

      {/* KPI Grid */}
      {dashboardQuery.isLoading || !summary ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                Published Events &amp; Shows
              </CardTitle>
              <Calendar className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {summary.events} / {summary.shows}
              </div>
              <p className="text-xs text-muted-foreground">Events / active shows</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                Tickets Sold
              </CardTitle>
              <Ticket className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {summary.ticketsSold.toLocaleString("en-US")}
              </div>
              <p className="text-xs text-muted-foreground">{summary.bookings} recorded orders</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                Occupancy Rate
              </CardTitle>
              <Percent className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.occupancy}%</div>
              <p className="text-xs text-muted-foreground">Across published capacity</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                Order Revenue
              </CardTitle>
              <DollarSign className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${summary.revenue.toLocaleString("en-US")}</div>
              <p className="text-xs text-muted-foreground">Verified Stripe payments</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Occupancy Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingUp className="h-4 w-4 text-primary" />
            Show Occupancy (%)
          </CardTitle>
          <CardDescription>Capacity utilization per scheduled show</CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          {showAnalytics.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No shows match the selected filter.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={showAnalytics}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="shortLabel" tick={{ fontSize: 11 }} />
                <YAxis unit="%" domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="occupancy" name="Occupancy %" fill="#d93848" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Per-show Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tickets Sold &amp; Occupancy Per Show</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Show</TableHead>
                <TableHead>Venue</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Sold / Capacity</TableHead>
                <TableHead className="text-right">Occupancy</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {showAnalytics.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium">{row.label}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{row.venueName}</TableCell>
                  <TableCell className="text-xs">{row.date}</TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    {row.sold} / {row.capacity}
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant={row.occupancy >= 75 ? "default" : "secondary"}>
                      {row.occupancy}% full
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Recent Bookings */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">Recent Bookings</CardTitle>
            <CardDescription>Latest customer orders across all shows</CardDescription>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link to="/admin/bookings">View all</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {recentBookings.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No bookings recorded yet in this session.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentBookings.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-mono text-xs">{b.reference}</TableCell>
                    <TableCell>{b.eventTitle}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{b.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      ${b.price.total.toLocaleString("en-US")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
