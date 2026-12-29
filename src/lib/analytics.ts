/** Only these anonymous events can cross into the optional analytics adapter. */
export const CONVERSION_EVENTS = ['booking_click','whatsapp_click','phone_click','directions_click','enquiry_submitted','slot_selected','booking_submitted','payment_attempted','booking_confirmed'] as const;
export type ConversionEvent = typeof CONVERSION_EVENTS[number];
const SPORTS = ['cricket','football','pickleball'] as const;
const FORMS = ['birthday','corporate','tournament','academy','coaching','slot','booking','event'] as const;
export function publicAnalyticsPath(value:string):string|null {
  const path=value.split(/[?#]/)[0];
  return /^(?:\/(?:play|academy|location|socials)?|\/events(?:\/[a-z0-9-]+)?|\/sports\/(?:box-cricket|football|pickleball)|\/blog(?:\/[a-z0-9-]+)?)$/.test(path)?path:null;
}
const CAMPAIGN_KEYS = ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'] as const;
/**
 * GA4 attributes a session from the campaign tags in the first page_location. Keep only the standard UTM keys with
 * plain values (no @, spaces or URLs) so Business Profile links stay attributable; every other query value is dropped.
 */
export function campaignQuery(search:string):string {
  const params=new URLSearchParams(search),kept=new URLSearchParams();
  for(const key of CAMPAIGN_KEYS){const value=params.get(key);if(value&&/^[A-Za-z0-9_.-]{1,100}$/.test(value))kept.set(key,value);}
  const query=kept.toString();
  return query?`?${query}`:'';
}
/** A Book click leads to the booking page. Links that only move around inside that page (steps, policy) are not Book clicks. */
export function isBookingClick(url:Pick<URL,'origin'|'pathname'>,origin:string,page:string):boolean {return url.origin===origin&&url.pathname==='/play'&&page!=='/play';}
export function safeConversion(name:unknown,details:unknown={}) {
  if(typeof name!=='string'||!CONVERSION_EVENTS.includes(name as ConversionEvent))return null;
  const data=details&&typeof details==='object'?details as Record<string,unknown>:{};
  const form=typeof data.form_type==='string'&&FORMS.includes(data.form_type as typeof FORMS[number])?data.form_type:undefined;
  const sport=typeof data.sport==='string'&&SPORTS.includes(data.sport as typeof SPORTS[number])?data.sport:undefined;
  // Deliberately discard arbitrary properties: no names, contact details, notes, IDs or URLs.
  return {name:name as ConversionEvent,params:{...(form?{form_type:form}:{}),...(sport?{sport}:{})}};
}
export function trackConversion(name:ConversionEvent,details?:{form_type?:string}) {
  if(typeof window==='undefined')return;
  const event=safeConversion(name,details);
  if(event)window.dispatchEvent(new CustomEvent('club7:conversion',{detail:event}));
}
/**
 * gtag.js only executes commands pushed to dataLayer as an `arguments` object; plain arrays are silently
 * ignored (verified 2026-12-16: array pushes produced no /g/collect hits). Wrap every command with this.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the parameters only shape the arguments object
export function gtagCommand(..._command:unknown[]):IArguments {
  // eslint-disable-next-line prefer-rest-params
  return arguments;
}
