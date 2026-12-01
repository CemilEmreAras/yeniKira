// Server-side price calculation for checkout.
// The amount charged at the bank is ALWAYS computed here from Türev data,
// never taken from the browser. The rules mirror frontend/src/pages/Reservation.jsx
// (calculateDays / calculateRawTotalPrice / calculatePayPartAmountEUR) so the number
// the customer sees and the number we charge agree.

const { fetchCarsFromExternalAPI } = require('./carService');
const { validateCouponAsync } = require('./couponStore');
const { getExchangeRates, convertPrice } = require('./currencyService');

const COMMISSION_RATE = 0.10;          // added to the rental price (not extras)
const PAY_PART_RATE = 0.10;            // "pay part now" = 10% of rental price + protection extras
const FIXED_EXTRAS_EUR_PER_DAY = { cdw: 6, extendedCancellation: 5 };
const API_EXTRAS = ['additionalDriver', 'babySeat', 'navigation', 'scdw', 'youngDriver'];
const PAY_PART_EXTRAS = ['cdw', 'scdw', 'extendedCancellation'];
const MIN_CHARGE_EUR = 1;

class PricingError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

const parseNum = (v) => {
  if (v === undefined || v === null || v === '') return NaN;
  return typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.'));
};

// Same rule as the checkout page: full 24h blocks, plus one day if more than 2h over.
const calculateDays = (pickupDate, pickupTime, dropoffDate, dropoffTime) => {
  const pickup = new Date(`${pickupDate}T${pickupTime}:00Z`);
  const dropoff = new Date(`${dropoffDate}T${dropoffTime}:00Z`);
  const diffHours = (dropoff - pickup) / 3600000;
  let days = Math.floor(diffHours / 24);
  if (diffHours % 24 > 2) days += 1;
  return Math.max(days, 1);
};

const normaliseCurrency = (c) => {
  const v = String(c || 'EUR').toUpperCase();
  if (v === 'EURO' || v === '978') return 'EUR';
  if (v === 'TL' || v === '949') return 'TRY';
  if (v === '840') return 'USD';
  if (v === '826') return 'GBP';
  return /^[A-Z]{3}$/.test(v) ? v : 'EUR';
};

const str = (v) => (v === undefined || v === null ? '' : String(v));

/**
 * Validate the booking request and compute the price from live Türev data.
 * @returns {Promise<object>} quote (all money in EUR unless noted, plus amountTRY to charge)
 */
const computeQuote = async (input = {}) => {
  const pickupId = str(input.pickupId);
  const dropoffId = str(input.dropoffId);
  const pickupDate = str(input.pickupDate);
  const dropoffDate = str(input.dropoffDate);
  const pickupTime = str(input.pickupTime || '10:00');
  const dropoffTime = str(input.dropoffTime || '10:00');
  const carsParkId = str(input.carsParkId);
  const groupId = str(input.groupId);
  const paymentType = input.paymentType === 'payFull' ? 'payFull' : 'payPart';

  if (!/^\d{1,10}$/.test(pickupId) || !/^\d{1,10}$/.test(dropoffId)) {
    throw new PricingError('INVALID_LOCATION', 'Invalid pickup or return location.');
  }
  if (!DATE_RE.test(pickupDate) || !DATE_RE.test(dropoffDate) || !TIME_RE.test(pickupTime) || !TIME_RE.test(dropoffTime)) {
    throw new PricingError('INVALID_DATES', 'Invalid dates or times.');
  }
  const pickupAt = new Date(`${pickupDate}T${pickupTime}:00Z`);
  const dropoffAt = new Date(`${dropoffDate}T${dropoffTime}:00Z`);
  if (isNaN(pickupAt) || isNaN(dropoffAt) || dropoffAt <= pickupAt) {
    throw new PricingError('RETURN_BEFORE_PICKUP', 'Return must be after pickup.');
  }
  // Allow a day of slack for time zones; reject clearly past pickups.
  if (pickupAt.getTime() < Date.now() - 36 * 3600000) {
    throw new PricingError('PICKUP_IN_PAST', 'Pickup date is in the past.');
  }
  if (!carsParkId && !groupId) {
    throw new PricingError('INVALID_CAR', 'Car is missing.');
  }

  const [pickupHour, pickupMin] = pickupTime.split(':').map(Number);
  const [dropoffHour, dropoffMin] = dropoffTime.split(':').map(Number);

  const cars = await fetchCarsFromExternalAPI({
    pickupId, dropoffId, pickupDate, dropoffDate,
    pickupHour, pickupMin, dropoffHour, dropoffMin,
    currency: 'EURO'
  });
  if (!Array.isArray(cars) || cars.length === 0) {
    throw new PricingError('CAR_UNAVAILABLE', 'No cars are available for these dates.', 409);
  }

  let car = carsParkId ? cars.find((c) => str(c.carsParkId) === carsParkId) : null;
  if (!car && groupId) car = cars.find((c) => str(c.groupId) === groupId);
  if (!car) {
    throw new PricingError('CAR_UNAVAILABLE', 'The selected car is not available for these dates.', 409);
  }

  const days = calculateDays(pickupDate, pickupTime, dropoffDate, dropoffTime);
  const daily = parseNum(car.pricePerDay);
  const total = parseNum(car.totalPrice);
  const baseEUR = daily > 0 ? daily * days : (total > 0 ? total : NaN);
  if (!(baseEUR > 0)) {
    throw new PricingError('PRICE_UNAVAILABLE', 'Price is not available for this car.', 409);
  }

  // Extras: only the ones this car actually offers, at our price, never the client's.
  const requested = input.extras && typeof input.extras === 'object' ? input.extras : {};
  const carExtras = car.extras || {};
  const selectedExtras = {};
  let extrasEUR = 0;
  let payPartExtrasEUR = 0;
  for (const key of [...API_EXTRAS, ...Object.keys(FIXED_EXTRAS_EUR_PER_DAY)]) {
    if (requested[key] !== true) continue;
    const perDay = key in FIXED_EXTRAS_EUR_PER_DAY ? FIXED_EXTRAS_EUR_PER_DAY[key] : parseNum(carExtras[key]);
    if (!(perDay > 0)) continue;
    const cost = perDay * days;
    selectedExtras[key] = round2(cost);
    extrasEUR += cost;
    if (PAY_PART_EXTRAS.includes(key)) payPartExtrasEUR += cost;
  }

  const commissionEUR = baseEUR * COMMISSION_RATE;
  const totalEUR = baseEUR + extrasEUR + commissionEUR;
  const payPartEUR = baseEUR * PAY_PART_RATE + payPartExtrasEUR;
  const dueBeforeDiscountEUR = paymentType === 'payFull' ? totalEUR : payPartEUR;

  // Coupon: validated and applied here, in EUR, against the full total.
  let coupon = null;
  let discountEUR = 0;
  const couponCode = typeof input.couponCode === 'string' ? input.couponCode.trim() : '';
  if (couponCode) {
    const v = await validateCouponAsync(couponCode, round2(totalEUR), 'EUR');
    if (!v || !v.isValid) {
      throw new PricingError('COUPON_INVALID', v?.reason || 'Coupon is not valid.');
    }
    discountEUR = Math.min(Number(v.discountAmount) || 0, dueBeforeDiscountEUR);
    coupon = { code: v.coupon?.code || couponCode.toUpperCase(), discountType: v.coupon?.discountType, discountValue: v.coupon?.discountValue };
  }

  const dueEUR = round2(Math.max(0, dueBeforeDiscountEUR - discountEUR));
  if (dueEUR < MIN_CHARGE_EUR) {
    throw new PricingError('AMOUNT_TOO_LOW', 'Amount is too low to charge.');
  }

  const rates = await getExchangeRates('EUR');
  const displayCurrency = normaliseCurrency(input.currency);

  return {
    car,
    carsParkId: str(car.carsParkId),
    groupId: str(car.groupId),
    rezId: str(car.rezId),
    days,
    paymentType,
    selectedExtras,
    baseEUR: round2(baseEUR),
    extrasEUR: round2(extrasEUR),
    commissionEUR: round2(commissionEUR),
    totalEUR: round2(totalEUR),
    discountEUR: round2(discountEUR),
    totalAfterDiscountEUR: round2(Math.max(0, totalEUR - discountEUR)),
    dueEUR,
    coupon,
    displayCurrency,
    dueInDisplayCurrency: round2(convertPrice(dueEUR, 'EUR', displayCurrency, rates)),
    totalInDisplayCurrency: round2(convertPrice(Math.max(0, totalEUR - discountEUR), 'EUR', displayCurrency, rates)),
    amountTRY: round2(convertPrice(dueEUR, 'EUR', 'TRY', rates)),
    rates
  };
};

/**
 * Does the amount the browser showed match our quote? Small FX differences are tolerated.
 */
const clientAmountMatches = (quote, clientAmount, clientCurrency) => {
  const amount = parseNum(clientAmount);
  if (!(amount > 0)) return false;
  const inEUR = convertPrice(amount, normaliseCurrency(clientCurrency), 'EUR', quote.rates);
  const tolerance = Math.max(0.5, quote.dueEUR * 0.02);
  return Math.abs(inEUR - quote.dueEUR) <= tolerance;
};

module.exports = { computeQuote, clientAmountMatches, calculateDays, PricingError, round2 };
