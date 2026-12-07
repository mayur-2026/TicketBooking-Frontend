import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Tiqora" },
      { name: "description", content: "How Tiqora protects customer contact info and QR tickets." },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-10 text-sm leading-relaxed text-muted-foreground sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Privacy Policy</h1>
      <p>
        Tiqora collects only the contact details (name, email) needed to issue tickets, authenticate
        accounts, and send booking confirmations.
      </p>
      <p>
        QR codes contain opaque unique tokens—personal contact details and payment credentials are
        never encoded into QR payloads.
      </p>
    </div>
  );
}
