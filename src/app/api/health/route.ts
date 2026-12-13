import {getDb} from '@/lib/server/db';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export function GET(){try{if(process.env.CLUB7_PREVIEW_MODE==='1')throw new Error('preview');getDb().prepare('SELECT 1').get();return Response.json({ok:true},{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({ok:false},{status:503,headers:{'Cache-Control':'no-store'}});}}
