const express = require('express');
const router = express.Router();

// Bookings are created ONLY by the verified payment flow (routes/payments.js → qnb-callback),
// and managed by staff from the admin panel. The old public endpoints that created bookings
// without payment, or cancelled them with just an external id, have been removed.

const gone = (req, res) => res.status(410).json({
  error: 'This endpoint is no longer available. Bookings are created through online payment.',
  code: 'ENDPOINT_REMOVED'
});

// Create a booking without payment — removed.
router.post('/', gone);

// Look up a booking — not available publicly (customers get their confirmation by email).
router.get('/:reservationNumber', (req, res) => res.status(404).json({ error: 'Reservation not found.', code: 'NOT_FOUND' }));

// Cancel / confirm — handled by staff, not through the public API.
router.put('/:reservationNumber/cancel', gone);
router.put('/:reservationNumber/confirm', gone);

module.exports = router;
