# HW Rental — Booking flow design spec

Applies to: `/cars` (results), `/reservation/:id` (checkout), `/reservation-confirmation/:no`, `/payment-success|fail`.
The marketing pages use the expressive "Night Drive" language (DESIGN.md). **The booking flow does not.**
Here the benchmark is the best checkout experiences in travel (Sixt, Turo, Airbnb, Booking.com): calm, precise,
information-first. Every pixel must help the customer decide or finish. It must look hand-crafted by a senior
product designer, never "AI-generated".

## Hard rules (things that make UI look generated — do NOT use in booking pages)
- No `MonoTag`, no "01 — LABEL" eyebrows, no numbered mono counters next to every item.
- No neon glows, blurred colour blobs, dot grids, gradient text, light streaks, moving dashed lines, sparkles.
- No dark "stage" behind cars. Real supplier photos are cars on white — use `CarStage` (light neutral).
- No emoji. Icons only from `components/booking/kit.jsx` (`<Icon name=… />`).
- No more than one accent colour on screen. `brand` is ONLY for the primary action and focus/selection states.
  Green (`emerald`) is ONLY for genuinely good news: "Free cancellation", "Included", "Unlimited km".
- No decorative animation. Motion only to explain change: list re-order (layout), drawer/sheet open, price change
  (`AnimatedNumber`), check state. Durations 150–300ms. Respect the existing `framer-motion`.

## Visual language
- Page background `bg-slate-50` (`dark:bg-ink`). Content on white `Card`s with hairline borders (`border-slate-200/80`),
  radius 16px (`rounded-2xl`), barely-there shadow. Inputs radius 12px.
- Text colour: headings `text-ink`, body `text-slate-700`, secondary `text-slate-500`. Never pure grey-on-grey for key info.
- Type scale (Plus Jakarta Sans): page title 28/32 semibold tracking-tight; section title 17 semibold; body 15; meta 13.
  Prices always `tabular-nums` via `<Price>`; totals large, per-day small and secondary.
- Spacing on an 4px grid; generous but not empty. Max content width 1200px.
- Sticky elements must not stack into a tall pile: max one sticky bar under the site header.
  The site header is fixed (~72px; a floating pill when scrolled) — use `top-24` for sticky content.

## Page anatomy
### Results `/cars`
1. **Search summary bar** (white, sticky top-[76px] on desktop only): Pickup place · dates/times · return · `Edit search` (secondary button → `/`). Days count as plain text "4 days".
2. **Toolbar row**: "{n} cars available" (h1, 24px semibold) + short context line ("Prices include taxes and fees"),
   `Segmented` sort (Recommended / Price ↑ / Price ↓ mapped to existing sort logic).
3. **Quick picks** (optional, computed from data client-side only): "Cheapest" and "Most space" mini-cards linking to that car.
4. **Layout**: desktop left filters (260px, plain lists with `CheckDot`, counts in slate-400 normal font), right list.
   Mobile: "Filters" button opens a bottom sheet (existing state ok).
5. **Car row card** (one per row on ≥md, stacked on mobile) — the core of the page:
   - Left: `CarStage` image (aspect 4:3, ~280px), category `Badge` top-left.
   - Middle: name `Fiat Egea` + "or similar" (slate-500). Spec line with icons: seats · bags · transmission · fuel · A/C.
     Then 3–4 inclusions as small green checks ("Unlimited mileage", "Collision damage waiver", …) and the pickup
     location with a `pin` icon. Then policy chips: `Free cancellation` (positive), deposit amount (neutral).
   - Right column (border-l on desktop, top border on mobile): total `<Price size="xl">`, "total for N days",
     per-day in slate-500, then `Button primary` "Select" full width, and a text link "Rental terms".
   - Hover: border darkens to slate-300, no lift/scale.
6. Empty / error / loading states: plain, helpful copy + one action. Skeleton mirrors the row card layout.

### Checkout `/reservation/:id`
1. **Progress**: slim, non-sticky row under the header: `Search › Select car › Details & extras › Payment`
   (text + chevrons, current step ink + semibold, done steps with check). Back link "← Back to results".
2. **Two columns** (desktop 1fr / 400px). Left = sections as `Section` cards with numbered steps:
   1 Protection (comparison of the two plans as two `SelectCard`s side by side with included/not-included rows using
     `check`/`x` icons — this is the signature element; the recommended one gets `Badge tone="ink"` "Recommended").
   2 Extras (rows: icon, name, one-line description, price per rental, `CheckDot`/toggle on the right).
   3 Driver details (2-col grid of `Field`s; phone input; age/licence notes as hints).
   4 Trip details (pickup/return, same-location switch, flight number).
   5 Payment option (pay part now vs pay in full as `SelectCard`s with the amounts) + coupon (inline input + Apply).
   Then terms checkbox and the main CTA `Button primary size="lg"` full width with the total in it:
   "Continue to payment · €123.20". Below: lock icon "Secure payment via QNB" in slate-500.
3. **Summary** (right, sticky `top-24`): car (small `CarStage` + name + "or similar" + key specs), `TripTimeline`,
   divider, price table (`SummaryRow`s: rental × days, each selected extra, protection, coupon in green, fees),
   divider, Total (`AnimatedNumber`), "Pay now" / "Pay at pickup" split, then a quiet help block (phone/email icons).
4. **Mobile**: summary collapses to a bottom bar (total + "View summary" + CTA); summary opens as a sheet.
5. Validation: inline under the field (`Field error`), first invalid field scrolled into view. Never alert().

### Confirmation
- Centered column (max 720px). Success mark (simple circle check, drawn once, 400ms). "Your car is booked" (28px),
  booking reference in a copyable pill, "We've sent the confirmation to {email}".
- "What happens next" — 3 short steps in a vertical list with icons (confirmation email, bring licence + card, pickup).
- Booking details `Card`: car row, `TripTimeline`, driver, price summary. Actions: Print, Back to home.

### Payment result
- Same calm centered layout. Success → link to confirmation details; Failure → reason in a red-50 callout, "Try again"
  (navigate(-1)) primary and "Contact support" secondary. No illustrations beyond the simple mark.

## Logic
Presentation only. Keep every handler, effect, state, API call, URL param, navigation target, price calculation,
validation rule, input name/value/onChange/required wiring and the props passed to payment components exactly as they are.
New UI-only state (sheet open, etc.) is fine.

## Copy
Use existing i18n keys. New strings go to `src/i18n/extra/booking.json` (`{ "en": {"booking": {...}}, "tr": {"booking": {...}} }`),
read with `t('booking.x')`. Write natural, human copy in both languages (TR must read like a native Turkish product, not a translation).
