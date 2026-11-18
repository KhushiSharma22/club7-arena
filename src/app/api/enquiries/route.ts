import {body,handle,json,sameOrigin,ApiError} from "@/lib/server/http";
import {createEnquiry} from "@/lib/server/enquiries";
import {consumeRateLimit,hash} from "@/lib/server/auth";
export const runtime="nodejs";
export async function POST(request:Request){return handle(async()=>{sameOrigin(request);const data=await body(request);if(typeof data.phone!=="string"||data.phone.length>25)throw new ApiError(400,"Enter a valid phone number.");if(!consumeRateLimit("enquiries-global",500,3600000)||!consumeRateLimit(`enquiry:${hash(data.phone.replace(/\D/g,""))}`,20,3600000))throw new ApiError(429,"Too many submissions. Please try later.");return json(createEnquiry(data),201);});}
