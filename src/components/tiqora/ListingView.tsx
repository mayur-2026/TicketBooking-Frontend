import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FilterX, Search, SlidersHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cities } from "@/lib/tiqora/catalog";
import type { ListingCategory } from "@/lib/tiqora/types";
import { useTiqora } from "@/lib/tiqora/use-tiqora";
import { EventCard } from "./EventCard";

export type SortOption = "popularity" | "price_asc" | "price_desc" | "date" | "recent";

interface ListingViewProps {
  lockedCategory?: ListingCategory | undefined;
  initialQuery?: string | undefined;
  initialCity?: string | undefined;
  initialVenue?: string | undefined;
  title: string;
  subtitle: string;
}

const PAGE_SIZE = 6;

export function ListingView({
  lockedCategory,
  initialQuery = "",
  initialCity,
  initialVenue = "all",
  title,
  subtitle,
}: ListingViewProps) {
  const {
    api,
    city: contextCity,
    setCity: setContextCity,
    searchQuery,
    setSearchQuery,
  } = useTiqora();

  const [selectedCity, setSelectedCity] = useState<string>(initialCity ?? contextCity);
  const [category, setCategory] = useState<string>(lockedCategory ?? "all");
  const [query, setQuery] = useState<string>(initialQuery || searchQuery);
  const [dateFilter, setDateFilter] = useState<string>("");
  const [languageFilter, setLanguageFilter] = useState<string>("all");
  const [venueFilter, setVenueFilter] = useState<string>(initialVenue);
  const [formatFilter, setFormatFilter] = useState<string>("all");
  const [maxPrice, setMaxPrice] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("popularity");
  const [page, setPage] = useState<number>(1);

  useEffect(() => {
    setCategory(lockedCategory ?? "all");
    setPage(1);
  }, [lockedCategory]);

  useEffect(() => {
    setQuery(initialQuery);
    setPage(1);
  }, [initialQuery]);

  useEffect(() => {
    if (!initialQuery) return;
    setSearchQuery(initialQuery);
  }, [initialQuery, setSearchQuery]);

  useEffect(() => {
    setQuery(searchQuery);
    setPage(1);
  }, [searchQuery]);

  useEffect(() => {
    if (initialCity) {
      setSelectedCity(initialCity);
      setContextCity(initialCity);
    }
  }, [initialCity, setContextCity]);

  useEffect(() => {
    setSelectedCity(contextCity);
    setPage(1);
  }, [contextCity]);

  useEffect(() => {
    setVenueFilter(initialVenue);
  }, [initialVenue]);

  const {
    data: allEvents = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["events-catalog", api.mode],
    queryFn: () => api.events.list(),
  });

  const publishedEvents = useMemo(
    () => allEvents.filter((event) => event.status === "published"),
    [allEvents],
  );

  const languages = useMemo(() => {
    const set = new Set<string>();
    publishedEvents.forEach((event) => {
      event.language
        .split("·")
        .map((part) => part.trim())
        .filter(Boolean)
        .forEach((part) => set.add(part));
    });
    return Array.from(set).sort();
  }, [publishedEvents]);

  const cityOptions = useMemo(() => {
    const set = new Set<string>(cities);
    publishedEvents.forEach((event) => {
      const trimmed = event.city.trim();
      if (trimmed) set.add(trimmed);
    });
    return Array.from(set);
  }, [publishedEvents]);

  const venueNames = useMemo(() => {
    const set = new Set<string>();
    const normalizedCity = selectedCity.trim().toLowerCase();
    publishedEvents.forEach((event) => {
      if (selectedCity !== "all" && event.city.trim().toLowerCase() !== normalizedCity) return;
      event.venueNames.forEach((v) => set.add(v));
    });
    return Array.from(set).sort();
  }, [publishedEvents, selectedCity]);

  useEffect(() => {
    if (venueFilter !== "all" && !venueNames.includes(venueFilter)) {
      setVenueFilter("all");
    }
  }, [venueFilter, venueNames]);

  const formats = useMemo(() => {
    const set = new Set<string>();
    publishedEvents.forEach((event) => {
      event.format
        .split("·")
        .map((part) => part.trim())
        .filter(Boolean)
        .forEach((part) => set.add(part));
    });
    return Array.from(set).sort();
  }, [publishedEvents]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const maxPriceNum = maxPrice === "all" ? null : Number(maxPrice);

    const normalizedSelectedCity = selectedCity.trim().toLowerCase();

    const matches = publishedEvents.filter((event) => {
      if (selectedCity !== "all" && event.city.trim().toLowerCase() !== normalizedSelectedCity) {
        return false;
      }
      if (category !== "all" && event.category !== category) return false;
      if (dateFilter && event.startsOn !== dateFilter) return false;
      if (
        languageFilter !== "all" &&
        !event.language.toLowerCase().includes(languageFilter.toLowerCase())
      ) {
        return false;
      }
      if (venueFilter !== "all" && !event.venueNames.includes(venueFilter)) return false;
      if (
        formatFilter !== "all" &&
        !event.format.toLowerCase().includes(formatFilter.toLowerCase())
      ) {
        return false;
      }
      if (maxPriceNum !== null && event.priceFrom > maxPriceNum) return false;
      if (q) {
        const haystack = [
          event.title,
          event.description,
          event.city,
          event.categoryLabel,
          event.language,
          event.format,
          ...event.venueNames,
          ...event.artists,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...matches].sort((a, b) => {
      switch (sortBy) {
        case "price_asc":
          return a.priceFrom - b.priceFrom;
        case "price_desc":
          return b.priceFrom - a.priceFrom;
        case "date":
          return a.startsOn.localeCompare(b.startsOn);
        case "recent":
          return b.startsOn.localeCompare(a.startsOn);
        case "popularity":
        default: {
          const scoreA = (a.featured ? 100 : 0) + (a.rating ?? 0);
          const scoreB = (b.featured ? 100 : 0) + (b.rating ?? 0);
          return scoreB - scoreA;
        }
      }
    });
  }, [
    publishedEvents,
    selectedCity,
    category,
    dateFilter,
    languageFilter,
    venueFilter,
    formatFilter,
    maxPrice,
    query,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const hasActiveFilters =
    selectedCity !== "all" ||
    (!lockedCategory && category !== "all") ||
    query.trim() !== "" ||
    dateFilter !== "" ||
    languageFilter !== "all" ||
    venueFilter !== "all" ||
    formatFilter !== "all" ||
    maxPrice !== "all";

  function clearFilters() {
    setSelectedCity("all");
    setContextCity("all");
    if (!lockedCategory) setCategory("all");
    setQuery("");
    setSearchQuery("");
    setDateFilter("");
    setLanguageFilter("all");
    setVenueFilter("all");
    setFormatFilter("all");
    setMaxPrice("all");
    setSortBy("popularity");
    setPage(1);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
            <Badge variant="secondary">{filtered.length} found</Badge>
          </div>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedCity !== "all" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedCity("all");
                setContextCity("all");
                setPage(1);
              }}
            >
              Showing: {selectedCity} (Show All Cities)
            </Button>
          )}
          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="gap-1.5"
            >
              <FilterX className="h-4 w-4" />
              Clear filters
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <Label htmlFor="filter-search" className="text-xs">
              Search
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="filter-search"
                placeholder="Title, artist, venue..."
                value={query}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuery(val);
                  setSearchQuery(val);
                  setPage(1);
                }}
                className="h-9 pl-8 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">City</Label>
            <Select
              value={selectedCity}
              onValueChange={(val) => {
                setSelectedCity(val);
                setContextCity(val);
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Filter by city" className="h-9 text-sm">
                <SelectValue placeholder="All cities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All US Cities</SelectItem>
                {cityOptions.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {!lockedCategory && (
            <div className="space-y-1">
              <Label className="text-xs">Category</Label>
              <Select
                value={category}
                onValueChange={(val) => {
                  setCategory(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  <SelectItem value="movies">Movies</SelectItem>
                  <SelectItem value="shows">Theatre &amp; Shows</SelectItem>
                  <SelectItem value="events">Events &amp; Festivals</SelectItem>
                  <SelectItem value="concerts">Concerts</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1">
            <Label htmlFor="filter-date" className="text-xs">
              Date
            </Label>
            <Input
              id="filter-date"
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 text-sm"
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Language</Label>
            <Select
              value={languageFilter}
              onValueChange={(val) => {
                setLanguageFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="All languages" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All languages</SelectItem>
                {languages.map((lang) => (
                  <SelectItem key={lang} value={lang}>
                    {lang}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Max Price</Label>
            <Select
              value={maxPrice}
              onValueChange={(val) => {
                setMaxPrice(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="Any price" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any price</SelectItem>
                <SelectItem value="25">Up to $25</SelectItem>
                <SelectItem value="50">Up to $50</SelectItem>
                <SelectItem value="100">Up to $100</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Venue</Label>
            <Select
              value={venueFilter}
              onValueChange={(val) => {
                setVenueFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="All venues" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All venues</SelectItem>
                {venueNames.map((v) => (
                  <SelectItem key={v} value={v}>
                    {v}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Format</Label>
            <Select
              value={formatFilter}
              onValueChange={(val) => {
                setFormatFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="All formats" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All formats</SelectItem>
                {formats.map((f) => (
                  <SelectItem key={f} value={f}>
                    {f}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs flex items-center gap-1">
              <SlidersHorizontal className="h-3 w-3" />
              Sort by
            </Label>
            <Select value={sortBy} onValueChange={(val) => setSortBy(val as SortOption)}>
              <SelectTrigger className="h-9 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="popularity">Popularity</SelectItem>
                <SelectItem value="price_asc">Price: Low to High</SelectItem>
                <SelectItem value="price_desc">Price: High to Low</SelectItem>
                <SelectItem value="date">Date (Soonest)</SelectItem>
                <SelectItem value="recent">Recently Added</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Card key={idx} className="overflow-hidden">
              <Skeleton className="aspect-[16/10] w-full" />
              <div className="space-y-2 p-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </Card>
          ))}
        </div>
      ) : isError ? (
        <Card>
          <CardContent className="space-y-3 py-10 text-center">
            <p className="text-sm text-destructive">We couldn&apos;t load listings right now.</p>
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : paginated.length === 0 ? (
        <Card>
          <CardContent className="space-y-3 py-12 text-center">
            <p className="text-base font-semibold">No matching movies, shows, or events</p>
            <p className="text-sm text-muted-foreground">
              Try clearing one or more filters or switching to All Cities.
            </p>
            <Button variant="outline" onClick={clearFilters}>
              Reset all filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {paginated.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="px-2 text-xs text-muted-foreground">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
