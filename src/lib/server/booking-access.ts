import { createHmac, timingSafeEqual } from "node:crypto";

function linkSecret() {
  // The separate, already-required webhook secret is reused with a distinct HMAC purpose.
  return process.env.CLUB7_BOOKING_LINK_SECRET || process.env.RAZORPAY_WEBHOOK_SECRET || "";
}

export function bookingEmailToken(bookingId: string, checkoutTokenHash: string | null | undefined) {
  const secret = linkSecret();
  if (!secret || !checkoutTokenHash) return null;
  return createHmac("sha256", secret).update(`club7-customer-booking-link:v1:${bookingId}:${checkoutTokenHash}`).digest("hex");
}

export function isBookingEmailToken(token: string, bookingId: string, checkoutTokenHash: string | null | undefined) {
  const expected = bookingEmailToken(bookingId, checkoutTokenHash);
  if (!expected || !/^[a-f0-9]{64}$/.test(token)) return false;
  return timingSafeEqual(Buffer.from(token, "hex"), Buffer.from(expected, "hex"));
}
