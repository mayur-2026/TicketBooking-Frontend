import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Clock,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  Ticket,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { TiqoraApiError } from "@/lib/tiqora/api";
import { getRemainingHoldMs } from "@/lib/tiqora/booking-math";
import { useTiqora } from "@/lib/tiqora/use-tiqora";

interface CheckoutSearch {
  stripe_status?: string | undefined;
  booking_id?: string | undefined;
  session_id?: string | undefined;
}

export const Route = createFileRoute("/checkout/$holdId")({
  validateSearch: (search: Record<string, unknown>): CheckoutSearch => ({
    stripe_status:
      typeof search["stripe_status"] === "string" ? search["stripe_status"] : undefined,
    booking_id: typeof search["booking_id"] === "string" ? search["booking_id"] : undefined,
    session_id: typeof search["session_id"] === "string" ? search["session_id"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Checkout — Tiqora" },
      {
        name: "description",
        content:
          "Review your held tickets, sign in, and complete checkout before the 10-minute timer expires.",
      },
    ],
  }),
  component: CheckoutPage,
});

function formatCountdown(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function CheckoutPage() {
  const { holdId } = Route.useParams();
  const { stripe_status, booking_id, session_id } = Route.useSearch();
  const { api, user, logout } = useTiqora();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [paymentStatusNote, setPaymentStatusNote] = useState<string | null>(null);
  const [paymentBusy, setPaymentBusy] = useState(false);

  useEffect(() => {
    if (stripe_status === "cancelled") {
      setPaymentStatusNote(
        "Stripe payment was cancelled. Your 10-minute hold remains active until expiry.",
      );
      return;
    }
    if (stripe_status === "success" && booking_id && session_id && user) {
      let active = true;
      setPaymentBusy(true);
      setPaymentStatusNote("Verifying Stripe payment session with server...");
      void api.payments
        .verify({ bookingId: booking_id, sessionId: session_id })
        .then((booking) => {
          if (!active) return;
          void queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
          void queryClient.invalidateQueries({
            queryKey: ["show-detail", api.mode, booking.showId],
          });
          toast.success("Stripe payment verified! Booking confirmed.");
          void navigate({ to: "/bookings/$bookingId", params: { bookingId: booking.id } });
        })
        .catch((err) => {
          if (!active) return;
          const msg =
            err instanceof TiqoraApiError
              ? err.message
              : "Payment verification is pending or failed. Check My Bookings before retrying.";
          setPaymentStatusNote(msg);
          toast.error(msg);
        })
        .finally(() => {
          if (active) setPaymentBusy(false);
        });
      return () => {
        active = false;
      };
    }
    return undefined;
  }, [stripe_status, booking_id, session_id, api, user, navigate, queryClient]);

  const holdQuery = useQuery({
    queryKey: ["checkout-hold", api.mode, holdId],
    queryFn: () => api.holds.get(holdId),
    retry: false,
  });

  const hold = holdQuery.data;

  const eventQuery = useQuery({
    queryKey: ["checkout-event", api.mode, hold?.eventId],
    enabled: Boolean(hold?.eventId),
    queryFn: () => api.events.get(hold!.eventId),
  });

  const venueQuery = useQuery({
    queryKey: ["checkout-venue", api.mode, hold?.venueId],
    enabled: Boolean(hold?.venueId),
    queryFn: () => api.venues.get(hold!.venueId),
  });

  const showQuery = useQuery({
    queryKey: ["checkout-show", api.mode, hold?.showId],
    enabled: Boolean(hold?.showId),
    queryFn: () => api.shows.get(hold!.showId),
  });

  useEffect(() => {
    if (!hold || hold.status !== "ACTIVE") return;
    setNowMs(Date.now());
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [hold]);

  const remainingMs = hold ? getRemainingHoldMs(hold.expiresAt, nowMs) : 0;
  const isHoldActive = Boolean(hold && hold.status === "ACTIVE" && remainingMs > 0);
  const isHoldExpired = Boolean(
    hold && (hold.status === "EXPIRED" || (hold.status === "ACTIVE" && remainingMs <= 0)),
  );
  const isLowTime = isHoldActive && remainingMs <= 2 * 60 * 1000;

  const releaseHoldMutation = useMutation({
    mutationFn: async () => {
      if (!hold) return;
      await api.holds.release(hold.id);
    },
    onSuccess: () => {
      if (hold) {
        void queryClient.invalidateQueries({ queryKey: ["show-detail", api.mode, hold.showId] });
        toast.info("Hold released. You can choose seats or tickets again.");
        void navigate({ to: "/shows/$showId/select", params: { showId: hold.showId } });
      }
    },
    onError: (err) => {
      toast.error(err instanceof TiqoraApiError ? err.message : "Could not release hold.");
    },
  });

  const selectedTicketLines = useMemo(() => {
    if (!hold || !showQuery.data) return [];
    const show = showQuery.data;
    if (show.inventoryModel === "assigned") {
      return hold.selection.seatIds.map((seatId) => {
        const seat = show.seatMap.find((s) => s.id === seatId);
        return {
          label: seat ? `Seat ${seat.id} (${seat.section})` : `Seat ${seatId}`,
          amount: seat?.price ?? 0,
        };
      });
    }
    return show.ticketTypes
      .filter((t) => (hold.selection.quantities[t.id] ?? 0) > 0)
      .map((t) => {
        const qty = hold.selection.quantities[t.id] ?? 0;
        return {
          label: `${qty} × ${t.name}`,
          amount: qty * t.price,
        };
      });
  }, [hold, showQuery.data]);

  async function handleProceedToPayment() {
    if (!hold || !isHoldActive) {
      toast.error("This hold is no longer active. Please re-select your seats or tickets.");
      return;
    }
    if (!user) {
      toast.info("Please sign in on /user to continue checkout.");
      void navigate({
        to: "/user",
        search: { tab: "login", redirect: `/checkout/${hold.id}` },
      });
      return;
    }
    if (!termsAccepted) {
      toast.error("Please accept the booking terms before proceeding.");
      return;
    }

    setPaymentStatusNote(null);
    setPaymentBusy(true);
    try {
      const session = await api.payments.createSession(hold.id);
      setPaymentStatusNote("Redirecting to Stripe Checkout...");
      window.location.assign(session.checkoutUrl);
    } catch (err) {
      setPaymentBusy(false);
      const msg =
        err instanceof TiqoraApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Could not start Stripe Checkout session.";
      setPaymentStatusNote(msg);
      toast.error(msg);
    }
  }

  if (holdQuery.isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <Skeleton className="h-8 w-44" />
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-96 lg:col-span-7" />
          <Skeleton className="h-96 lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (holdQuery.isError || !hold) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <Card>
          <CardContent className="space-y-4 py-10">
            <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" />
            <h1 className="text-2xl font-bold">Hold not found</h1>
            <p className="text-sm text-muted-foreground">
              This reservation link is invalid, expired, or from another browser session.
            </p>
            <Button asChild>
              <Link to="/explore">Browse Events &amp; Movies</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const event = eventQuery.data;
  const venue = venueQuery.data;
  const show = showQuery.data;
  const effectiveDiscount = hold.price.discount;
  const finalTotal = hold.price.total;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1.5 text-muted-foreground">
          <Link to="/shows/$showId/select" params={{ showId: hold.showId }}>
            <ArrowLeft className="h-4 w-4" />
            Back to seat/ticket selection
          </Link>
        </Button>

        {isHoldActive ? (
          <Badge
            variant={isLowTime ? "destructive" : "default"}
            className="gap-1.5 px-3 py-1 font-mono text-xs sm:text-sm"
          >
            <Clock className="h-3.5 w-3.5" />
            Hold expires in {formatCountdown(remainingMs)}
          </Badge>
        ) : (
          <Badge variant="destructive" className="px-3 py-1 text-xs">
            Hold {hold.status === "ACTIVE" ? "EXPIRED" : hold.status}
          </Badge>
        )}
      </div>

      {/* Hold State Banners */}
      {isHoldExpired && (
        <Card className="border-destructive/50 bg-destructive/10">
          <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <h2 className="font-bold text-destructive">Your 10-minute hold has expired</h2>
              <p className="text-xs text-muted-foreground">
                These seats/tickets have been released back on sale. Payment is disabled for expired
                holds.
              </p>
            </div>
            <Button asChild variant="default" size="sm">
              <Link to="/shows/$showId/select" params={{ showId: hold.showId }}>
                Select Seats Again
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {hold.status === "RELEASED" && (
        <Card className="border-amber-500/40 bg-amber-500/10">
          <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <h2 className="font-bold">Hold Released</h2>
              <p className="text-xs text-muted-foreground">
                You released this reservation. Pick seats or tickets again whenever you&apos;re
                ready.
              </p>
            </div>
            <Button asChild size="sm">
              <Link to="/shows/$showId/select" params={{ showId: hold.showId }}>
                Choose Again
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {hold.status === "CONVERTED" && (
        <Card className="border-emerald-500/40 bg-emerald-500/10">
          <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <h2 className="font-bold">Booking Already Confirmed</h2>
              <p className="text-xs text-muted-foreground">
                This hold has already been converted into a booking. View your QR tickets in My
                Bookings.
              </p>
            </div>
            <Button asChild size="sm">
              <Link to="/bookings">Open My Bookings</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Auth Gate + Terms */}
        <div className="space-y-6 lg:col-span-7">
          {/* Step 1: Checkout Authentication */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                  {user ? (
                    <UserCheck className="h-5 w-5 text-emerald-600" />
                  ) : (
                    <Lock className="h-5 w-5 text-primary" />
                  )}
                  1. Contact &amp; Sign In
                </CardTitle>
                {user && <Badge variant="secondary">{user.role}</Badge>}
              </div>
              <CardDescription>
                {user
                  ? "Your tickets and QR passes will be linked to this account."
                  : "Sign in with your email and password to continue. Your 10-minute hold stays active."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {user ? (
                <div className="flex flex-col justify-between gap-3 rounded-xl border bg-secondary/35 p-4 sm:flex-row sm:items-center">
                  <div className="space-y-0.5 text-sm">
                    <div className="font-bold">{user.displayName}</div>
                    <div className="text-xs text-muted-foreground">
                      {user.phone && <span>{user.phone}</span>}
                      {user.phone && user.email && <span> · </span>}
                      {user.email && <span>{user.email}</span>}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      void logout();
                    }}
                  >
                    Switch Account
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <Button asChild className="gap-2">
                      <Link to="/user" search={{ tab: "login", redirect: `/checkout/${hold.id}` }}>
                        <Mail className="h-4 w-4" />
                        User Sign in
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="gap-2">
                      <Link
                        to="/user"
                        search={{ tab: "register", redirect: `/checkout/${hold.id}` }}
                      >
                        Create User Account
                      </Link>
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Step 2: Terms & Payment Controls */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ShieldCheck className="h-5 w-5 text-primary" />
                2. Review &amp; Pay
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-2.5">
                <Checkbox
                  id="checkout-terms"
                  checked={termsAccepted}
                  onCheckedChange={(checked) => setTermsAccepted(checked === true)}
                  disabled={!isHoldActive}
                />
                <Label
                  htmlFor="checkout-terms"
                  className="text-xs leading-relaxed text-muted-foreground"
                >
                  I agree to the venue entry policies, cancellation rules, and Tiqora{" "}
                  <Link to="/terms" className="font-semibold text-primary hover:underline">
                    Terms of Use
                  </Link>
                  .
                </Label>
              </div>

              {paymentStatusNote && (
                <div
                  role="status"
                  className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-100"
                >
                  {paymentStatusNote}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  size="lg"
                  className="flex-1"
                  disabled={!isHoldActive || paymentBusy}
                  onClick={() => void handleProceedToPayment()}
                >
                  {paymentBusy
                    ? "Processing..."
                    : `Pay Now · $${finalTotal.toLocaleString("en-US")}`}
                </Button>
                {isHoldActive && (
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    disabled={releaseHoldMutation.isPending || paymentBusy}
                    onClick={() => releaseHoldMutation.mutate()}
                  >
                    {releaseHoldMutation.isPending ? "Releasing..." : "Release Hold"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Event & Price Breakdown */}
        <div className="lg:col-span-5">
          <Card className="sticky top-28">
            <CardHeader className="space-y-3 border-b pb-4">
              <div className="flex items-start gap-3">
                {event && (
                  <img
                    src={event.imageUrl}
                    alt={event.title}
                    className="h-16 w-24 shrink-0 rounded-lg object-cover"
                  />
                )}
                <div className="space-y-1">
                  <Badge variant="secondary">{event?.categoryLabel ?? "Show"}</Badge>
                  <CardTitle className="text-base">{event?.title ?? "Order Summary"}</CardTitle>
                  <CardDescription className="text-xs">
                    Hold ID: <span className="font-mono">{hold.id}</span>
                  </CardDescription>
                </div>
              </div>

              <div className="space-y-1 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  <span>{venue ? `${venue.name}, ${venue.city}` : hold.venueId}</span>
                </div>
                {show && (
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-primary" />
                    <span>
                      {show.date} · {show.startTime} · {show.format}
                    </span>
                  </div>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-4 text-sm">
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <Ticket className="h-3.5 w-3.5" />
                  Selected Inventory
                </div>
                {selectedTicketLines.map((line) => (
                  <div key={line.label} className="flex justify-between text-xs sm:text-sm">
                    <span>{line.label}</span>
                    <span>${line.amount.toLocaleString("en-US")}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 border-t pt-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Ticket subtotal</span>
                  <span>${hold.price.subtotal.toLocaleString("en-US")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Convenience fee</span>
                  <span>${hold.price.convenienceFee.toLocaleString("en-US")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax (10% on fee)</span>
                  <span>${hold.price.gst.toLocaleString("en-US")}</span>
                </div>
                {effectiveDiscount > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>Promo discount</span>
                    <span>−${effectiveDiscount.toLocaleString("en-US")}</span>
                  </div>
                )}
                <div className="flex justify-between border-t pt-2.5 text-base font-extrabold">
                  <span>Final payable</span>
                  <span>${finalTotal.toLocaleString("en-US")}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
