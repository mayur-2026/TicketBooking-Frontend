import { useMemo } from "react";
import { Monitor } from "lucide-react";
import type { Seat } from "@/lib/tiqora/types";

interface SeatMapPickerProps {
  seats: Seat[];
  selectedSeatIds: string[];
  onToggleSeat: (seatId: string) => void;
  isCinema?: boolean | undefined;
}

interface RowGroup {
  row: string;
  section: string;
  price: number;
  seats: Seat[];
}

export function SeatMapPicker({
  seats,
  selectedSeatIds,
  onToggleSeat,
  isCinema = true,
}: SeatMapPickerProps) {
  const rowGroups = useMemo(() => {
    const byRow = new Map<string, Seat[]>();
    seats.forEach((seat) => {
      const list = byRow.get(seat.row) ?? [];
      list.push(seat);
      byRow.set(seat.row, list);
    });

    const groups: RowGroup[] = [];
    Array.from(byRow.entries())
      .sort(([rowA], [rowB]) => rowA.localeCompare(rowB))
      .forEach(([row, rowSeats]) => {
        const sorted = [...rowSeats].sort((a, b) => a.number - b.number);
        const first = sorted[0];
        if (!first) return;
        groups.push({
          row,
          section: first.section,
          price: first.price,
          seats: sorted,
        });
      });

    return groups;
  }, [seats]);

  if (seats.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
        No seat layout has been configured for this show yet.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-4 rounded-xl border bg-card px-4 py-3 text-xs">
        <span className="inline-flex items-center gap-2">
          <span className="h-4 w-4 rounded border-2 border-emerald-600 bg-emerald-500/15" />
          Available
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-4 w-4 rounded border border-primary bg-primary" />
          Selected
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-4 w-4 rounded border border-amber-500 bg-amber-400/50" />
          Held (10 min)
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-4 w-4 rounded border border-muted-foreground/30 bg-muted" />
          Booked
        </span>
      </div>

      {/* Screen / Stage Indicator */}
      <div className="mx-auto max-w-md space-y-1.5 text-center">
        <div className="mx-auto flex h-7 items-center justify-center gap-2 rounded-t-full border-t-4 border-primary/70 bg-gradient-to-b from-primary/15 to-transparent text-xs font-semibold tracking-widest text-muted-foreground uppercase">
          <Monitor className="h-3.5 w-3.5 text-primary" />
          {isCinema ? "Screen This Way" : "Stage This Way"}
        </div>
      </div>

      {/* Rows */}
      <div className="overflow-x-auto pb-2">
        <div className="mx-auto min-w-[460px] max-w-2xl space-y-2.5">
          {rowGroups.map((group, idx) => {
            const prevGroup = rowGroups[idx - 1];
            const showTierHeader =
              !prevGroup || prevGroup.section !== group.section || prevGroup.price !== group.price;

            return (
              <div key={group.row} className="space-y-2">
                {showTierHeader && (
                  <div className="flex items-center justify-between border-b pb-1 pt-2 text-xs font-semibold text-muted-foreground">
                    <span>{group.section}</span>
                    <span className="text-foreground">${group.price}</span>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <span className="w-6 shrink-0 text-center text-xs font-bold text-muted-foreground">
                    {group.row}
                  </span>

                  <div className="flex flex-1 flex-wrap justify-center gap-1.5">
                    {group.seats.map((seat) => {
                      const isSelected = selectedSeatIds.includes(seat.id);
                      const isDisabled = seat.status === "HELD" || seat.status === "BOOKED";

                      let seatClasses =
                        "border-emerald-600/70 bg-emerald-500/10 text-emerald-900 hover:bg-emerald-500/25 dark:text-emerald-200 cursor-pointer";
                      if (seat.status === "BOOKED") {
                        seatClasses =
                          "border-muted-foreground/20 bg-muted text-muted-foreground/50 cursor-not-allowed";
                      } else if (seat.status === "HELD") {
                        seatClasses =
                          "border-amber-500/70 bg-amber-400/35 text-amber-900 dark:text-amber-200 cursor-not-allowed";
                      } else if (isSelected) {
                        seatClasses =
                          "border-primary bg-primary text-primary-foreground shadow-sm cursor-pointer";
                      }

                      return (
                        <button
                          key={seat.id}
                          type="button"
                          disabled={isDisabled}
                          aria-pressed={isSelected}
                          aria-label={`Seat ${seat.id}, ${seat.section}, $${seat.price}, ${seat.status}`}
                          title={`${seat.id} · ${seat.section} · $${seat.price} (${seat.status})`}
                          onClick={() => onToggleSeat(seat.id)}
                          className={`flex h-8 w-8 items-center justify-center rounded-md border text-[11px] font-semibold transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${seatClasses}`}
                        >
                          {seat.number}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
