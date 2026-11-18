import {handle,json,ApiError} from "@/lib/server/http";
import {processWebhook} from "@/lib/server/webhooks";
export const runtime="nodejs";
export async function POST(request:Request){return handle(async()=>{
 const reader=request.body?.getReader();if(!reader)throw new ApiError(400,"Missing body.");
 const chunks:Uint8Array[]=[];let size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>262144){await reader.cancel();throw new ApiError(413,"Payload too large.");}chunks.push(value);}
 return json(await processWebhook(Buffer.concat(chunks).toString("utf8"),request.headers.get("x-razorpay-signature"),request.headers.get("x-razorpay-event-id")));
});}
