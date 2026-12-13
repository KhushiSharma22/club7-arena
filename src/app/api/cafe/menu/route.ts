import {handle,json} from '@/lib/server/http';
import {cafeMenu} from '@/lib/server/cafe';
export const runtime='nodejs';
export async function GET(){return handle(()=>json({items:cafeMenu()}));}
