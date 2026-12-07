import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Use — Tiqora" },
      {
        name: "description",
        content: "Booking terms, 10-minute holds, and refund policies on Tiqora.",
      },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-10 text-sm leading-relaxed text-muted-foreground sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Terms of Use</h1>
      <p>
        Tickets booked through Tiqora are subject to venue entry policies, show schedules, and
        applicable convenience fees and taxes.
      </p>
      <p>
        Inventory holds expire strictly after 10 minutes if payment is not confirmed by the payment
        gateway. Duplicate payment callbacks are safely deduplicated by payment ID.
      </p>
      <p>
        Cancellations and refunds follow the organizer&apos;s cancellation window and are processed
        only through verified booking records.
      </p>
    </div>
  );
}
