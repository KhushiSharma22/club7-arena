import {BUSINESS} from './business';

/** E.164 digits shared with the public venue configuration. */
export const WHATSAPP_NUMBER_DEMO: string = BUSINESS.whatsappNumber;

export function whatsappHref(message: string): string {
  return `https://wa.me/${BUSINESS.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export const WHATSAPP_HREF = whatsappHref("Hi Club 7, I'd like to book a slot.");

export const WHATSAPP_MESSAGES = {
  booking: "Hi Club 7, I'd like to book a slot.",
  availability: "Hi Club 7, can you tell me tonight's availability?",
  cricket: "Hi Club 7, I want to check box cricket slots.",
  football: "Hi Club 7, I want to check football availability.",
  pickleball: "Hi Club 7, I want to check pickleball slots.",
  academy: "Hi Club 7, I'd like to enquire about cricket coaching for my child. Please share current timings and joining details.",
  support: "Hi Club 7, I have a question about equipment, arrival, weather or changing a booking.",
  teamDay: "Hi Club 7, I'm planning a team outing.",
  birthday: "Hi Club 7, I'd like to plan a birthday.",
  events: "Hi Club 7, I'd like to plan an event.",
  tournament: "Hi Club 7, I'd like to enquire about tournaments.",
} as const;

/** Search link until the owner confirms a permanent Place ID. */
export const DIRECTIONS_HREF = BUSINESS.maps;
