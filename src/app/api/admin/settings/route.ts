import {body,handle,json,sameOrigin,requireAdmin} from '@/lib/server/http';
import {tournamentSettings,saveTournamentSettings} from '@/lib/server/settings';
export const runtime='nodejs';
export async function GET(){return handle(async()=>{await requireAdmin();return json(tournamentSettings());});}
export async function PATCH(request:Request){return handle(async()=>{sameOrigin(request);const admin=await requireAdmin();return json(saveTournamentSettings(await body(request),admin.id));});}
