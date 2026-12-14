import type {MetadataRoute} from 'next';
import {SITE_ORIGIN} from '@/lib/seo';
import {isClientPreview} from '@/lib/preview-mode';
/** Public preview pages must remain crawlable so search engines can read their noindex tags. */
export default function robots():MetadataRoute.Robots{return {rules:{userAgent:'*',allow:['/','/api/event-media/'],disallow:['/admin','/api/']},...(!isClientPreview()?{sitemap:SITE_ORIGIN+'/sitemap.xml'}:{})};}
