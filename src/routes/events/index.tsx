import { createFileRoute } from "@tanstack/react-router";
import { ListingView } from "@/components/tiqora/ListingView";

export const Route = createFileRoute("/events/")({
  head: () => ({
    meta: [
      { title: "Events & Festivals — Tiqora" },
      { name: "description", content: "Find weekend festivals, art gatherings, and city events." },
    ],
  }),
  component: () => (
    <ListingView
      lockedCategory="events"
      title="Events & Festivals"
      subtitle="Weekend festivals, cultural experiences, and curated city gatherings."
    />
  ),
});
