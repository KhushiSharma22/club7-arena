import {getDb} from './db';
import {ApiError} from './http';
import {audit} from './booking-store';
export type TournamentSettings={players:Record<string,number>;version:number};
const defaults:Record<string,number>={'Box Cricket':11,Football:7,Pickleball:2};
export function tournamentSettings():TournamentSettings{const row=getDb().prepare("SELECT value,updatedAt FROM settings WHERE key='tournament'").get() as {value:string;updatedAt:number}|undefined;return row?{players:JSON.parse(row.value),version:row.updatedAt}:{players:defaults,version:0};}
export function saveTournamentSettings(data:Record<string,unknown>,adminId:string){
 const players=data.players as Record<string,unknown>|undefined;
 if(!players||Object.keys(defaults).some(s=>!Number.isInteger(players[s])||Number(players[s])<1||Number(players[s])>100))throw new ApiError(400,'Set a player count from 1 to 100 for each sport.');
 return getDb().transaction(()=>{const current=tournamentSettings();if(data.version!==current.version)throw new ApiError(409,'Settings changed. Refresh before saving.');const next=Object.fromEntries(Object.keys(defaults).map(s=>[s,players[s]]));const version=Math.max(Date.now(),current.version+1);getDb().prepare("INSERT INTO settings(key,value,updatedAt) VALUES('tournament',?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updatedAt=excluded.updatedAt").run(JSON.stringify(next),version);audit(adminId,'tournament.settings','players');return {players:next,version};}).immediate();
}
