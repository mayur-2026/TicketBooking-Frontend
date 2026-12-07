# Tiqora Ticketing Hub

MASTER BUILD PROMPT — TIQORA TICKET BOOKING PLATFORM

Act as a senior product architect, UI/UX designer, full-stack engineer, database architect and QA engineer with extensive experience building production-grade ticket-booking platforms like BookMyShow and District.

Your task is to design and implement a complete, responsive, functional ticket-booking platform named Tiqora.

This is not a landing-page-only project, a static UI prototype or a simple frontend demonstration. Build a complete application with customer-facing functionality, an admin dashboard, reusable components, proper application architecture, API integration readiness, realistic data, validation, error handling and functional interactions.

The goal is to deliver a polished, production-oriented first version that can subsequently be connected to our existing backend.

Do not skip requirements. Do not replace complex functionality with decorative buttons or placeholder screens.

1. PROJECT OVERVIEW

Tiqora is a multi-category ticket-booking platform where customers can discover and book:

Movies

Theatre shows

Live shows

Events

Concerts

The experience should be comparable to BookMyShow and District, with a modern, premium, trustworthy and intuitive design.

There are two primary applications:

Customer website.

Admin management dashboard.

Both applications must use the same backend API and database as the source of truth for events, prices, seat availability, holds, bookings and payments.

IMPORTANT ARCHITECTURE:

Frontend: React + TypeScript + Vite.

Backend: Python + FastAPI.

Database: Supabase PostgreSQL.

ORM: SQLAlchemy.

Database migrations: Alembic.

Authentication: JWT-based authentication with phone OTP and email authentication.

Payment gateway: Razorpay.

Ticket generation: QR code.

Hosting target: Vercel frontend, Render backend, Supabase database.

Do not replace our chosen FastAPI backend with Supabase Edge Functions, Firebase, Node.js, Express or another backend.

Do not make direct frontend writes to the production database. All booking, payment, seat-hold, pricing and administrative operations must go through the FastAPI backend.

Build a clean API service layer so the backend can be connected without rewriting the frontend.

2. DESIGN AND USER EXPERIENCE

Create a premium, modern ticket-booking experience.

Design inspiration:

BookMyShow

District

Paytm Insider

Modern premium entertainment platforms.

Design requirements:

Modern, polished and professional.

Visually engaging event and movie posters.

Premium dark-and-light visual balance.

Strong typography and readable hierarchy.

Beautiful event cards and movie cards.

Smooth transitions and subtle animations.

Consistent spacing, border radii and shadows.

Clear navigation and understandable actions.

Fully responsive layouts.

Desktop, tablet and mobile support.

Accessible contrast and keyboard navigation.

Loading, empty, success and error states.

Use a consistent design system with reusable:

Buttons

Inputs

Selectors

Cards

Dialogs

Drawers

Modals

Tables

Dropdowns

Toast notifications

Badges

Navigation

Pagination

Loading skeletons.

Do not create a generic SaaS dashboard design for the customer website.

The customer experience should feel like a professional entertainment and ticket-booking brand.

3. CUSTOMER WEBSITE

Create the following customer-facing pages and functionality.

3.1 Homepage

The homepage must include:

Brand logo and navigation.

Current city selector.

Search bar.

Login/profile entry point.

Hero banner or promotional carousel.

Recommended movies.

Trending movies.

Upcoming movies.

Popular shows.

Trending events.

Concerts.

Categories.

Popular venues.

Recommended experiences.

Footer with About, Contact, Help, Terms and Privacy links.

Functional requirements:

City selection must update the city context.

Search must return matching events, movies and venues.

Category navigation must open the corresponding listing.

Every event/movie card must open its detail page.

Carousel controls must work.

Login must open the authentication flow.

Profile menu must work.

All navigation links must have valid destinations.

The selected city must filter all relevant event, venue and show results.

3.2 Listing page

Create separate listing experiences for:

Movies

Shows

Events

Concerts

Each card should show:

Poster/image.

Title.

Category.

Language where relevant.

Date or availability.

Venue/location.

Starting price.

Rating where available.

Availability/status where relevant.

Filters:

City.

Date.

Category.

Language.

Price range.

Venue.

Event format where applicable.

Sorting:

Popularity.

Price: low to high.

Price: high to low.

Date.

Recently added.

Functional requirements:

Filters must actually change displayed results.

Multiple filters must work together.

Clear filters must reset all filters.

Search must work.

Sorting must work.

Pagination or load-more must work.

Empty search results must show a useful message.

Clicking a card must open its detail page.

3.3 Event/movie detail page

Display:

Large poster/banner.

Title.

Category.

Description.

Language.

Duration where relevant.

Cast/artist information where available.

Rating where available.

Venue details.

Location.

Available dates.

Available showtimes.

Event format.

Ticket types and prices.

Terms and booking information.

For movies:

Show available cinema/venue options.

Show date selector.

Show time selector.

Show movie formats such as 2D, 3D and IMAX.

For concerts and events:

Show ticket categories.

VIP, Premium, General Admission and other ticket types.

Price and remaining availability.

Event schedule and venue information.

All date, venue and showtime selections must update the booking context.

The Book Tickets button must take the customer to the correct ticket-selection experience.

4. TWO BOOKING MODELS

The application must support two separate inventory models.

4.1 Assigned seating

Used for:

Movies.

Cinema screens.

Theatre shows.

Seated concerts.

Create an interactive seat-selection interface.

Requirements:

Display a visual screen/stage indicator.

Display seat rows and seat numbers.

Show sections and categories.

Show prices by row or section.

Show available seats.

Show held seats.

Show booked seats.

Show the current user's selected seats.

Display a legend explaining all seat statuses.

Seat statuses:

AVAILABLE
HELD
BOOKED

Visual distinction:

Available: selectable.

Held by another customer: disabled.

Booked: disabled.

Selected by current customer: clearly highlighted.

Allow users to:

Select multiple seats.

Deselect seats.

View selected seats.

View price per seat.

View subtotal.

Continue to checkout.

Prevent users from selecting unavailable seats.

If another customer books a seat during selection, refresh the availability and display a clear message.

Do not use static seat maps as the actual booking logic. The backend must validate and lock seats.

4.2 General admission / ticket quantity selection

Used for:

Events.

Concerts.

General admission shows.

Display available ticket categories.

Example:

VIP — ₹2,500
Premium — ₹1,500
General — ₹800

Each category must display:

Ticket name.

Description.

Unit price.

Remaining availability.

Quantity selector.

Allow customers to increase/decrease quantity.

Prevent quantities from exceeding available inventory or applicable per-customer purchase limits.

Calculate totals correctly.

The inventory rule is:

Available quantity = Total quantity - Sold quantity - Active held quantity.

Both booking models must use the same overall booking and payment architecture.

5. TEN-MINUTE SEAT AND TICKET HOLD SYSTEM

This is a critical requirement.

When the customer selects seats or ticket quantities and clicks Proceed:

Send a hold request to the backend.

Backend verifies availability.

Backend atomically creates the hold.

Backend records the hold expiry time.

Hold duration is exactly 10 minutes.

Return the hold identifier and expiry time.

Show a visible countdown timer.

Show the final price summary.

Prevent another customer from purchasing the held inventory.

The frontend timer must display the remaining time based on the backend expiry timestamp, not rely on the browser clock as the source of truth.

During the hold:

Customer can continue checkout.

Customer can see selected seats/ticket quantities.

Customer can see subtotal, fees, GST and total.

Customer can cancel/release the hold.

If the timer reaches zero:

Mark the hold as expired through backend logic.

Release inventory.

Disable payment for the expired hold.

Display a clear expiration message.

Allow the customer to select again.

Important backend safety requirements:

Use PostgreSQL transactions and row-level locking for inventory.

Prevent double booking.

Expired holds must be treated as invalid even if a cleanup worker has not executed.

Release expired holds through a scheduled background process.

A customer must never pay successfully for inventory that has already been reassigned without reconciliation.

Do not simulate a production-safe seat-hold system only in React state.

6. AUTHENTICATION

Authentication should be requested at checkout, not unnecessarily before browsing.

Implement:

Phone number login.

OTP verification.

Email login.

Email verification where applicable.

Registration.

Logout.

JWT access token handling.

Refresh token flow.

Current-user profile.

Role-based authorization.

Customer roles:

CUSTOMER

Administrative roles:

ADMIN

SUPER_ADMIN

Requirements:

Validate phone number.

Validate email.

Validate OTP.

Show resend OTP countdown.

Handle invalid and expired OTPs.

Show useful authentication errors.

Preserve the customer's selected show and active booking context through login.

Prevent unauthorised access to admin routes.

Do not store plain-text passwords or sensitive authentication data in local storage.

Provide a clean authentication UI with proper validation.

7. CHECKOUT AND PRICE CALCULATION

Create a complete checkout page.

Show:

Event/movie name.

Venue.

Date.

Showtime.

Selected seats or ticket categories.

Quantity.

Ticket subtotal.

Convenience fee.

GST.

Discounts where applicable.

Final payable amount.

All prices must be calculated and confirmed by the backend.

Do not trust prices submitted by the frontend.

Add:

Promo code field.

Apply/remove promo code.

Price breakdown.

Booking terms.

Final payable amount.

Payment button.

Validate the booking and hold before payment.

8. RAZORPAY PAYMENT INTEGRATION

Payment gateway: Razorpay.

Supported payment methods should include those enabled for the Razorpay account and checkout configuration:

UPI.

Debit cards.

Credit cards.

Net banking.

Wallets.

Payment flow:

Customer clicks Pay Now.

Frontend requests payment-order creation from FastAPI.

Backend validates the active hold.

Backend calculates the final amount.

Backend creates the Razorpay order.

Frontend opens Razorpay Checkout.

Customer completes payment.

Backend verifies the payment signature.

Razorpay webhook confirms payment status.

Backend checks order ID, payment ID, amount and currency.

Backend confirms the booking.

Backend changes inventory to booked.

Backend creates tickets and QR codes.

Frontend displays the successful booking.

IMPORTANT:

Never confirm payment based only on the frontend callback or redirect.

Verify Razorpay signatures on the backend.

Verify webhook signatures.

Make webhook processing idempotent.

A repeated payment webhook must not create duplicate bookings or tickets.

Do not allow an expired hold to be paid without proper backend validation and payment reconciliation.

Handle failed, pending, cancelled and delayed payments.

Provide payment retry where appropriate.

Handle payment success followed by frontend refresh.

Provide a payment status page.

Do not invent payment credentials.

If Razorpay credentials or the backend endpoint are unavailable, create a clearly marked sandbox/integration-ready state. Do not falsely display a real payment as completed.

9. BOOKING CONFIRMATION AND QR TICKETS

After verified payment:

Generate a unique booking reference.

Generate individual ticket records.

Generate unique QR tokens.

Display a booking success page.

Show event/movie information.

Show date, time and venue.

Show seats or ticket category and quantity.

Show payment details.

Show booking reference.

Show QR code for each individual ticket.

My Bookings must show:

Upcoming bookings.

Completed bookings.

Cancelled bookings.

Refunded bookings.

Booking detail actions:

View ticket.

View QR code.

Download ticket PDF.

Download invoice/receipt where available.

Cancel booking if eligible.

View payment/refund status.

QR security:

QR code must contain an opaque, unique token.

Do not encode personal information or payment details directly into the QR.

Backend must validate QR tokens.

Used tickets must not be accepted again.

Cancelled tickets must be invalidated.

Notification support:

Booking confirmation email.

SMS.

WhatsApp where an approved provider is configured.

If messaging credentials are unavailable, implement the integration interface and clear pending/failed delivery states. Do not pretend messages were sent.

10. CANCELLATION AND REFUND

Create a proper cancellation workflow.

Customers must be able to:

Open My Bookings.

Select an eligible booking.

View cancellation rules.

View the estimated refundable amount.

Confirm cancellation.

View refund status.

Admin must be able to:

View booking.

Cancel booking.

Initiate refund.

View refund transaction.

View refund status.

Refund handling:

Calculate refund according to configured cancellation policy.

Update booking status.

Update ticket status.

Release inventory only after the backend confirms that the booking is eligible for release.

Prevent double refunds.

Maintain payment and refund history.

Do not automatically release booked seats merely because a cancellation button was clicked.

11. ADMIN DASHBOARD

Create a separate, professional admin application within the same project.

Use protected routes and role-based permissions.

Admin navigation:

Dashboard.

Venues.

Seat Layouts.

Events.

Shows.

Ticket Types.

Bookings.

Payments.

Refunds.

Customers.

Reports.

Settings.

11.1 Admin dashboard

Display:

Total events.

Total shows.

Total tickets sold.

Total bookings.

Total revenue.

Upcoming events.

Recent bookings.

Sales by event.

Revenue by show.

Ticket occupancy percentage.

Provide:

Date filters.

Event filters.

Venue filters.

Search.

Charts.

Tables.

Pagination.

All dashboard values must come from API responses. Do not permanently hardcode analytics figures.

11.2 Venue management

Admin can:

Create venue.

Edit venue.

Delete/deactivate venue.

View venue details.

Configure city and address.

Configure venue timezone.

Create screens, halls or sections.

Create seat layouts.

Seat-layout builder:

Define rows.

Define seats per row.

Define sections.

Define seat types.

Define row/section prices.

Support different seat categories.

Mark unavailable seats where necessary.

Preview the layout before saving.

Example:
PVR Phoenix — Screen 2
Rows A–M
14 seats per row

The layout must be saved through the backend and used when generating show-level seat inventory.

Prevent unsafe modification of venue seats that are already associated with active or completed bookings.

11.3 Event management

Admin can:

Create event.

Edit event.

View event.

Publish/unpublish event.

Archive event.

Delete only when permitted.

Fields:

Title.

Category.

Description.

Poster.

Banner.

Language.

Duration.

Rating where relevant.

Cast/artist details where relevant.

Status.

Categories:

Movie.

Show.

Event.

Concert.

Validate all required fields.

Provide poster and image upload interfaces with previews and error handling.

11.4 Show management

Admin must create shows by selecting an existing event and venue.

Fields:

Event.

Venue.

Screen/hall/section.

Date.

Start time.

End time.

Format.

Ticket pricing.

Ticket types.

Total ticket quantity.

Example:
5 December, 7:00 PM
Recliner ₹450
Classic ₹250

Requirements:

Validate date and time.

Prevent invalid show schedules.

Prevent overlapping shows in the same venue/screen where applicable.

Generate show-specific seat inventory for seated shows.

Generate ticket inventory for general-admission events.

Publish/unpublish shows.

Display active and past shows.

11.5 Booking management

Admin can:

View all bookings.

Search by booking reference.

Search by customer.

Filter by event.

Filter by show.

Filter by date.

Filter by booking status.

Open booking details.

View ticket information.

View payment information.

Cancel eligible bookings.

Initiate eligible refunds.

11.6 Reports

Provide:

Total ticket sales.

Revenue.

Revenue per event.

Revenue per show.

Occupancy percentage.

Popular events.

Ticket-category performance.

Booking trends.

Include date filters and export to CSV where the backend supports it.

12. DATABASE AND API CONTRACT

The frontend must be designed around the following database entities.

users — Customers and admins.

venues — Cinemas and halls.

seats — Physical venue seats and layout.

events — Movies, shows, events and concerts.

shows — A date/time instance of an event at a venue.

ticket_types — Ticket categories, prices and quantities.

show_seats — Individual seat inventory per show.

holds — Temporary inventory reservations with expiry.

bookings — Confirmed and pending booking records.

tickets — Individual tickets and QR information.

Use UUID identifiers.

Expected relationships:

One venue has many seats.

One event has many shows.

One venue has many shows.

One show has many show_seats.

One show has many ticket_types where applicable.

One user can have many holds and bookings.

One hold can contain multiple selected seats or ticket quantities.

One booking can have multiple tickets.

One booking is associated with payment information.

The backend may use additional payment, refund, audit or notification tables where required for a correct implementation. Do not force all payment functionality into the ten core tables if it would compromise data integrity.

The existing backend is Python FastAPI with SQLAlchemy and Alembic. Build frontend services for these logical API operations:

AUTH:

POST /api/v1/auth/send-otp

POST /api/v1/auth/verify-otp

POST /api/v1/auth/login

POST /api/v1/auth/refresh

POST /api/v1/auth/logout

GET /api/v1/auth/me

EVENTS:

GET /api/v1/events

GET /api/v1/events/{event_id}

GET /api/v1/events/{event_id}/shows

VENUES:

GET /api/v1/venues

GET /api/v1/venues/{venue_id}

SHOWS:

GET /api/v1/shows/{show_id}

GET /api/v1/shows/{show_id}/seats

GET /api/v1/shows/{show_id}/ticket-types

HOLDS:

POST /api/v1/holds

GET /api/v1/holds/{hold_id}

DELETE /api/v1/holds/{hold_id}

BOOKINGS:

POST /api/v1/bookings

GET /api/v1/bookings

GET /api/v1/bookings/{booking_id}

POST /api/v1/bookings/{booking_id}/cancel

PAYMENTS:

POST /api/v1/payments/create-order

POST /api/v1/payments/verify

GET /api/v1/payments/{payment_id}/status

TICKETS:

GET /api/v1/tickets

GET /api/v1/tickets/{ticket_id}

GET /api/v1/tickets/{ticket_id}/download

ADMIN:

CRUD /api/v1/admin/venues

CRUD /api/v1/admin/events

CRUD /api/v1/admin/shows

GET /api/v1/admin/bookings

GET /api/v1/admin/dashboard

GET /api/v1/admin/reports

These are proposed frontend integration contracts, not permission to assume that the endpoints already exist. Keep endpoint paths configurable and document mismatches rather than silently inventing backend functionality.

Use an environment variable such as:

VITE_API_BASE_URL

Do not expose backend secrets, Razorpay secret keys, OTP provider credentials or database credentials in frontend environment variables.

13. FUNCTIONALITY RULE — EVERY BUTTON MUST WORK

This is a non-negotiable requirement.

Do not create any button, icon button, link, dropdown, tab, filter, form or menu that looks functional but does nothing.

Every interactive element must have a defined and implemented action.

Examples:

Logo → Navigate to homepage.

City selector → Open city selection and update selected city.

Search → Search and display results.

Category tab → Navigate to correct listing.

Event card → Open event details.

Date selector → Change available shows.

Showtime → Select the show.

Seat → Select/deselect if available.

Ticket quantity → Increase/decrease quantity.

Proceed → Validate selection and request inventory hold.

Timer → Display actual hold expiry.

Login → Open authentication.

OTP resend → Execute resend logic with countdown.

Pay Now → Validate and initiate payment flow.

Cancel → Open confirmation and cancellation workflow.

Download ticket → Download a real generated ticket where available.

Profile menu → Open actual profile actions.

Logout → End the authenticated session.

Admin create/edit/delete → Open working forms and execute the relevant action.

Filters → Change actual results.

Pagination → Load the corresponding results.

Table actions → Perform their advertised operations.

Modal close → Close the modal.

Breadcrumb → Navigate to the correct previous page.

Export → Generate an actual downloadable CSV when implemented.

For any functionality dependent on backend credentials or an unavailable backend:

Implement the API integration code.

Provide a clearly identified development/demo mode.

Use realistic seeded data only in demo mode.

Show explicit loading, success and error states.

Do not report a fake payment, booking, refund or message as a real successful transaction.

Clearly distinguish demo actions from production actions.

No dead buttons.
No empty links.
No fake success messages.
No unexplained disabled controls.
No placeholder actions presented as complete functionality.

14. DEVELOPMENT MODE AND DEMO DATA

The frontend should be usable during development even before all backend APIs are ready.

Create a clear API adapter architecture:

Production API adapter.

Mock/demo adapter.

The mock adapter must provide realistic data for:

Cities.

Movies.

Events.

Concerts.

Venues.

Shows.

Seat maps.

Ticket types.

Customers.

Bookings.

Admin dashboard.

Provide enough sample data to demonstrate the entire customer and admin workflow.

The demo mode must:

Be explicitly enabled by configuration.

Persist demo data appropriately across refreshes.

Support realistic booking-state transitions.

Simulate seat holds with expiry.

Prevent double booking within the demo environment.

Never be mistaken for production payment processing.

Do not mix mock and real production data silently.

15. ERROR HANDLING AND EDGE CASES

Handle all of the following:

API unavailable.

Database unavailable.

Invalid form input.

Empty search results.

No available shows.

No available seats.

Seat taken by another customer.

Ticket inventory exhausted.

Hold expired.

User not authenticated.

Session expired.

Payment cancelled.

Payment failed.

Payment pending.

Payment success but frontend redirect failed.

Duplicate payment webhook.

Booking already cancelled.

Refund pending.

Refund failed.

Invalid QR token.

Ticket already used.

Unauthorized admin access.

Image upload failure.

Network timeout.

Provide useful messages and recovery actions.

Avoid exposing internal stack traces, secrets or database details to customers.

16. SECURITY REQUIREMENTS

Implement frontend safeguards and design the application to support backend security.

Role-based access.

Protected admin routes.

Secure authentication handling.

Input validation.

Output escaping.

Safe file upload handling.

No exposed API secrets.

No direct database access from the customer browser.

No frontend-controlled prices.

No trusting client-side seat availability.

No trusting frontend payment success.

No duplicate booking creation.

No duplicate refunds.

No sensitive personal information in QR codes.

Backend authorization must enforce all permissions. Hiding an admin button in React is not authorization.

17. CODE QUALITY AND ARCHITECTURE

Use:

React.

TypeScript with strict typing.

Vite.

React Router.

Reusable components.

Centralized API service layer.

Shared types/interfaces.

Form validation.

Proper error boundaries.

Clean state management.

Modular folder structure.

Consistent naming.

Maintainable CSS.

Responsive layouts.

Avoid:

A single massive component.

Duplicated business logic.

Hardcoded production data.

Direct database calls from components.

Unnecessary dependencies.

Any/unsafe TypeScript shortcuts.

Fake integrations.

Silent error handling.

Unused pages and components.

Organize the code into clear feature modules such as:

auth

home

events

movies

shows

venues

seat-selection

checkout

payments

bookings

tickets

admin

shared

services

hooks

types

18. TESTING AND QUALITY ASSURANCE

Test every major interaction.

Customer flow:

Open homepage.

Select city.

Search for an event/movie.

Apply filters.

Open details.

Select venue and date.

Select showtime.

Select seats or ticket quantity.

Proceed.

Create a 10-minute hold.

Display the final price.

Authenticate.

Initiate payment.

Confirm booking after verified payment.

Generate tickets and QR codes.

Open My Bookings.

Download ticket.

Cancel an eligible booking.

View refund status.

Admin flow:

Admin login.

Open dashboard.

Create venue.

Configure seat layout.

Create event.

Create show.

Configure ticket pricing.

Publish show.

Confirm show appears on customer website.

View bookings.

Search booking.

Cancel eligible booking.

Initiate refund.

View dashboard analytics.

Test additional cases:

Two customers attempt to hold the same seat.

Two customers attempt to purchase the last general-admission ticket.

Hold expires before payment.

Payment callback arrives more than once.

Frontend refreshes after successful payment.

Customer opens an expired booking link.

Customer attempts to access another customer's booking.

Non-admin attempts to access admin routes.

Run available linting, TypeScript checks and automated tests.

Fix all errors you discover before declaring a feature complete.

19. IMPLEMENTATION ORDER

Build in the following order, without skipping dependencies:

PHASE 1 — Foundation

Application structure.

Design system.

Routing.

Shared components.

API configuration.

Demo data.

PHASE 2 — Customer experience

Homepage.

City selection.

Search.

Listing pages.

Filters.

Event/movie details.

PHASE 3 — Ticket selection

Venue/show selection.

Seat map.

Ticket quantity selector.

Inventory display.

PHASE 4 — Booking

Authentication.

Hold creation.

10-minute timer.

Price summary.

Checkout.

PHASE 5 — Payments and tickets

Razorpay integration interface.

Payment status.

Booking confirmation.

QR tickets.

My Bookings.

Cancellation/refund UI.

PHASE 6 — Admin application

Dashboard.

Venue management.

Seat-layout builder.

Event management.

Show management.

Ticket types.

Booking management.

Payment/refund management.

Reports.

PHASE 7 — Quality assurance

Responsive testing.

Functional testing.

TypeScript checks.

Linting.

Error handling.

Accessibility.

API integration verification.

20. FINAL ACCEPTANCE CRITERIA

The project is not complete just because the homepage looks attractive.

Before considering the frontend implementation complete, verify:

All required customer pages exist.

All required admin pages exist.

Both seated and general-admission ticket models are supported.

Customer and admin routes are correctly separated.

Every interactive element performs its expected action.

All forms have validation.

All navigation works.

Search, filters and sorting work.

Seat selection works.

Ticket quantity selection works.

Hold timer and expiry states work in demo mode.

Checkout calculations are displayed correctly.

API services are properly separated from UI components.

Payment integration is ready for backend connection.

QR ticket screens are implemented.

My Bookings is functional.

Admin CRUD workflows are functional.

Responsive layouts work across screen sizes.

No obvious console errors or TypeScript errors remain.

No fake production transactions are displayed.

At the end, provide:

Complete project folder structure.

List of implemented pages.

List of implemented features.

List of all interactive controls and their actions.

API endpoints used.

API endpoints still required from FastAPI.

Environment variables required.

Demo-mode instructions.

Known limitations.

Test results.

Features that require backend credentials or external services.

IMPORTANT FINAL INSTRUCTION:

Do not stop after creating the design.

Build the application itself. Implement the components, routes, interactions, state transitions, forms, validation, API adapters and demo workflows.

If the full implementation cannot fit in one generation pass, prioritize the correct architecture and complete the work in coherent phases. Do not silently omit requirements or claim unfinished functionality is complete.

Make Tiqora look and behave like a real, premium ticket-booking product, not a template or student project.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/06b3f27a-5d0a-50bd-8b60-57899a3b3042).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
