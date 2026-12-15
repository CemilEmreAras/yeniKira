// Same rule as frontend/src/utils/countryKey.js: "Türkiye" -> "turkiye", "United States" -> "united-states".
const countryKey = (name) => String(name || '')
  .replace(/ı/g, 'i').replace(/İ/g, 'I')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// Country of a location record from the rental system (field names differ between sources).
const locationCountry = (loc) => {
  if (!loc || typeof loc !== 'object') return '';
  const v = loc.country ?? loc.Country ?? loc.country_name ?? loc.Country_Name ?? loc.CountryName ?? loc.ulke ?? loc.Ulke ?? '';
  return String(v).trim();
};

module.exports = { countryKey, locationCountry };
