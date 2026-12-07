import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Calendar, ChevronLeft, ChevronRight, MapPin, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { EventListing } from "@/lib/tiqora/types";

export function HeroCarousel({ items }: { items: EventListing[] }) {
  const [index, setIndex] = useState(0);

  const slideSignature = items.map((item) => item.id).join(",");

  useEffect(() => {
    setIndex(0);
  }, [slideSignature]);

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % items.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [items.length]);

  if (items.length === 0) return null;

  const active = items[index % items.length];
  if (!active) return null;

  const goPrev = () => setIndex((prev) => (prev - 1 + items.length) % items.length);
  const goNext = () => setIndex((prev) => (prev + 1) % items.length);

  return (
    <section
      aria-label="Featured events"
      className="relative overflow-hidden rounded-2xl border bg-slate-950 text-white shadow-lg"
    >
      <div className="grid min-h-[340px] md:grid-cols-12">
        <div className="relative z-10 flex flex-col justify-between gap-6 p-6 sm:p-8 md:col-span-6 lg:p-10">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-primary text-primary-foreground">Featured</Badge>
              <Badge variant="outline" className="border-white/25 text-white">
                {active.categoryLabel}
              </Badge>
              {active.rating !== null && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {active.rating.toFixed(1)}
                </span>
              )}
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">{active.title}</h1>
            <p className="line-clamp-3 text-sm text-slate-300 sm:text-base">{active.description}</p>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300 sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-primary" />
                {active.venueNames[0] ?? active.city}, {active.city}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-primary" />
                {active.startsOn} · {active.format}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="gap-2">
                <Link to="/events/$eventId" params={{ eventId: active.id }}>
                  Book from ${active.priceFrom.toLocaleString("en-US")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>

              {items.length > 1 && (
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Previous featured event"
                    onClick={goPrev}
                    className="h-9 w-9 border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Next featured event"
                    onClick={goNext}
                    className="h-9 w-9 border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="relative min-h-[220px] md:col-span-6">
          <img
            src={active.imageUrl}
            alt={active.title}
            className="h-full w-full object-cover object-center"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent md:bg-gradient-to-r" />
        </div>
      </div>

      {items.length > 1 && (
        <div
          className="absolute right-4 bottom-4 z-20 flex items-center gap-1.5"
          role="tablist"
          aria-label="Carousel slides"
        >
          {items.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={idx === index % items.length}
              aria-label={`Show ${slide.title}`}
              onClick={() => setIndex(idx)}
              className={`h-2 rounded-full transition-all ${
                idx === index % items.length
                  ? "w-6 bg-primary"
                  : "w-2 bg-white/50 hover:bg-white/80"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
