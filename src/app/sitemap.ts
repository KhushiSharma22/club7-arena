import type {MetadataRoute} from 'next';
import {absoluteUrl} from '@/lib/seo';
import {sports} from '@/lib/sports-seo';
import {listEvents} from '@/lib/server/events';
import {isClientPreview} from '@/lib/preview-mode';
import {publishedPosts,hasPublishedPosts} from '@/lib/blog';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export default function sitemap():MetadataRoute.Sitemap{if(isClientPreview())return [];const paths=['/','/play','/academy','/events','/events/birthday','/events/corporate','/events/tournament','/location','/socials',...(hasPublishedPosts()?['/blog']:[]),...Object.keys(sports).map(sport=>`/sports/${sport}`)];return [...paths.map(path=>({url:absoluteUrl(path)})),...publishedPosts().map(post=>({url:absoluteUrl(`/blog/${post.slug}`),lastModified:new Date(post.updatedAt+'T09:00:00+05:30')})),...listEvents().map(event=>({url:absoluteUrl(`/events/${event.slug}`),lastModified:new Date(event.updatedAt)}))];}
