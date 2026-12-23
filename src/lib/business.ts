import {INSTAGRAM_PROFILE} from './social-data';
/** Confirmed venue facts from the client and existing venue/location pages.
 * Legal operator and public email remain owner-confirmation items.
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
  postalCode: '121014',
  country: 'IN',
  addressText: 'Club 7 Arena, Plot 7, Kheri Kala, near Power House, Sector 89, Faridabad, Haryana',
  placeId: 'ChIJFwpZlX7dDDkR8h-G9Z3kIV8',
  // Public Google Business Profile pin; the founder confirmed on 23 Dec 2026 that it sits on the entrance.
  latitude: 28.4147933,
  longitude: 77.3670535,
  maps: 'https://www.google.com/maps/search/?api=1&query=Club%207%20Sector%2089%20Faridabad&query_place_id=ChIJFwpZlX7dDDkR8h-G9Z3kIV8',
  instagram: INSTAGRAM_PROFILE,
  hoursLabel: 'Open 24 hours',
  // Existing public claim; owner should reconfirm special hours and coaching/café hours separately.
  opens: '00:00',
  closes: '23:59',
} as const;
