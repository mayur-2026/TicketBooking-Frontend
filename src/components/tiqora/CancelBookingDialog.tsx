import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { BookingRecord } from "@/lib/tiqora/types";

interface CancelBookingDialogProps {
  booking: BookingRecord | null;
  open: boolean;
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirmCancel: (bookingId: string) => void;
}

export function CancelBookingDialog({
  booking,
  open,
  isSubmitting,
  onOpenChange,
  onConfirmCancel,
}: CancelBookingDialogProps) {
  if (!booking) return null;

  const estimatedRefund = booking.price.subtotal;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Cancel Booking {booking.reference}?
          </DialogTitle>
          <DialogDescription>
            Cancelling invalidates all QR tickets for this order and releases the seats or passes
            back into inventory.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 rounded-lg border bg-secondary/30 p-3.5 text-xs">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Event</span>
            <span className="font-semibold text-foreground">{booking.eventTitle}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Schedule</span>
            <span>
              {booking.showDate} · {booking.showTime}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Total order value</span>
            <span>${booking.price.total.toLocaleString("en-US")}</span>
          </div>
          <div className="flex justify-between border-t pt-2 font-bold text-foreground">
            <span>Estimated refund</span>
            <span>${estimatedRefund.toLocaleString("en-US")} (Ticket subtotal)</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Policy: Convenience fees and taxes on fees are non-refundable. Real gateway refunds are
            processed to the original payment method within 5–7 business days.
          </p>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Keep Booking
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isSubmitting}
            onClick={() => onConfirmCancel(booking.id)}
          >
            {isSubmitting ? "Cancelling..." : "Confirm Cancellation"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
