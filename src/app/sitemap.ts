import type {MetadataRoute} from 'next';
import {absoluteUrl} from '@/lib/seo';
import {sports} from '@/lib/sports-seo';
import {listEvents} from '@/lib/server/events';
import {isClientPreview} from '@/lib/preview-mode';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export default function sitemap():MetadataRoute.Sitemap{if(isClientPreview())return [];const paths=['/','/play','/academy','/events','/events/birthday','/events/corporate','/events/tournament','/location','/socials',...Object.keys(sports).map(sport=>`/sports/${sport}`)];return [...paths.map(path=>({url:absoluteUrl(path)})),...listEvents().map(event=>({url:absoluteUrl(`/events/${event.slug}`),lastModified:new Date(event.updatedAt)}))];}
