import type {MetadataRoute} from 'next';
import {absoluteUrl} from '@/lib/seo';
import {sports} from '@/lib/sports-seo';
import {listEvents} from '@/lib/server/events';
import {isClientPreview} from '@/lib/preview-mode';
import {publishedPosts,hasPublishedPosts} from '@/lib/blog';
export const dynamic='force-dynamic';
export const runtime='nodejs';
// The day the page's own text, links, title or own structured data last changed on the live site, proven by comparing every
// live version since 20 December 2026. Change a date only when that page's content changes, never for a deploy, a photo or
// the venue details that every page shares. A page whose own content hasn't changed since then has no date: better none than a guess.
const changed:Record<string,string>={
  '/':'2026-12-27','/play':'2027-01-02','/academy':'2026-12-27','/events/corporate':'2026-12-27','/events/tournament':'2026-12-29',
  '/sports/box-cricket':'2026-12-29','/sports/football':'2026-12-27','/sports/pickleball':'2026-12-30',
};
export default function sitemap():MetadataRoute.Sitemap{if(isClientPreview())return [];const paths=['/','/play','/academy','/events','/events/birthday','/events/corporate','/events/tournament','/location','/socials',...(hasPublishedPosts()?['/blog']:[]),...Object.keys(sports).map(sport=>`/sports/${sport}`)];const posts=publishedPosts(),newest=posts.map(post=>post.updatedAt).sort().at(-1),dates:Record<string,string|undefined>={...changed,'/blog':newest};return [...paths.map(path=>({url:absoluteUrl(path),...(dates[path]?{lastModified:dates[path]}:{})})),...posts.map(post=>({url:absoluteUrl(`/blog/${post.slug}`),lastModified:new Date(post.updatedAt+'T09:00:00+05:30')})),...listEvents().map(event=>({url:absoluteUrl(`/events/${event.slug}`),lastModified:new Date(event.updatedAt)}))];}
