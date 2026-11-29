// Route rules for the mobile "app shell" (shared by App and Header).
// Booking pages render their own mobile AppBar, so the site header is hidden there below lg.
export const isBookingRoute = (p) => /^\/(cars|reservation|reservation-confirmation|payment-success|payment-fail)(\/|$)/.test(p)
// Checkout has its own sticky pay bar on mobile; admin is a desk tool.
export const showBottomNav = (p) => !/^\/(reservation|admin)(\/|$)/.test(p)
