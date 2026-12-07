import { createFileRoute } from "@tanstack/react-router";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help & FAQ — Tiqora" },
      {
        name: "description",
        content: "Frequently asked questions about booking, holds, and QR tickets.",
      },
    ],
  }),
  component: HelpPage,
});

function HelpPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight">Help &amp; FAQ</h1>
        <p className="text-sm text-muted-foreground">
          How seat holds, payments, QR tickets, and cancellations work on Tiqora.
        </p>
      </div>

      <Accordion type="single" collapsible className="w-full rounded-xl border px-4">
        <AccordionItem value="hold">
          <AccordionTrigger>How long are my selected seats held?</AccordionTrigger>
          <AccordionContent className="text-muted-foreground">
            When you click Proceed, your seats or ticket quantities are locked for 10 minutes while
            you complete checkout. If payment is not completed in time, they automatically go back
            on sale.
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="login">
          <AccordionTrigger>Do I need an account to browse shows?</AccordionTrigger>
          <AccordionContent className="text-muted-foreground">
            No. You can browse cities, search events, and inspect showtimes freely. Email and
            password login is requested only at checkout.
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="qr">
          <AccordionTrigger>How do QR tickets work at the venue?</AccordionTrigger>
          <AccordionContent className="text-muted-foreground">
            Each ticket receives a unique, opaque QR token after payment verification. Present the
            QR code from My Bookings at entry. Used or cancelled tickets cannot be scanned again.
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="cancel">
          <AccordionTrigger>Can I cancel a booking and get a refund?</AccordionTrigger>
          <AccordionContent className="text-muted-foreground">
            Eligible bookings can be cancelled from My Bookings or through support. Once cancelled
            and refunded, the booking status updates and seats are released back into inventory.
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
