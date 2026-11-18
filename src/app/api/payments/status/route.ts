import {body,handle,json,sameOrigin,ApiError} from "@/lib/server/http";
import {ownedBooking,reconcileBooking} from "@/lib/server/payments";
import {consumeRateLimit} from "@/lib/server/auth";
export const runtime="nodejs";
export async function POST(request:Request){return handle(async()=>{sameOrigin(request);const b=ownedBooking(await body(request));if(!consumeRateLimit(`payment-status:${b.id}`,30,60000))throw new ApiError(429,"Please wait before checking again.");return json(await reconcileBooking(b.id));});}
