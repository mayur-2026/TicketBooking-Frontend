import { Link } from "@tanstack/react-router";
import { Calendar, MapPin, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { EventListing } from "@/lib/tiqora/types";

export function EventCard({ event }: { event: EventListing }) {
  return (
    <Link
      to="/events/$eventId"
      params={{ eventId: event.id }}
      className="group block h-full focus-visible:outline-hidden"
    >
      <Card className="flex h-full flex-col overflow-hidden transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-ring">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
          <img
            src={event.imageUrl}
            alt={event.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
            <Badge className="bg-background/90 text-foreground backdrop-blur hover:bg-background/95">
              {event.categoryLabel}
            </Badge>
          </div>
          {event.rating !== null && (
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1 rounded-md bg-black/75 px-2 py-0.5 text-xs font-semibold text-white backdrop-blur">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              <span>{event.rating.toFixed(1)}</span>
            </div>
          )}
        </div>

        <CardHeader className="flex-1 space-y-1.5 p-4 pb-2">
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="truncate">{event.language}</span>
            <span className="shrink-0 font-medium text-foreground">{event.format}</span>
          </div>
          <CardTitle className="line-clamp-1 text-base transition-colors group-hover:text-primary">
            {event.title}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-2 p-4 pt-0 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="truncate">
              {event.venueNames[0] ?? event.city} · {event.city}
            </span>
          </div>
          <div className="flex items-center justify-between border-t pt-2.5">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              {event.startsOn}
            </span>
            <span className="text-sm font-bold text-foreground">
              From ${event.priceFrom.toLocaleString("en-US")}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
