import { useMemo } from "react";
import { Monitor } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { buildSeatsFromTemplate, type VenueSeatLayoutTemplate } from "@/lib/tiqora/seat-layout";

interface SeatLayoutBuilderProps {
  template: VenueSeatLayoutTemplate;
  onChange: (next: VenueSeatLayoutTemplate) => void;
}

export function SeatLayoutBuilder({ template, onChange }: SeatLayoutBuilderProps) {
  const generatedSeats = useMemo(() => buildSeatsFromTemplate(template), [template]);
  const rowLetters = useMemo(
    () =>
      Array.from({ length: Math.min(20, Math.max(1, template.rowsCount)) }, (_, i) =>
        String.fromCharCode(65 + i),
      ),
    [template.rowsCount],
  );

  function updateTier(
    index: number,
    patch: Partial<{ name: string; price: number; rowCount: number }>,
  ) {
    const nextTiers = template.tiers.map((tier, idx) =>
      idx === index ? { ...tier, ...patch } : tier,
    );
    onChange({ ...template, tiers: nextTiers });
  }

  function toggleBlockedSeat(seatId: string) {
    const blocked = new Set(template.blockedSeatIds);
    if (blocked.has(seatId)) blocked.delete(seatId);
    else blocked.add(seatId);
    onChange({ ...template, blockedSeatIds: Array.from(blocked) });
  }

  const seatsPerRow = Math.min(24, Math.max(1, template.seatsPerRow));

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="layout-screen" className="text-xs">
            Screen / Hall Name
          </Label>
          <Input
            id="layout-screen"
            value={template.screenName}
            onChange={(e) => onChange({ ...template, screenName: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="layout-rows" className="text-xs">
            Rows (A–{rowLetters[rowLetters.length - 1]})
          </Label>
          <Input
            id="layout-rows"
            type="number"
            min={1}
            max={20}
            value={template.rowsCount}
            onChange={(e) =>
              onChange({
                ...template,
                rowsCount: Math.min(20, Math.max(1, Number(e.target.value) || 1)),
              })
            }
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="layout-cols" className="text-xs">
            Seats per Row
          </Label>
          <Input
            id="layout-cols"
            type="number"
            min={1}
            max={24}
            value={template.seatsPerRow}
            onChange={(e) =>
              onChange({
                ...template,
                seatsPerRow: Math.min(24, Math.max(1, Number(e.target.value) || 1)),
              })
            }
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Section Pricing Tiers
          </span>
          <Badge variant="secondary">{generatedSeats.length} active seats</Badge>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {template.tiers.map((tier, idx) => (
            <div key={idx} className="grid grid-cols-3 gap-2 rounded-lg border p-2.5">
              <div className="space-y-1">
                <Label className="text-[11px]">Section</Label>
                <Input
                  value={tier.name}
                  onChange={(e) => updateTier(idx, { name: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Price ($)</Label>
                <Input
                  type="number"
                  min={0}
                  value={tier.price}
                  onChange={(e) =>
                    updateTier(idx, { price: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Rows</Label>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={tier.rowCount}
                  onChange={(e) =>
                    updateTier(idx, { rowCount: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="h-8 text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live Preview */}
      <div className="rounded-xl border bg-secondary/20 p-4 space-y-3">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5 font-semibold text-foreground">
            <Monitor className="h-3.5 w-3.5 text-primary" />
            {template.screenName} Preview
          </span>
          <span>Click any seat to mark unavailable / aisle gap</span>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[380px] space-y-1.5">
            {rowLetters.map((row) => {
              const rowSeats = generatedSeats.filter((s) => s.row === row);
              const sample = rowSeats[0];
              return (
                <div key={row} className="flex items-center gap-2">
                  <span className="w-5 text-center text-[11px] font-bold text-muted-foreground">
                    {row}
                  </span>
                  <div className="flex flex-1 flex-wrap justify-center gap-1">
                    {Array.from({ length: seatsPerRow }, (_, i) => {
                      const seatId = `${row}${i + 1}`;
                      const blocked = template.blockedSeatIds.includes(seatId);
                      return (
                        <button
                          key={seatId}
                          type="button"
                          onClick={() => toggleBlockedSeat(seatId)}
                          title={blocked ? `${seatId} (Disabled — click to restore)` : `${seatId}`}
                          className={`h-6 w-6 rounded border text-[10px] font-semibold cursor-pointer ${
                            blocked
                              ? "border-dashed border-muted-foreground/30 bg-muted/40 text-muted-foreground/40"
                              : "border-emerald-600/60 bg-emerald-500/15 text-emerald-900 dark:text-emerald-200"
                          }`}
                        >
                          {i + 1}
                        </button>
                      );
                    })}
                  </div>
                  <span className="w-24 truncate text-right text-[10px] text-muted-foreground">
                    {sample ? `${sample.section} $${sample.price}` : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
