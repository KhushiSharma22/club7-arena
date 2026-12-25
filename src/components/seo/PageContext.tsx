import Link from 'next/link';
import StructuredData from './StructuredData';
import {breadcrumbs,serviceData} from '@/lib/seo';
type Props={title:string;paragraphs:string[];links:{label:string;href:string}[];path?:string;label?:string;service?:string;serviceExtra?:Record<string,unknown>};
export default function PageContext({title,paragraphs,links,path,label,service,serviceExtra}:Props){return <section className="venue-context"><div><p className="venue-kicker">CLUB 7 / SECTOR 89, FARIDABAD</p><h2>{title}</h2></div><div>{paragraphs.map(text=><p key={text}>{text}</p>)}<nav aria-label="Related pages" className="venue-related">{links.map(link=><Link key={link.href} href={link.href}>{link.label}<span aria-hidden="true">↗</span></Link>)}</nav></div>{path&&<StructuredData data={breadcrumbs([{name:'Home',path:'/'},{name:label||title,path}])}/>}{path&&service&&<StructuredData data={serviceData(service,paragraphs[0],path,serviceExtra)}/>}</section>;}
