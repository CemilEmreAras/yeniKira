// Türev API için örnek (mock) veri kaynağı.
// TUREV_MODE=live olmadığı sürece externalApiService bu dosyayı kullanır.
// Buradaki tüm veriler uydurmadır; hiçbir dış servise istek atılmaz.
// Alan adları ve formatlar gerçek Türev yanıtlarıyla aynıdır (string değerler, "True"/"False" vb.).

const LOCATIONS = [
  { location_id: '101', location_name: 'İstanbul Havalimanı IN_Terminal', address: 'Tayakadın, Terminal Cd. No:1, Arnavutköy', city: 'İstanbul', country: 'Turkey' },
  { location_id: '102', location_name: 'Sabiha Gökçen Havalimanı IN_Terminal', address: 'Sanayi, Havalimanı Cd., Pendik', city: 'İstanbul', country: 'Turkey' },
  { location_id: '103', location_name: 'Antalya Havalimanı IN_Terminal', address: 'Yeşilköy, Muratpaşa', city: 'Antalya', country: 'Turkey' },
  { location_id: '104', location_name: 'İzmir Adnan Menderes Havalimanı IN_Terminal', address: 'Dokuz Eylül, Gaziemir', city: 'İzmir', country: 'Turkey' },
  { location_id: '105', location_name: 'Ankara Esenboğa Havalimanı IN_Terminal', address: 'Balıkhisar, Çubuk', city: 'Ankara', country: 'Turkey' },
  { location_id: '106', location_name: 'Dalaman Havalimanı IN_Terminal', address: 'Ege Mahallesi, Dalaman', city: 'Muğla', country: 'Turkey' },
  { location_id: '107', location_name: 'İstanbul Şişli Ofis', address: 'Mecidiyeköy, Büyükdere Cd. No:10, Şişli', city: 'İstanbul', country: 'Turkey' }
];

// image_path: FE public/images/mock-cars/ altındaki dosya adları (TUREV_IMAGE_BASE_URL ile birleşir)
const GROUPS = [
  { group_id: '1', group_name: 'Ekonomik', brand: 'FIAT', type: 'EGEA', image_path: 'photo/economy.webp', sipp: 'CDMR', fuel: 'Benzin', transmission: 'Manuel', chairs: '5', big_bags: '1', small_bags: '2', daily: 28, provision: '1500' },
  { group_id: '2', group_name: 'Ekonomik', brand: 'RENAULT', type: 'CLIO', image_path: 'photo/compact.webp', sipp: 'EDAR', fuel: 'Benzin', transmission: 'Otomatik', chairs: '5', big_bags: '1', small_bags: '2', daily: 34, provision: '1500' },
  { group_id: '3', group_name: 'Orta', brand: 'TOYOTA', type: 'COROLLA', image_path: 'photo/sedan.webp', sipp: 'IDAR', fuel: 'Hibrit', transmission: 'Otomatik', chairs: '5', big_bags: '2', small_bags: '2', daily: 45, provision: '2000' },
  { group_id: '4', group_name: 'SUV', brand: 'DACIA', type: 'DUSTER', image_path: 'photo/suv.webp', sipp: 'IFMR', fuel: 'Dizel', transmission: 'Manuel', chairs: '5', big_bags: '3', small_bags: '2', daily: 48, provision: '2400' },
  { group_id: '5', group_name: 'SUV', brand: 'PEUGEOT', type: '3008', image_path: 'photo/suv.webp', sipp: 'SFAR', fuel: 'Dizel', transmission: 'Otomatik', chairs: '5', big_bags: '3', small_bags: '3', daily: 62, provision: '3000' },
  { group_id: '6', group_name: 'Premium', brand: 'BMW', type: '520i', image_path: 'photo/premium.webp', sipp: 'PDAR', fuel: 'Benzin', transmission: 'Otomatik', chairs: '5', big_bags: '3', small_bags: '2', daily: 110, provision: '5000' },
  { group_id: '7', group_name: 'Minivan', brand: 'FORD', type: 'TOURNEO', image_path: 'photo/van.webp', sipp: 'KMMV', fuel: 'Dizel', transmission: 'Manuel', chairs: '9', big_bags: '4', small_bags: '4', daily: 85, provision: '3500' }
];

const delay = (ms = 150) => new Promise((r) => setTimeout(r, ms));

const getLocations = async () => {
  await delay();
  return LOCATIONS.map((l) => ({ ...l }));
};

const getGroups = async () => {
  await delay();
  return GROUPS.map(({ group_id, group_name, brand, type, image_path }) => ({ group_id, group_name, brand, type, image_path }));
};

const dayDiff = (a, b) => {
  const ms = new Date(b).setHours(0, 0, 0, 0) - new Date(a).setHours(0, 0, 0, 0);
  return Math.max(1, Math.round(ms / 86400000));
};

const getAvailableCars = async (params = {}) => {
  const { pickupId, dropoffId, pickupDate, dropoffDate, currency = 'EURO' } = params;
  if (!pickupId) throw new Error('Pickup_ID parametresi eksik veya geçersiz');
  if (!dropoffId) throw new Error('Drop_Off_ID parametresi eksik veya geçersiz');
  if (!pickupDate || !dropoffDate) throw new Error('Tarih parametreleri eksik');
  await delay(300);

  const days = dayDiff(pickupDate, dropoffDate);
  const oneWay = String(pickupId) !== String(dropoffId);

  return GROUPS.map((g, i) => {
    const parkId = `${900000 + Number(pickupId) * 10 + i}`;
    return {
      rez_id: `XML-${parkId}`,
      cars_park_id: parkId,
      cars_park_name: String(i + 1),
      group_id: g.group_id,
      car_name: `${g.brand}-${g.type}-${g.transmission.toUpperCase()}-${g.fuel.toUpperCase()}`,
      driving_license_age: '2',
      driver_age: '21',
      sipp: g.sipp,
      days: String(days),
      daily_rental: String(g.daily),
      total_rental: String(g.daily * days),
      currency,
      currency_symbol: 'EUR',
      reservation_source: 'HW RENTAL WEB',
      reservation_source_id: '0',
      km_limit: '0',
      drop: oneWay ? '50' : '0',
      provision: g.provision,
      big_bags: g.big_bags,
      small_bags: g.small_bags,
      chairs: g.chairs,
      brand: g.brand,
      type: g.type,
      fuel: g.fuel,
      transmission: g.transmission,
      group_str: g.group_name,
      image_path: g.image_path,
      car_web_id: String(i + 1),
      location_name: '',
      service: 'False',
      rent_path: '',
      car_exemption: g.provision,
      payment_method: '',
      young_drive_age: '21',
      young_drive_driver_age: '0',
      Services: [
        { service_name: 'Young_Driver', service_title: 'Young Driver', service_desc: 'Young Driver', service_total_price: String(10 * days) },
        { service_name: 'Baby_Seat', service_title: 'Bebek Koltuğu', service_desc: '', service_total_price: String(8 * days) },
        { service_name: 'Addition_Drive', service_title: 'Ek Sürücü', service_desc: '', service_total_price: String(5 * days) }
      ]
    };
  });
};

let mockCounter = 1000;

const saveReservation = async (reservationData = {}) => {
  await delay(300);
  mockCounter += 1;
  const rezId = reservationData.yourRezId || `MOCK-${Date.now()}`;
  console.log('🧪 [MOCK] Rezervasyon Türev\'e GÖNDERİLMEDİ (örnek mod). rez_id:', rezId);
  return [{ success: 'True', Status: 'True', rez_id: rezId, rez_kayit_no: String(mockCounter), ID: String(mockCounter) }];
};

const cancelReservation = async (rezId, id) => {
  await delay();
  console.log('🧪 [MOCK] İptal Türev\'e GÖNDERİLMEDİ (örnek mod).', rezId, id);
  return [{ success: 'True', Status: 'True', rez_id: rezId, ID: id }];
};

module.exports = { getLocations, getGroups, getAvailableCars, saveReservation, cancelReservation };
