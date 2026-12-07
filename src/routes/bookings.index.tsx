import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Calendar, Lock, MapPin, QrCode, Ticket, XCircle } from "lucide-react";
import { toast } from "sonner";
import { CancelBookingDialog } from "@/components/tiqora/CancelBookingDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TiqoraApiError } from "@/lib/tiqora/api";
import type { BookingRecord } from "@/lib/tiqora/types";
import { useTiqora } from "@/lib/tiqora/use-tiqora";

export const Route = createFileRoute("/bookings/")({
  head: () => ({
    meta: [
      { title: "My Bookings & QR Tickets — Tiqora" },
      {
        name: "description",
        content: "View upcoming, completed, cancelled, and refunded bookings with QR tickets.",
      },
    ],
  }),
  component: MyBookingsPage,
});

type BookingTab = "all" | "upcoming" | "completed" | "cancelled" | "refunded";

function statusBadgeVariant(
  status: BookingRecord["status"],
): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "confirmed":
      return "default";
    case "cancelled":
      return "destructive";
    case "refunded":
    case "completed":
      return "outline";
    default:
      return "secondary";
  }
}

function MyBookingsPage() {
  const { api, user } = useTiqora();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<BookingTab>("all");
  const [cancelTarget, setCancelTarget] = useState<BookingRecord | null>(null);

  const bookingsQuery = useQuery({
    queryKey: ["my-bookings", api.mode, user?.id],
    enabled: Boolean(user),
    queryFn: () => api.bookings.list(),
  });

  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) => api.bookings.cancel(bookingId),
    onSuccess: (updated) => {
      setCancelTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["booking-detail", api.mode, updated.id] });
      void queryClient.invalidateQueries({ queryKey: ["show-detail", api.mode, updated.showId] });
      toast.success(`Booking ${updated.reference} cancelled. Inventory released.`);
    },
    onError: (err) => {
      toast.error(err instanceof TiqoraApiError ? err.message : "Could not cancel booking.");
    },
  });

  const bookings = useMemo(() => bookingsQuery.data ?? [], [bookingsQuery.data]);

  const counts = useMemo(
    () => ({
      all: bookings.length,
      upcoming: bookings.filter((b) => b.status === "confirmed").length,
      completed: bookings.filter((b) => b.status === "completed").length,
      cancelled: bookings.filter((b) => b.status === "cancelled").length,
      refunded: bookings.filter((b) => b.status === "refunded").length,
    }),
    [bookings],
  );

  const filteredBookings = useMemo(() => {
    switch (activeTab) {
      case "upcoming":
        return bookings.filter((b) => b.status === "confirmed");
      case "completed":
        return bookings.filter((b) => b.status === "completed");
      case "cancelled":
        return bookings.filter((b) => b.status === "cancelled");
      case "refunded":
        return bookings.filter((b) => b.status === "refunded");
      case "all":
      default:
        return bookings;
    }
  }, [bookings, activeTab]);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <Card>
          <CardContent className="space-y-4 py-12">
            <Lock className="mx-auto h-10 w-10 text-primary" />
            <h1 className="text-2xl font-bold">Sign in to view My Bookings</h1>
            <p className="text-sm text-muted-foreground">
              Access your QR tickets, download passes, and manage cancellations or refunds.
            </p>
            <Button asChild>
              <Link to="/user" search={{ tab: "login", redirect: "/bookings" }}>
                Sign in at /user
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">My Bookings</h1>
          <p className="text-sm text-muted-foreground">
            Manage tickets, QR entry passes, and cancellations for {user.displayName}.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/explore">Book More Events</Link>
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as BookingTab)}>
        <TabsList className="flex h-auto flex-wrap justify-start gap-1">
          <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
          <TabsTrigger value="upcoming">Upcoming ({counts.upcoming})</TabsTrigger>
          <TabsTrigger value="completed">Completed ({counts.completed})</TabsTrigger>
          <TabsTrigger value="cancelled">Cancelled ({counts.cancelled})</TabsTrigger>
          <TabsTrigger value="refunded">Refunded ({counts.refunded})</TabsTrigger>
        </TabsList>
      </Tabs>

      {bookingsQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-36 w-full rounded-xl" />
        </div>
      ) : bookingsQuery.isError ? (
        <Card>
          <CardContent className="space-y-3 py-10 text-center">
            <p className="text-sm text-destructive">We couldn&apos;t load your bookings.</p>
            <Button variant="outline" size="sm" onClick={() => void bookingsQuery.refetch()}>
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : filteredBookings.length === 0 ? (
        <Card>
          <CardContent className="space-y-3 py-12 text-center">
            <Ticket className="mx-auto h-10 w-10 text-muted-foreground" />
            <h2 className="text-lg font-bold">No bookings in this view</h2>
            <p className="text-sm text-muted-foreground">
              {activeTab === "all"
                ? "Once you reserve seats or passes, your tickets and QR codes will appear here."
                : `You have no ${activeTab} bookings right now.`}
            </p>
            <Button asChild>
              <Link to="/explore">Discover Events &amp; Movies</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => {
            const canCancel = booking.status === "confirmed";
            const summaryItems =
              booking.seatLabels.length > 0
                ? booking.seatLabels.map((s) => `Seat ${s}`).join(", ")
                : booking.ticketLines.map((l) => `${l.quantity} × ${l.name}`).join(", ");

            return (
              <Card key={booking.id} className="overflow-hidden">
                <div className="grid sm:grid-cols-12">
                  <div className="sm:col-span-3">
                    <img
                      src={booking.eventImage}
                      alt={booking.eventTitle}
                      className="h-44 w-full object-cover sm:h-full"
                    />
                  </div>
                  <div className="flex flex-col justify-between p-5 sm:col-span-9">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={statusBadgeVariant(booking.status)}>
                            {booking.status.toUpperCase()}
                          </Badge>
                          <Badge variant="outline">
                            Payment: {booking.paymentStatus.replace("_", " ")}
                          </Badge>
                        </div>
                        <span className="font-mono text-xs text-muted-foreground">
                          Ref: {booking.reference}
                        </span>
                      </div>

                      <CardHeader className="p-0">
                        <CardTitle className="text-lg">{booking.eventTitle}</CardTitle>
                        <CardDescription className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-primary" />
                            {booking.venueName}, {booking.city}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-primary" />
                            {booking.showDate} · {booking.showTime}
                          </span>
                        </CardDescription>
                      </CardHeader>

                      <div className="text-xs text-muted-foreground">
                        <strong className="text-foreground">
                          Tickets ({booking.tickets.length}):
                        </strong>{" "}
                        {summaryItems}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                      <div className="text-sm font-bold">
                        Total: ${booking.price.total.toLocaleString("en-US")}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button asChild size="sm" className="gap-1.5">
                          <Link to="/bookings/$bookingId" params={{ bookingId: booking.id }}>
                            <QrCode className="h-4 w-4" />
                            View QR Tickets
                          </Link>
                        </Button>
                        {canCancel && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="gap-1.5 text-destructive hover:text-destructive"
                            onClick={() => setCancelTarget(booking)}
                          >
                            <XCircle className="h-4 w-4" />
                            Cancel
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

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
