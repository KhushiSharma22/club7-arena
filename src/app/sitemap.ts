import type {MetadataRoute} from 'next';
import {absoluteUrl} from '@/lib/seo';
import {sports} from '@/lib/sports-seo';
import {listEvents} from '@/lib/server/events';
import {isClientPreview} from '@/lib/preview-mode';
import {publishedPosts,hasPublishedPosts} from '@/lib/blog';
export const dynamic='force-dynamic';
export const runtime='nodejs';
// The day each page's own text last changed on the live site. Google trusts these dates only while they are true:
// change one only when that page's text, links or structured data change, never for a deploy alone. No date is better than a guess.
const changed:Record<string,string>={
  '/':'2026-12-25','/play':'2026-12-29','/academy':'2026-12-27','/events':'2026-12-21','/events/birthday':'2026-12-21','/events/corporate':'2026-12-27','/events/tournament':'2026-12-29','/location':'2026-12-21',
  '/sports/box-cricket':'2026-12-29','/sports/football':'2026-12-27','/sports/pickleball':'2026-12-29',
};
const day=(date:string)=>new Date(date+'T09:00:00+05:30');
export default function sitemap():MetadataRoute.Sitemap{if(isClientPreview())return [];const paths=['/','/play','/academy','/events','/events/birthday','/events/corporate','/events/tournament','/location','/socials',...(hasPublishedPosts()?['/blog']:[]),...Object.keys(sports).map(sport=>`/sports/${sport}`)];const posts=publishedPosts(),newest=posts.map(post=>post.updatedAt).sort().at(-1),dates:Record<string,string|undefined>={...changed,'/blog':newest};return [...paths.map(path=>({url:absoluteUrl(path),...(dates[path]?{lastModified:day(dates[path])}:{})})),...posts.map(post=>({url:absoluteUrl(`/blog/${post.slug}`),lastModified:day(post.updatedAt)})),...listEvents().map(event=>({url:absoluteUrl(`/events/${event.slug}`),lastModified:new Date(event.updatedAt)}))];}
