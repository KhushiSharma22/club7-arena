import {handle,json,body,sameOrigin,requireAdmin} from '@/lib/server/http';
import {emailStatus,retryEmail} from '@/lib/server/email';
export const runtime='nodejs';
export async function GET(request:Request){return handle(async()=>{await requireAdmin();return json(emailStatus(new URL(request.url).searchParams));});}
export async function POST(request:Request){return handle(async()=>{sameOrigin(request);const admin=await requireAdmin();const data=await body(request);return json(retryEmail(data.id,admin.id));});}
