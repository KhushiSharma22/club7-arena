import {body,handle,json,sameOrigin,requireAdmin} from '@/lib/server/http';
import {listEvents,saveEvent,deleteEvent,restoreEvent} from '@/lib/server/events';
export const runtime='nodejs';
export async function GET(request:Request){return handle(async()=>{await requireAdmin();return json({events:listEvents(true,new URL(request.url).searchParams.get("includeDeleted")==="1")});});}
export async function POST(request:Request){return handle(async()=>{sameOrigin(request);const admin=await requireAdmin();const data=await body(request,65536);return json(data.action==="restore"?restoreEvent(data,admin.id):saveEvent(data,admin.id),data.action==="restore"?200:201);});}
export async function PATCH(request:Request){return handle(async()=>{sameOrigin(request);const admin=await requireAdmin();return json(saveEvent(await body(request,65536),admin.id));});}

export async function DELETE(request:Request){return handle(async()=>{sameOrigin(request);const admin=await requireAdmin();return json(deleteEvent(await body(request),admin.id));});}
