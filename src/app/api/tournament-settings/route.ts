import {handle,json} from '@/lib/server/http';
import {tournamentSettings} from '@/lib/server/settings';
export const runtime='nodejs';
export async function GET(){return handle(()=>json(tournamentSettings()));}
