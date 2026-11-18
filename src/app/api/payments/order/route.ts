import {body,handle,json,sameOrigin} from "@/lib/server/http";
import {createPaymentOrder} from "@/lib/server/payments";
export const runtime="nodejs";
export async function POST(request:Request){return handle(async()=>{sameOrigin(request);return json(await createPaymentOrder(await body(request)));});}
