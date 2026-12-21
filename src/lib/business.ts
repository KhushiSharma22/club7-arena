import {INSTAGRAM_PROFILE} from './social-data';
/** Confirmed venue facts from the client and existing venue/location pages.
 * Postal code, coordinates, legal operator and public email remain owner-confirmation items.
 */
export const BUSINESS = {
  name: 'Club 7 Arena',
  alternateNames: ['Club 7', 'Club 7 Sector 89', 'club7.org.in'],
  origin: 'https://www.club7.org.in',
  phone: '+919911046717',
  displayPhone: '9911046717',
  whatsappNumber: '919911046717',
  street: 'Plot 7, Kheri Kala, near Power House, Sector 89',
  city: 'Faridabad',
  region: 'Haryana',
  country: 'IN',
  addressText: 'Club 7 Arena, Plot 7, Kheri Kala, near Power House, Sector 89, Faridabad, Haryana',
  placeId: 'ChIJFwpZlX7dDDkR8h-G9Z3kIV8',
  // Pin of the public Google Business Profile listing (checked 2026-12-15). Postal code stays out until the owner confirms it.
  latitude: 28.4116763,
  longitude: 77.3707316,
  maps: 'https://www.google.com/maps/search/?api=1&query=Club%207%20Sector%2089%20Faridabad&query_place_id=ChIJFwpZlX7dDDkR8h-G9Z3kIV8',
  instagram: INSTAGRAM_PROFILE,
  hoursLabel: 'Open 24 hours',
  // Existing public claim; owner should reconfirm special hours and coaching/café hours separately.
  opens: '00:00',
  closes: '23:59',
} as const;
