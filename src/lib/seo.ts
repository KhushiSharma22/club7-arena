import {BUSINESS} from './business';
import type {Metadata} from 'next';
export const SITE_ORIGIN=BUSINESS.origin;
export const SITE_NAME=BUSINESS.name;
export const VENUE_PHONE=BUSINESS.phone;
export const VENUE_ADDRESS={ '@type':'PostalAddress',streetAddress:BUSINESS.street,addressLocality:BUSINESS.city,addressRegion:BUSINESS.region,postalCode:BUSINESS.postalCode,addressCountry:BUSINESS.country};
export const VENUE_ID=SITE_ORIGIN+'/#venue';
export function absoluteUrl(path:string){return new URL(path,SITE_ORIGIN).href;}
export function pageMetadata({title,description,path,image='/venue/night-aerial-clean.webp',noIndex=false,brandSuffix=true}:{title:string;description:string;path:string;image?:string;noIndex?:boolean;brandSuffix?:boolean}):Metadata{
 const fullTitle=brandSuffix?`${title} | ${SITE_NAME}`:title;
 return {title:{absolute:fullTitle},description,alternates:{canonical:absoluteUrl(path)},openGraph:{title:fullTitle,description,url:absoluteUrl(path),siteName:SITE_NAME,locale:'en_IN',type:'website',images:[{url:absoluteUrl(image),alt:title}]},twitter:{card:'summary_large_image',title:fullTitle,description,images:[absoluteUrl(image)]},...(noIndex?{robots:{index:false,follow:false}}:{})};
}
export function jsonLd(value:unknown){return JSON.stringify(value).replace(/</g,'\\u003c');}
export function breadcrumbs(items:{name:string;path:string}[]){return {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:items.map((item,i)=>({'@type':'ListItem',position:i+1,name:item.name,item:absoluteUrl(item.path)}))};}
export function serviceData(name:string,description:string,path:string,extra:Record<string,unknown>={}){return {'@context':'https://schema.org','@type':'Service','@id':absoluteUrl(path)+'#service',name,description,url:absoluteUrl(path),provider:{'@id':VENUE_ID},areaServed:{'@type':'City',name:'Faridabad'},...extra};}
export const venueData={
 '@context':'https://schema.org','@graph':[
  {'@type':'WebSite','@id':SITE_ORIGIN+'/#website',url:SITE_ORIGIN+'/',name:SITE_NAME,alternateName:[...BUSINESS.alternateNames],inLanguage:'en-IN',publisher:{'@id':VENUE_ID}},
  {'@type':'SportsActivityLocation','@id':VENUE_ID,name:SITE_NAME,alternateName:[...BUSINESS.alternateNames],sameAs:[BUSINESS.instagram],url:SITE_ORIGIN+'/',description:'Box cricket, football and pickleball with kids’ cricket coaching, group events and a café in Sector 89, Faridabad.',telephone:VENUE_PHONE,image:absoluteUrl('/venue/night-aerial-clean.webp'),address:VENUE_ADDRESS,geo:{'@type':'GeoCoordinates',latitude:BUSINESS.latitude,longitude:BUSINESS.longitude},openingHoursSpecification:{'@type':'OpeningHoursSpecification',dayOfWeek:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],opens:BUSINESS.opens,closes:BUSINESS.closes},hasMap:BUSINESS.maps,amenityFeature:['On-site café','Parking','Washrooms','Drinking water','Seating'].map(name=>({'@type':'LocationFeatureSpecification',name,value:true}))}
 ]
};
