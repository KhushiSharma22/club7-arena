import {body,handle,json,sameOrigin,requireAdmin} from "@/lib/server/http";
import {listEnquiries,updateEnquiry} from "@/lib/server/enquiries";
export const runtime="nodejs";
export async function GET(request:Request){return handle(async()=>{await requireAdmin();return json(listEnquiries(new URL(request.url).searchParams));});}
export async function PATCH(request:Request){return handle(async()=>{sameOrigin(request);const admin=await requireAdmin();return json(updateEnquiry(await body(request),admin.id));});}
