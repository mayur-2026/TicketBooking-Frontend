import { createFileRoute } from "@tanstack/react-router";
import { ListingView } from "@/components/tiqora/ListingView";

export const Route = createFileRoute("/movies")({
  head: () => ({
    meta: [
      { title: "Movies — Tiqora" },
      {
        name: "description",
        content: "Browse 2D, 3D, and IMAX movies playing in cinemas near you.",
      },
    ],
  }),
  component: () => (
    <ListingView
      lockedCategory="movies"
      title="Movies"
      subtitle="Book cinema tickets across 2D, 3D, and IMAX formats."
    />
  ),
});
