import {body,handle,json,sameOrigin,requireAdmin} from '@/lib/server/http';
import {cafeMenu,saveCafeItem} from '@/lib/server/cafe';
export const runtime='nodejs';
export async function GET(){return handle(async()=>{await requireAdmin();return json({items:cafeMenu(true)});});}
export async function POST(request:Request){return handle(async()=>{sameOrigin(request);const admin=await requireAdmin();return json(saveCafeItem(await body(request),admin.id));});}
