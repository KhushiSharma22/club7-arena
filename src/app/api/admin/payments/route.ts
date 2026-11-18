import {body,handle,json,sameOrigin,requireAdmin} from "@/lib/server/http";
import {reconcileBooking,reconcileOrderLink} from "@/lib/server/payments";
import {text} from "@/lib/server/booking-store";
export const runtime="nodejs";
export async function POST(request:Request){return handle(async()=>{sameOrigin(request);const admin=await requireAdmin(),data=await body(request);return json(data.orderId?await reconcileOrderLink(data,admin.id):await reconcileBooking(text(data.bookingId,"booking reference"),admin.id));});}
