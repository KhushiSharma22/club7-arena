'use client';
import Script from 'next/script';
import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {usePathname} from 'next/navigation';
import {campaignQuery,gtagCommand,isBookingClick,publicAnalyticsPath,safeConversion} from '@/lib/analytics';
import {forgetSource,noteSource,takeSource} from '@/lib/visit-source';
import {asSport,bookingStep,emptyFunnel,isNewConfirmation,readFunnel,recordStep,saveFunnel} from '@/lib/booking-funnel';

type Consent='granted'|'denied'|null;
let memory:Consent|undefined;
function readConsent():Consent {if(memory!==undefined)return memory;try{const value=localStorage.getItem('club7_analytics_consent');return value==='granted'||value==='denied'?value:null;}catch{return null;}}
function subscribe(listener:()=>void){const change=()=>{memory=undefined;listener();};window.addEventListener('storage',change);window.addEventListener('club7:analytics-consent',listener);return()=>{window.removeEventListener('storage',change);window.removeEventListener('club7:analytics-consent',listener);};}
function saveConsent(value:Consent){memory=value;try{if(value)localStorage.setItem('club7_analytics_consent',value);else localStorage.removeItem('club7_analytics_consent');}catch{}window.dispatchEvent(new Event('club7:analytics-consent'));}
const serverConsent=():Consent=>null;
declare global {interface Window{dataLayer?:unknown[];}}
function send(...args:unknown[]){window.dataLayer=window.dataLayer||[];window.dataLayer.push(gtagCommand(...args));}

/** Off until the client supplies a GA4 ID and explicitly enables this consent-first integration. */
export default function Analytics({id,enabled}:{id?:string;enabled:boolean}){
  const pathname=usePathname(),consent=useSyncExternalStore(subscribe,readConsent,serverConsent);
  const [ready,setReady]=useState(false),initialised=useRef(false);
  const valid=enabled&&!!id&&/^G-[A-Z0-9]+$/.test(id)&&!!publicAnalyticsPath(pathname);
  // Queue the global set + js commands before gtag.js executes. If they arrive after the script loads, the tag sends
  // its own load-time page_view even with config-level send_page_view:false (verified 2026-12-16 with G-WEQLB7MHRQ).
  // This effect runs after <Script> inserts the tag but before the browser can execute it.
  useEffect(()=>{
    if(!valid||consent!=='granted'||initialised.current)return;
    send('set',{send_page_view:false});send('js',new Date());initialised.current=true;
  },[valid,consent]);
  // Until the question is answered, only remember in this tab where the visit came from. Nothing is sent. A "no" deletes it.
  useEffect(()=>{
    const answer=readConsent();   // the stored answer: during start-up `consent` is still null for everyone
    if(answer==='denied')forgetSource();else if(valid&&answer===null)noteSource();
  },[valid,consent,pathname]);
  useEffect(()=>{
    if(!valid||!ready||!id)return;
    const flags=window as unknown as Record<string,unknown>;
    flags[`ga-disable-${id}`]=consent!=='granted';
    if(consent!=='granted'){send('consent','update',{analytics_storage:'denied'});return;}
    send('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    const page=publicAnalyticsPath(pathname)!;
    let referrer='';try{referrer=document.referrer?new URL(document.referrer).origin:'';}catch{}
    // Campaign tags (e.g. the Business Profile link's utm_campaign=gbp) must reach GA4 for attribution; nothing else does.
    // First page view after "Allow": use the remembered source, because a Book link may have replaced it with our own address.
    const source=takeSource();if(source)referrer=source.from;
    const landing=location.origin+page+(source?.tags||campaignQuery(location.search));
    send('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:landing,page_referrer:referrer});
    send('event','page_view',{page_location:landing,page_path:page,page_referrer:referrer});
    const conversion=(e:Event)=>{const detail=(e as CustomEvent).detail;const event=safeConversion(detail?.name,detail?.params);if(!event)return;
      let params=event.params;
      if(event.name==='booking_confirmed'){const funnel=readFunnel();if(!isNewConfirmation(funnel,location.hash))return;params=safeConversion(event.name,{sport:funnel.sport})!.params;saveFunnel(emptyFunnel());}
      send('event',event.name,{...params,page_path:page,page_location:location.origin+page});};
    // Booking steps: watched on the booking page only, after consent, and never allowed to interfere with the booking.
    const funnel=(e:Event)=>{try{
      const step=page==='/play'&&e.target instanceof Element?bookingStep(e.type,e.target):null;if(!step)return;
      const result=recordStep(readFunnel(),step,asSport(document.querySelector<HTMLSelectElement>('#booking-sport')?.value));saveFunnel(result.state);
      const event=result.send?safeConversion(step,{sport:result.sport}):null;
      if(event)send('event',event.name,{...event.params,page_path:page,page_location:location.origin+page});
    }catch{/* counting must never affect a booking */}};
    const click=(e:MouseEvent)=>{const link=e.target instanceof Element?e.target.closest('a'):null;if(!link)return;let url:URL;try{url=new URL(link.href,location.origin);}catch{return;}let name:string|undefined;
      if(url.protocol==='tel:')name='phone_click';
      else if(['wa.me','api.whatsapp.com'].includes(url.hostname))name='whatsapp_click';
      else if(['www.google.com','maps.google.com','maps.app.goo.gl'].includes(url.hostname)&&(url.pathname.startsWith('/maps')||url.hostname==='maps.app.goo.gl'))name='directions_click';
      else if(isBookingClick(url,location.origin,page))name='booking_click';
      if(name)send('event',name,{page_path:page,page_location:location.origin+page});
    };
    window.addEventListener('club7:conversion',conversion);document.addEventListener('click',click,true);document.addEventListener('click',funnel,true);document.addEventListener('submit',funnel,true);
    return()=>{window.removeEventListener('club7:conversion',conversion);document.removeEventListener('click',click,true);document.removeEventListener('click',funnel,true);document.removeEventListener('submit',funnel,true);};
  },[valid,ready,id,consent,pathname]);
  if(!valid)return null;
  return <>{consent==='granted'&&<Script id="club7-analytics" src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" onLoad={()=>setReady(true)} onReady={()=>setReady(true)}/>}{consent===null?<aside className="analytics-consent" aria-label="Optional website analytics"><p>May we use optional analytics to understand visits and booking interactions? We do not send your form details.</p><div><button onClick={()=>saveConsent('granted')}>Allow analytics</button><button onClick={()=>saveConsent('denied')}>Continue without analytics</button></div></aside>:<button className="analytics-settings" onClick={()=>saveConsent(null)}>Analytics preferences</button>}</>;
}
