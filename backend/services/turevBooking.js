// Builds the Türev booking request from a stored order (pendingData).
// Used by the bank callback (first attempt) and by the admin panel ("send to Türev again"),
// so both always send exactly the same thing.
//
// Supports the current order format (pickupTime "HH:MM", extras.selected booleans, prices in EUR)
// and older records (pickupHour/pickupMin fields, extras flags at the top level).

const toHM = (time, hour, min, fallback = '10:00') => {
  if (typeof time === 'string' && /^\d{1,2}:\d{2}$/.test(time)) {
    const [h, m] = time.split(':').map((n) => parseInt(n, 10));
    return [h, m];
  }
  if (hour !== undefined && hour !== null && hour !== '') {
    return [parseInt(hour, 10) || 0, parseInt(min, 10) || 0];
  }
  return fallback.split(':').map((n) => parseInt(n, 10));
};

const buildTurevBooking = (pd = {}, orderId) => {
  const user = pd.user || {};
  const sel = (pd.extras && typeof pd.extras.selected === 'object' && pd.extras.selected) || pd.extras || {};
  const onOff = (k) => (sel[k] ? 'ON' : 'OFF');
  const [pickupHour, pickupMin] = toHM(pd.pickupTime, pd.pickupHour, pd.pickupMin);
  const [dropoffHour, dropoffMin] = toHM(pd.dropoffTime, pd.dropoffHour, pd.dropoffMin);

  return {
    pickupId: pd.pickupId,
    dropoffId: pd.dropoffId,
    name: user.firstName || '',
    surname: user.lastName || '',
    mobilePhone: user.phone || '',
    mailAddress: user.email || '',
    rentalId: user.licenseNumber || user.passportNo || '',
    carsParkId: pd.carsParkId,
    groupId: pd.groupId,
    rezId: pd.rezId,
    pickupDate: pd.pickupDate,
    dropoffDate: pd.dropoffDate,
    pickupHour,
    pickupMin,
    dropoffHour,
    dropoffMin,
    address: pd.pickupLocation?.address || '',
    district: pd.pickupLocation?.district || '',
    city: pd.pickupLocation?.city || '',
    country: user.country || '',
    flightNumber: user.flightNumber || '',
    currency: 'EURO',
    babySeat: onOff('babySeat'),
    navigation: onOff('navigation'),
    additionalDriver: onOff('additionalDriver'),
    cdw: onOff('cdw'),
    scdw: onOff('scdw'),
    lcf: onOff('lcf'),
    youngDriver: onOff('youngDriver'),
    yourRezId: orderId,
    yourRentPrice: pd.basePrice ?? pd.calculatedBasePrice ?? 0,
    yourExtraPrice: pd.extras?.totalExtrasPrice ?? pd.extras?.totalExtraPrice ?? 0,
    yourDropPrice: pd.dropoffLocation?.sameLocation ? 0 : (pd.car?.drop || 0),
    paymentType: 1
  };
};

/** Türev returns an array or an object; pull the reservation id out of either. */
const extractRezId = (response) => {
  const first = Array.isArray(response) ? response[0] : response;
  return first?.rez_id || first?.id || first?.Rez_ID || null;
};

module.exports = { buildTurevBooking, extractRezId };
