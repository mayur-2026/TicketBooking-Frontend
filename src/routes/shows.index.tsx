import { createFileRoute } from "@tanstack/react-router";
import { ListingView } from "@/components/tiqora/ListingView";

export const Route = createFileRoute("/shows/")({
  head: () => ({
    meta: [
      { title: "Theatre & Stage Shows — Tiqora" },
      { name: "description", content: "Discover theatre plays and seated stage shows on Tiqora." },
    ],
  }),
  component: () => (
    <ListingView
      lockedCategory="shows"
      title="Theatre & Shows"
      subtitle="Reserved-seat stage dramas, comedy specials, and auditorium performances."
    />
  ),
});
