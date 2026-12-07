import { Minus, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ticketAvailability } from "@/lib/tiqora/booking-math";
import type { TicketType } from "@/lib/tiqora/types";

interface TicketQuantityPickerProps {
  ticketTypes: TicketType[];
  quantities: Record<string, number>;
  onChangeQuantity: (ticketId: string, nextQuantity: number) => void;
}

export function TicketQuantityPicker({
  ticketTypes,
  quantities,
  onChangeQuantity,
}: TicketQuantityPickerProps) {
  if (ticketTypes.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
        No ticket categories are configured for this show yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {ticketTypes.map((ticket) => {
        const available = ticketAvailability(ticket);
        const currentQty = quantities[ticket.id] ?? 0;
        const maxSelectable = Math.min(available, ticket.perCustomerLimit);
        const isSoldOut = available <= 0;

        return (
          <Card
            key={ticket.id}
            className={currentQty > 0 ? "border-primary/60 bg-primary/5" : undefined}
          >
            <CardContent className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold">{ticket.name}</h3>
                  {isSoldOut ? (
                    <Badge variant="destructive">Sold Out</Badge>
                  ) : available <= 15 ? (
                    <Badge variant="secondary" className="text-amber-700 dark:text-amber-300">
                      Only {available} left
                    </Badge>
                  ) : (
                    <Badge variant="outline">{available} available</Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{ticket.description}</p>
                <div className="pt-1 text-sm font-bold text-foreground">
                  ${ticket.price.toLocaleString("en-US")}{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    / ticket · max {ticket.perCustomerLimit} per order
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Decrease ${ticket.name} quantity`}
                  disabled={currentQty <= 0}
                  onClick={() => onChangeQuantity(ticket.id, Math.max(0, currentQty - 1))}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span
                  aria-label={`${ticket.name} quantity`}
                  className="w-8 text-center text-sm font-bold tabular-nums"
                >
                  {currentQty}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Increase ${ticket.name} quantity`}
                  disabled={isSoldOut || currentQty >= maxSelectable}
                  onClick={() =>
                    onChangeQuantity(ticket.id, Math.min(maxSelectable, currentQty + 1))
                  }
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
