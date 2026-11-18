import {body,handle,json,sameOrigin} from "@/lib/server/http";
import {verifyCheckout} from "@/lib/server/payments";
export const runtime="nodejs";
export async function POST(request:Request){return handle(async()=>{sameOrigin(request);return json(await verifyCheckout(await body(request)));});}
