import {body,handle,json,sameOrigin,requireAdmin} from '@/lib/server/http';
import {listCafeOrders,updateCafeOrder} from '@/lib/server/cafe';
import {expireHolds} from '@/lib/server/booking-store';
export const runtime='nodejs';
export async function GET(request:Request){return handle(async()=>{await requireAdmin();expireHolds();return json(listCafeOrders(new URL(request.url).searchParams));});}
export async function PATCH(request:Request){return handle(async()=>{sameOrigin(request);const admin=await requireAdmin();return json(updateCafeOrder(await body(request),admin.id));});}
