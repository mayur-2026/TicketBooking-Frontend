import { createFileRoute } from "@tanstack/react-router";
import { ListingView } from "@/components/tiqora/ListingView";

interface ExploreSearch {
  q?: string | undefined;
  city?: string | undefined;
  venue?: string | undefined;
}

export const Route = createFileRoute("/explore")({
  validateSearch: (search: Record<string, unknown>): ExploreSearch => ({
    q: typeof search["q"] === "string" ? search["q"] : undefined,
    city: typeof search["city"] === "string" ? search["city"] : undefined,
    venue: typeof search["venue"] === "string" ? search["venue"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Explore Movies, Shows, Events & Concerts — Tiqora" },
      {
        name: "description",
        content: "Search and filter all movies, theatre shows, events, and concerts on Tiqora.",
      },
    ],
  }),
  component: ExplorePage,
});

function ExplorePage() {
  const { q, city, venue } = Route.useSearch();
  return (
    <ListingView
      initialQuery={q}
      initialCity={city}
      initialVenue={venue}
      title="Explore All Experiences"
      subtitle="Filter by city, date, language, price range, venue, and format."
    />
  );
}
