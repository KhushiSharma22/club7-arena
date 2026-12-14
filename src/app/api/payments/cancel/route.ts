import {ApiError,body,handle,json,sameOrigin} from "@/lib/server/http";
import {consumeRateLimit} from "@/lib/server/auth";
import {cancelCheckout,ownedBooking} from "@/lib/server/payments";
export const runtime="nodejs";
export async function POST(request:Request){return handle(async()=>{sameOrigin(request);const data=await body(request),booking=ownedBooking(data);if(!consumeRateLimit(`payment-cancel:${booking.id}`,5,60000))throw new ApiError(429,"Please wait a moment before trying again.");return json(await cancelCheckout(data));});}
