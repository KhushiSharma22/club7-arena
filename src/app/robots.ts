import type {MetadataRoute} from 'next';
import {SITE_ORIGIN} from '@/lib/seo';
import {isClientPreview} from '@/lib/preview-mode';
export default function robots():MetadataRoute.Robots{return isClientPreview()?{rules:{userAgent:'*',disallow:'/'}}:{rules:{userAgent:'*',allow:['/','/api/event-media/'],disallow:['/admin','/api/']},sitemap:SITE_ORIGIN+'/sitemap.xml'};}
