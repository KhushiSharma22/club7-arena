import type {Metadata} from 'next';
export const SITE_ORIGIN='https://www.club7.org.in';
export const SITE_NAME='Club 7 Arena';
export const VENUE_PHONE='+919911046717';
export const VENUE_ADDRESS={ '@type':'PostalAddress',streetAddress:'Plot 7, Kheri Kala, near Power House, Sector 89',addressLocality:'Faridabad',addressRegion:'Haryana',addressCountry:'IN'};
export const VENUE_ID=SITE_ORIGIN+'/#venue';
export function absoluteUrl(path:string){return new URL(path,SITE_ORIGIN).href;}
export function pageMetadata({title,description,path,image='/venue/night-aerial-clean.webp',noIndex=false}:{title:string;description:string;path:string;image?:string;noIndex?:boolean}):Metadata{
 const fullTitle=`${title} | ${SITE_NAME}`;
 return {title:{absolute:fullTitle},description,alternates:{canonical:absoluteUrl(path)},openGraph:{title:fullTitle,description,url:absoluteUrl(path),siteName:SITE_NAME,locale:'en_IN',type:'website',images:[{url:absoluteUrl(image),alt:title}]},twitter:{card:'summary_large_image',title:fullTitle,description,images:[absoluteUrl(image)]},...(noIndex?{robots:{index:false,follow:false}}:{})};
}
export function jsonLd(value:unknown){return JSON.stringify(value).replace(/</g,'\\u003c');}
export function breadcrumbs(items:{name:string;path:string}[]){return {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:items.map((item,i)=>({'@type':'ListItem',position:i+1,name:item.name,item:absoluteUrl(item.path)}))};}
export function serviceData(name:string,description:string,path:string){return {'@context':'https://schema.org','@type':'Service','@id':absoluteUrl(path)+'#service',name,description,url:absoluteUrl(path),provider:{'@id':VENUE_ID},areaServed:{'@type':'City',name:'Faridabad'}};}
export const venueData={
 '@context':'https://schema.org','@graph':[
  {'@type':'WebSite','@id':SITE_ORIGIN+'/#website',url:SITE_ORIGIN+'/',name:SITE_NAME,inLanguage:'en-IN',publisher:{'@id':VENUE_ID}},
  {'@type':'SportsActivityLocation','@id':VENUE_ID,name:SITE_NAME,url:SITE_ORIGIN+'/',description:'Box cricket, football and pickleball with kids’ cricket coaching, group events and a café in Sector 89, Faridabad.',telephone:VENUE_PHONE,image:absoluteUrl('/venue/night-aerial-clean.webp'),address:VENUE_ADDRESS,openingHoursSpecification:{'@type':'OpeningHoursSpecification',dayOfWeek:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],opens:'00:00',closes:'23:59'},hasMap:'https://www.google.com/maps/search/?api=1&query=Club%207%2C%20Sector%2089%2C%20Faridabad',amenityFeature:{'@type':'LocationFeatureSpecification',name:'On-site café',value:true}}
 ]
};
