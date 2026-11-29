import {cookies} from 'next/headers';
import {getDb} from '@/lib/server/db';
import {COOKIE,sessionAdmin} from '@/lib/server/auth';
import {isClientPreview} from '@/lib/preview-mode';
export const runtime='nodejs';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(isClientPreview()||!(/^[a-f0-9-]{36}$/).test(id))return new Response(null,{status:404});
 const db=getDb(),url=`/api/event-media/${id}`;
 const published=!!db.prepare("SELECT id FROM events WHERE status='published' AND deletedAt IS NULL AND (cover=? OR EXISTS(SELECT 1 FROM json_each(events.gallery) WHERE value=?)) LIMIT 1").get(url,url);
 if(!published&&!sessionAdmin((await cookies()).get(COOKIE)?.value))return new Response(null,{status:404});
 const row=db.prepare('SELECT bytes,mime FROM eventMedia WHERE id=?').get(id) as {bytes:Buffer;mime:string}|undefined;
 if(!row)return new Response(null,{status:404});return new Response(new Uint8Array(row.bytes),{headers:{'Content-Type':row.mime,'Cache-Control':published?'public, max-age=31536000, immutable':'private, no-store','X-Content-Type-Options':'nosniff'}});
}
