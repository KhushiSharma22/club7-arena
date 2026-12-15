import { body, handle, json, sameOrigin, ApiError } from "@/lib/server/http";
import { consumeRateLimit } from "@/lib/server/auth";
import { customerBookingReceipt, ownedBooking } from "@/lib/server/payments";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handle(async () => {
    sameOrigin(request);
    const data = await body(request);
    const booking = ownedBooking(data);
    if (!consumeRateLimit(`booking-receipt:${booking.id}`, 30, 60_000)) throw new ApiError(429, "Please wait before opening this booking again.");
    return json(customerBookingReceipt(data));
  });
}
