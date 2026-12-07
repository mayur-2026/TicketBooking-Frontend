import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Eye, Search, XCircle } from "lucide-react";
import { toast } from "sonner";
import { CancelBookingDialog } from "@/components/tiqora/CancelBookingDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { cities } from "@/lib/tiqora/catalog";
import type { BookingRecord } from "@/lib/tiqora/types";
import { useTiqora } from "@/lib/tiqora/use-tiqora";

export const Route = createFileRoute("/admin/bookings")({
  head: () => ({
    meta: [{ title: "Admin Bookings & Refunds — Tiqora" }],
  }),
  component: AdminBookingsPage,
});

function AdminBookingsPage() {
  const { api } = useTiqora();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [cancelTarget, setCancelTarget] = useState<BookingRecord | null>(null);

  const bookingsQuery = useQuery({
    queryKey: ["admin-bookings", api.mode],
    queryFn: () => api.admin.bookings(),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => api.admin.cancelBooking(id),
    onSuccess: (updated) => {
      setCancelTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
      toast.success(`Booking ${updated.reference} cancelled and seats released.`);
    },
    onError: (err) => {
      toast.error(err instanceof TiqoraApiError ? err.message : "Could not cancel booking.");
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (bookingsQuery.data ?? []).filter((b) => {
      if (cityFilter !== "all" && b.city.trim().toLowerCase() !== cityFilter.toLowerCase()) {
        return false;
      }
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.reference.toLowerCase().includes(q) ||
        b.eventTitle.toLowerCase().includes(q) ||
        b.venueName.toLowerCase().includes(q) ||
        b.city.toLowerCase().includes(q) ||
        b.userId.toLowerCase().includes(q)
      );
    });
  }, [bookingsQuery.data, search, cityFilter, statusFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Bookings &amp; Refunds</h2>
        <p className="text-xs text-muted-foreground">
          Search by booking reference to inspect tickets, cancel, or initiate refunds.
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-wrap gap-3 p-4">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Search bookings"
              placeholder="Search booking reference, event, venue, or user ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select value={cityFilter} onValueChange={setCityFilter}>
            <SelectTrigger aria-label="Filter bookings by city" className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Cities</SelectItem>
              {cities.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="confirmed">Confirmed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="refunded">Refunded</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Matching Orders ({filtered.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No matching bookings found.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Event &amp; Show</TableHead>
                  <TableHead>Tickets</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((b) => {
                  const canCancel = b.status === "confirmed";
                  return (
                    <TableRow key={b.id}>
                      <TableCell className="font-mono text-xs font-semibold">
                        {b.reference}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{b.eventTitle}</div>
                        <div className="text-xs text-muted-foreground">
                          {b.venueName} · {b.showDate} {b.showTime}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">{b.tickets.length}</TableCell>
                      <TableCell>
                        <Badge variant={b.status === "cancelled" ? "destructive" : "secondary"}>
                          {b.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        ${b.price.total.toLocaleString("en-US")}
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button asChild variant="ghost" size="sm" className="gap-1">
                          <Link to="/bookings/$bookingId" params={{ bookingId: b.id }}>
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Link>
                        </Button>
                        {canCancel && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="gap-1 text-destructive hover:text-destructive"
                            onClick={() => setCancelTarget(b)}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancel &amp; Refund
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <CancelBookingDialog
        booking={cancelTarget}
        open={Boolean(cancelTarget)}
        isSubmitting={cancelMutation.isPending}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
        onConfirmCancel={(id) => cancelMutation.mutate(id)}
      />
    </div>
  );
}
