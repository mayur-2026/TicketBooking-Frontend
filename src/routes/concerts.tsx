import { createFileRoute } from "@tanstack/react-router";
import { ListingView } from "@/components/tiqora/ListingView";

export const Route = createFileRoute("/concerts")({
  head: () => ({
    meta: [
      { title: "Concerts & Live Music — Tiqora" },
      { name: "description", content: "Book VIP, Premium, and General passes for live concerts." },
    ],
  }),
  component: () => (
    <ListingView
      lockedCategory="concerts"
      title="Concerts & Live Music"
      subtitle="Open-air concerts, intimate jazz nights, and live touring artists."
    />
  ),
});
