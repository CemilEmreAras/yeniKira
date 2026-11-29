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

---

# v2 — "Bold & app-like" (supersedes the rules above where they conflict)

Owner feedback on v1: clear, but too plain. Make it **striking and memorable**, and on phones it must feel like a
**native mobile app**, not a shrunken website. Still hand-crafted, never generic-AI: confidence comes from bold type,
real hierarchy, colour with a purpose and tactile interactions — NOT from neon glows, blobs, gradient text, dot grids or
"01 —" mono eyebrows (those stay banned).

## What changes
- **Dark trip band on top (≥lg)**: every booking page starts with `TripBand` (bg-ink, continues the site header) holding
  the page's headline in big bold type (32–44px, tracking-tight, white) and key context (route, dates). White content
  cards then overlap the band (`-mt-14`/`-mt-20`, rounded-3xl, real shadow `shadow-[0_24px_60px_-30px_rgba(7,11,23,0.35)]`).
- **Colour with meaning**: each car class has a personality tone (`toneFor(category)` / `CLASS_TONES`): car photos sit on
  `ToneStage` (soft tinted gradient, not grey). Category chips use `tone.chip`. Brand blue stays the action colour.
- **Bigger, bolder numbers**: totals 32–40px semibold tabular; per-day small. Price is the hero of each card.
- **Radius & depth**: cards `rounded-3xl` on mobile and desktop, inner elements `rounded-2xl`. Hover on desktop:
  `hover:-translate-y-0.5 hover:shadow-…` (subtle), car image slides 4px forward on card hover (`group-hover:translate-x-1`).
- **Tactile**: every tappable card/button gets `pressable` (active:scale-[0.985]).
- Motion budget still small: entrance stagger on lists (≤ 40ms per item, 250ms each, only first 6 items), layout
  animation for re-sorting, spring for price changes, sheets slide up.

## Mobile = app (below lg)
- The site header is **hidden** on booking routes below lg (see `components/appShell.js`; `<main>` has no top padding there).
  Each page renders `<AppBar title subtitle onBack right />` from the kit as its first element (sticky top-0, dark).
  Back = `navigate(-1)` (or to `/` if no history). Use `right` for one icon action (e.g. edit search, share, filter).
- A global **bottom tab bar** (64px + safe-area) is shown on `/cars`, confirmation and payment pages (not on `/reservation/*`).
  The page already gets bottom padding for it. Anything you fix to the bottom on those pages must sit **above** it:
  `bottom-[calc(4rem+env(safe-area-inset-bottom))]`. On `/reservation/*` there is no tab bar: the pay bar sits at
  `bottom-0` with `pb-[env(safe-area-inset-bottom)]`.
- Full-bleed rhythm: page padding `px-4`, cards edge-to-edge feel with `rounded-3xl`, 12px gaps. Horizontal chip rows
  scroll with `snap-x` and hidden scrollbar (`[scrollbar-width:none] [&::-webkit-scrollbar]:hidden`), bleeding to the
  screen edge (`-mx-4 px-4`).
- Use `Sheet` from the kit for filters / summary / any secondary panel (drag handle, drag to dismiss).
- Touch targets ≥ 44px. Font sizes ≥ 13px for meta, inputs 16px (prevents iOS zoom).
- No horizontal overflow at 360px width. Test 360/375/414 and 768 (tablet) mentally: tablet uses the mobile app layout
  but with 2-column grids where it helps.
