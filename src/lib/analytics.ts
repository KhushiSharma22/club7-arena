/** Only these anonymous events can cross into the optional analytics adapter. */
export const CONVERSION_EVENTS = ['booking_click','whatsapp_click','phone_click','directions_click','enquiry_submitted','booking_confirmed'] as const;
export type ConversionEvent = typeof CONVERSION_EVENTS[number];
const FORMS = ['birthday','corporate','tournament','academy','coaching','slot','booking','event'] as const;
export function publicAnalyticsPath(value:string):string|null {
  const path=value.split(/[?#]/)[0];
  return /^(?:\/(?:play|academy|location|socials)?|\/events(?:\/[a-z0-9-]+)?|\/sports\/(?:box-cricket|football|pickleball)|\/blog(?:\/[a-z0-9-]+)?)$/.test(path)?path:null;
}
export function safeConversion(name:unknown,details:unknown={}) {
  if(typeof name!=='string'||!CONVERSION_EVENTS.includes(name as ConversionEvent))return null;
  const data=details&&typeof details==='object'?details as Record<string,unknown>:{};
  const form=typeof data.form_type==='string'&&FORMS.includes(data.form_type as typeof FORMS[number])?data.form_type:undefined;
  // Deliberately discard arbitrary properties: no names, contact details, notes, IDs or URLs.
  return {name:name as ConversionEvent,params:form?{form_type:form}:{}};
}
export function trackConversion(name:ConversionEvent,details?:{form_type?:string}) {
  if(typeof window==='undefined')return;
  const event=safeConversion(name,details);
  if(event)window.dispatchEvent(new CustomEvent('club7:conversion',{detail:event}));
}
