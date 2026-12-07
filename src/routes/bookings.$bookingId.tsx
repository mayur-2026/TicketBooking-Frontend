import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Download,
  Mail,
  MapPin,
  Printer,
  Ticket,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { CancelBookingDialog } from "@/components/tiqora/CancelBookingDialog";
import { QrCodeImage } from "@/components/tiqora/QrCodeSvg";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TiqoraApiError } from "@/lib/tiqora/api";
import type { BookingRecord } from "@/lib/tiqora/types";
import { useTiqora } from "@/lib/tiqora/use-tiqora";

export const Route = createFileRoute("/bookings/$bookingId")({
  head: () => ({
    meta: [
      { title: "Booking Confirmation & QR Tickets — Tiqora" },
      {
        name: "description",
        content: "View your Tiqora booking reference, QR entry passes, and receipt.",
      },
    ],
  }),
  component: BookingDetailPage,
});

function triggerTextDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function downloadReceiptText(booking: BookingRecord) {
  const lines = [
    "TIQORA BOOKING RECEIPT",
    "======================",
    `Reference: ${booking.reference}`,
    `Status: ${booking.status.toUpperCase()}`,
    `Payment Status: ${booking.paymentStatus}`,
    `Event: ${booking.eventTitle}`,
    `Venue: ${booking.venueName}, ${booking.venueAddress}, ${booking.city}`,
    `Schedule: ${booking.showDate} at ${booking.showTime} (${booking.format})`,
    "",
    "Tickets:",
    ...booking.tickets.map((t, i) => `  ${i + 1}. ${t.label} [${t.status}]`),
    "",
    `Ticket Subtotal: USD $${booking.price.subtotal}`,
    `Convenience Fee: USD $${booking.price.convenienceFee}`,
    `Tax (10% on fee): USD $${booking.price.gst}`,
    `Discount: USD $${booking.price.discount}`,
    `Total Amount: USD $${booking.price.total}`,
    "",
    `Created At: ${booking.createdAt}`,
  ];
  triggerTextDownload(`tiqora-receipt-${booking.reference}.txt`, lines.join("\n"), "text/plain");
}

function downloadTicketPassHtml(booking: BookingRecord) {
  const ticketRows = booking.tickets
    .map(
      (t) =>
        `<div style="border:1px solid #e2e8f0;padding:12px;border-radius:8px;margin-bottom:10px;">
          <strong>${t.label}</strong> · Status: ${t.status.toUpperCase()}<br/>
          <small style="color:#64748b;font-family:monospace;">Token: ${t.qrToken}</small>
        </div>`,
    )
    .join("");

  const html = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>Tiqora Ticket ${booking.reference}</title></head>
<body style="font-family:system-ui,sans-serif;max-width:640px;margin:24px auto;padding:16px;color:#0f172a;">
  <h1 style="margin:0 0 4px;">Tiqora Ticket Pass</h1>
  <p style="margin:0 0 16px;color:#475569;">Ref: <strong>${booking.reference}</strong> · ${booking.status.toUpperCase()}</p>
  <div style="border:1px solid #cbd5e1;border-radius:12px;padding:16px;margin-bottom:16px;">
    <h2 style="margin:0 0 6px;">${booking.eventTitle}</h2>
    <p style="margin:0 0 4px;">${booking.venueName}, ${booking.venueAddress}, ${booking.city}</p>
    <p style="margin:0;">${booking.showDate} · ${booking.showTime} · ${booking.format}</p>
  </div>
  <h3>Individual Passes (${booking.tickets.length})</h3>
  ${ticketRows}
</body>
</html>`;
  triggerTextDownload(`tiqora-ticket-${booking.reference}.html`, html, "text/html");
}

function BookingDetailPage() {
  const { bookingId } = Route.useParams();
  const { api } = useTiqora();
  const queryClient = useQueryClient();
  const [cancelOpen, setCancelOpen] = useState(false);

  const bookingQuery = useQuery({
    queryKey: ["booking-detail", api.mode, bookingId],
    queryFn: () => api.bookings.get(bookingId),
    retry: false,
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => api.bookings.cancel(id),
    onSuccess: (updated) => {
      setCancelOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["booking-detail", api.mode, updated.id] });
      void queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["show-detail", api.mode, updated.showId] });
      toast.success(`Booking ${updated.reference} cancelled.`);
    },
    onError: (err) => {
      toast.error(err instanceof TiqoraApiError ? err.message : "Could not cancel booking.");
    },
  });

  if (bookingQuery.isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (bookingQuery.isError || !bookingQuery.data) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <Card>
          <CardContent className="space-y-4 py-10">
            <h1 className="text-2xl font-bold">Booking not found</h1>
            <p className="text-sm text-muted-foreground">
              This booking could not be loaded or belongs to another account.
            </p>
            <Button asChild>
              <Link to="/bookings">Back to My Bookings</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const booking = bookingQuery.data;
  const canCancel = booking.status === "confirmed";

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1.5 text-muted-foreground">
          <Link to="/bookings">
            <ArrowLeft className="h-4 w-4" />
            All Bookings
          </Link>
        </Button>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => downloadTicketPassHtml(booking)}
          >
            <Download className="h-4 w-4" />
            Download Ticket
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => downloadReceiptText(booking)}
          >
            <Download className="h-4 w-4" />
            Receipt
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" />
            Print / PDF
          </Button>
          {canCancel && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="gap-1.5"
              onClick={() => setCancelOpen(true)}
            >
              <XCircle className="h-4 w-4" />
              Cancel Booking
            </Button>
          )}
        </div>
      </div>

      {/* Confirmation Summary */}
      <Card>
        <CardHeader className="border-b">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                {booking.status === "cancelled" || booking.status === "refunded" ? (
                  <Badge variant="destructive">{booking.status.toUpperCase()}</Badge>
                ) : (
                  <Badge className="gap-1 bg-emerald-600 text-white hover:bg-emerald-600">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Booking Confirmed
                  </Badge>
                )}
                <Badge variant="outline">Payment: {booking.paymentStatus.replace("_", " ")}</Badge>
              </div>
              <CardTitle className="text-2xl">{booking.eventTitle}</CardTitle>
              <CardDescription className="font-mono text-xs">
                Booking Reference: {booking.reference}
              </CardDescription>
            </div>
            <img
              src={booking.eventImage}
              alt={booking.eventTitle}
              className="h-20 w-32 rounded-lg object-cover"
            />
          </div>
        </CardHeader>
        <CardContent className="grid gap-6 pt-5 sm:grid-cols-2">
          <div className="space-y-2 text-sm">
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div>
                <div className="font-semibold">{booking.venueName}</div>
                <div className="text-xs text-muted-foreground">
                  {booking.venueAddress}, {booking.city}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-primary" />
              <span>
                {booking.showDate} · {booking.showTime} ({booking.format})
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Mail className="h-3.5 w-3.5 shrink-0" />
              <span>Notifications: Confirmation dispatched</span>
            </div>
          </div>

          <div className="space-y-1.5 rounded-xl border bg-secondary/25 p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Ticket subtotal</span>
              <span>${booking.price.subtotal.toLocaleString("en-US")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Convenience fee</span>
              <span>${booking.price.convenienceFee.toLocaleString("en-US")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tax (10% on fee)</span>
              <span>${booking.price.gst.toLocaleString("en-US")}</span>
            </div>
            <div className="flex justify-between border-t pt-2 font-bold">
              <span>Total</span>
              <span>${booking.price.total.toLocaleString("en-US")}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Individual QR Tickets */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Ticket className="h-5 w-5 text-primary" />
            Individual QR Tickets ({booking.tickets.length})
          </h2>
          <span className="text-xs text-muted-foreground">
            Each QR contains only an opaque verification token.
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {booking.tickets.map((ticket, index) => {
            const invalidated = ticket.status === "cancelled" || ticket.status === "used";
            return (
              <Card key={ticket.id}>
                <CardContent className="flex items-center justify-between gap-4 p-4">
                  <div className="space-y-1.5">
                    <div className="text-xs text-muted-foreground">
                      Pass {index + 1} of {booking.tickets.length}
                    </div>
                    <div className="text-base font-bold">{ticket.label}</div>
                    <Badge variant={invalidated ? "destructive" : "secondary"}>
                      {ticket.status.toUpperCase()}
                    </Badge>
                    <div className="pt-1 font-mono text-[10px] text-muted-foreground">
                      {ticket.qrToken.slice(0, 18)}…
                    </div>
                  </div>
                  <QrCodeImage
                    token={ticket.qrToken}
                    label={ticket.label}
                    invalidated={invalidated}
                  />
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <CancelBookingDialog
        booking={booking}
        open={cancelOpen}
        isSubmitting={cancelMutation.isPending}
        onOpenChange={setCancelOpen}
        onConfirmCancel={(id) => cancelMutation.mutate(id)}
      />
    </div>
  );
}
