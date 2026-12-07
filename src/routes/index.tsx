import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Building2, Film, MapPin, Music, Sparkles, Theater } from "lucide-react";
import { EventCard } from "@/components/tiqora/EventCard";
import { HeroCarousel } from "@/components/tiqora/HeroCarousel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { EventListing, ListingCategory } from "@/lib/tiqora/types";
import { useTiqora } from "@/lib/tiqora/use-tiqora";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Tiqora — Book Movies, Shows, Events & Concerts" },
      {
        name: "description",
        content:
          "Pick your city and book tickets for movies, theatre shows, festivals, and concerts on Tiqora.",
      },
    ],
  }),
  component: HomePage,
});

const CATEGORY_CARDS: Array<{
  key: ListingCategory;
  label: string;
  description: string;
  to: "/movies" | "/shows" | "/events" | "/concerts";
  icon: typeof Film;
}> = [
  {
    key: "movies",
    label: "Movies",
    description: "2D, IMAX & regional cinema",
    to: "/movies",
    icon: Film,
  },
  {
    key: "shows",
    label: "Shows",
    description: "Theatre, plays & stage",
    to: "/shows",
    icon: Theater,
  },
  {
    key: "events",
    label: "Events",
    description: "Festivals, food & culture",
    to: "/events",
    icon: Sparkles,
  },
  {
    key: "concerts",
    label: "Concerts",
    description: "Live music & open-air sets",
    to: "/concerts",
    icon: Music,
  },
];

function SectionHeader({
  title,
  subtitle,
  to,
}: {
  title: string;
  subtitle: string;
  to: "/movies" | "/shows" | "/events" | "/concerts" | "/explore";
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{title}</h2>
        <p className="text-xs text-muted-foreground sm:text-sm">{subtitle}</p>
      </div>
      <Button asChild variant="ghost" size="sm" className="gap-1 text-primary">
        <Link to={to}>
          See all
          <ArrowRight className="h-4 w-4" />
        </Link>
      </Button>
    </div>
  );
}

function EventRow({
  title,
  subtitle,
  items,
  to,
}: {
  title: string;
  subtitle: string;
  items: EventListing[];
  to: "/movies" | "/shows" | "/events" | "/concerts" | "/explore";
}) {
  if (items.length === 0) return null;

  return (
    <section className="space-y-4">
      <SectionHeader title={title} subtitle={subtitle} to={to} />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((event) => (
          <EventCard key={event.id} event={event} />
        ))}
      </div>
    </section>
  );
}

function HomePage() {
  const { api, city, setCity } = useTiqora();
  const isAllCities = city === "all";

  const { data: allEvents = [], isLoading: eventsLoading } = useQuery({
    queryKey: ["home-events", api.mode],
    queryFn: () => api.events.list(),
  });

  const { data: cityVenues = [] } = useQuery({
    queryKey: ["home-venues", api.mode, city],
    queryFn: () => api.venues.list(isAllCities ? undefined : { city }),
  });

  const publishedEvents = useMemo(
    () => allEvents.filter((event) => event.status === "published"),
    [allEvents],
  );

  const cityEvents = useMemo(() => {
    if (isAllCities) return publishedEvents;
    const normalized = city.trim().toLowerCase();
    return publishedEvents.filter((event) => event.city.trim().toLowerCase() === normalized);
  }, [publishedEvents, city, isAllCities]);

  const heroItems = useMemo(() => {
    const featuredInCity = cityEvents.filter((e) => e.featured);
    if (featuredInCity.length > 0) return featuredInCity;
    return cityEvents;
  }, [cityEvents]);

  const movies = useMemo(() => cityEvents.filter((e) => e.category === "movies"), [cityEvents]);
  const shows = useMemo(() => cityEvents.filter((e) => e.category === "shows"), [cityEvents]);
  const events = useMemo(() => cityEvents.filter((e) => e.category === "events"), [cityEvents]);
  const concerts = useMemo(() => cityEvents.filter((e) => e.category === "concerts"), [cityEvents]);

  const recommendedElsewhere = useMemo(() => {
    if (isAllCities) return [];
    const normalized = city.trim().toLowerCase();
    return publishedEvents.filter((e) => e.city.trim().toLowerCase() !== normalized).slice(0, 3);
  }, [publishedEvents, city, isAllCities]);

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6">
      {eventsLoading ? (
        <Skeleton className="h-[340px] w-full rounded-2xl" />
      ) : (
        <HeroCarousel items={heroItems} />
      )}

      <section aria-label="Browse by category" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {CATEGORY_CARDS.map(({ key, label, description, to, icon: Icon }) => {
          const cityCount = cityEvents.filter((e) => e.category === key).length;
          return (
            <Link key={key} to={to} className="group block">
              <Card className="h-full transition-all group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <CardTitle className="text-base">{label}</CardTitle>
                      <CardDescription className="text-xs">{description}</CardDescription>
                    </div>
                  </div>
                  <Badge variant="secondary">{cityCount}</Badge>
                </CardHeader>
              </Card>
            </Link>
          );
        })}
      </section>

      {!eventsLoading && cityEvents.length === 0 && !isAllCities && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-between gap-4 py-8 text-center sm:flex-row sm:text-left">
            <div className="space-y-1">
              <h2 className="text-lg font-bold">No listings scheduled in {city} yet</h2>
              <p className="text-sm text-muted-foreground">
                Switch your city to New York, Los Angeles, Chicago, or Austin—or browse all US
                cities.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => setCity("all")}>
                Show All US Cities
              </Button>
              <Button asChild>
                <Link to="/explore">Browse All Cities</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <EventRow
        title={isAllCities ? "Popular Movies" : `Recommended Movies in ${city}`}
        subtitle="Now showing in cinemas near you"
        items={movies}
        to="/movies"
      />

      <EventRow
        title={isAllCities ? "Popular Theatre & Shows" : `Popular Shows in ${city}`}
        subtitle="Stage plays, drama, and live theatre"
        items={shows}
        to="/shows"
      />

      <EventRow
        title={isAllCities ? "Trending Festivals & Events" : `Trending Events in ${city}`}
        subtitle="Weekend festivals, exhibitions, and city gatherings"
        items={events}
        to="/events"
      />

      <EventRow
        title={isAllCities ? "Featured Concerts" : `Concerts in ${city}`}
        subtitle="Live music, acoustic nights, and open-air sets"
        items={concerts}
        to="/concerts"
      />

      {cityVenues.length > 0 && (
        <section className="space-y-4">
          <SectionHeader
            title={isAllCities ? "Featured Venues" : `Popular Venues in ${city}`}
            subtitle="Cinemas, auditoriums, and live spaces"
            to="/explore"
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cityVenues.map((venue) => (
              <Link
                key={venue.id}
                to="/explore"
                search={{ venue: venue.name }}
                className="group block"
              >
                <Card className="h-full transition-colors group-hover:border-primary/40">
                  <CardHeader className="space-y-1.5 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline">{venue.kind}</Badge>
                      <Building2 className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                    </div>
                    <CardTitle className="text-sm font-bold group-hover:text-primary">
                      {venue.name}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-1 text-xs">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{venue.address}</span>
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {recommendedElsewhere.length > 0 && (
        <EventRow
          title="Recommended Experiences Across the US"
          subtitle="Worth travelling for in nearby cities"
          items={recommendedElsewhere}
          to="/explore"
        />
      )}
    </div>
  );
}
