# Tiqora ticket booking platform

## Product scope

Build the real customer and administrator experience in the existing TanStack Start application. Keep the requested FastAPI backend as the future source of truth behind a typed, configurable API layer; do not add Lovable Cloud, direct browser database writes, or pretend Razorpay transactions are real. Make a clearly labeled local demo mode available for the preview and persist its sample bookings and inventory transitions.

## Delivery plan

1. Replace the template screen with Tiqora’s design system, shared navigation, responsive customer home, city selection, search, categories, and realistic catalog data.
2. Add category listings and event/movie details, including working search/filter/sort controls and both assigned-seat and general-admission selection.
3. Implement a shared booking flow with backend-aligned hold requests, a server-expiry-based countdown contract, price breakdown, and explicit demo-only payment/confirmation states.
4. Add bookings and tickets views, and administrator screens for dashboard, events, venues, shows, bookings, and reports with real demo-mode state changes and API-ready service methods.
5. Add form validation, pending/empty/error states, responsive and accessibility checks, focused tests, route metadata, and configuration notes. Keep authentication/profile implementation aligned to the user's profile-data answer.

## Technical approach

- Preserve TanStack file-based routing, React 19, TypeScript strictness, and Tailwind v4; do not introduce React Router or an alternative backend.
- Separate shared domain types, an API client using `VITE_API_BASE_URL`, and a configured demo adapter; never mix demo and production data silently.
- Treat holds, prices, payment verification, ticket issuance, cancellations, and refunds as backend-authoritative in production. Demo state must be labeled and must never claim a real payment, refund, or notification.
- Keep administration visibly separate and protect its experience; frontend role checks are not a replacement for FastAPI authorization.

## Acceptance checks

- Exercise customer discovery through selection, hold expiry/countdown, demo checkout, and bookings.
- Exercise admin navigation and representative create/edit/status workflows in demo mode.
- Run focused tests and inspect the preview's latest build diagnostics; verify responsive behavior and route-specific metadata.
- Document which FastAPI endpoints are wired and which credentials/backend behaviors remain external.