import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, Ticket, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Tiqora — Entertainment & Event Ticketing" },
      {
        name: "description",
        content: "Learn how Tiqora powers movies, shows, events, and concerts.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight">About Tiqora</h1>
        <p className="text-muted-foreground">
          One unified ticketing platform for movies, theatre shows, live events, and concerts.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <Ticket className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">Two Booking Models</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Exact row-and-seat selection for cinemas and auditoriums, plus flexible pass tiers for
            concerts and festivals.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Zap className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">10-Minute Seat Holds</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Seats and passes are temporarily locked during checkout so nobody else can grab them
            while you pay.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <ShieldCheck className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">Verified QR Entry</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Every confirmed ticket receives a unique opaque QR token validated at venue gates.
          </CardContent>
        </Card>
      </div>

      <Button asChild>
        <Link to="/explore">Explore Events</Link>
      </Button>
    </div>
  );
}
