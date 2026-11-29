import type {PlaySportId} from "./play-data";
export const VENUE_AREAS = [
 {name:"Turf 1",sports:["cricket"]},
 {name:"Turf 2",sports:["cricket","football"]},
 {name:"Pickleball Court",sports:["pickleball"]},
] as const;
export function areasForSport(sport:PlaySportId){return VENUE_AREAS.filter(area=>(area.sports as readonly string[]).includes(sport));}
