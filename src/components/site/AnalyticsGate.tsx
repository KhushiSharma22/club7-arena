import {isClientPreview} from '@/lib/preview-mode';
/** Keep the optional analytics UI and tag loader out of public responses until configured. */
export default async function AnalyticsGate(){
  const id=process.env.NEXT_PUBLIC_GA4_ID;
  if(isClientPreview()||process.env.NEXT_PUBLIC_ANALYTICS_ENABLED!=='true'||!id||!/^G-[A-Z0-9]+$/.test(id))return null;
  const {default:Analytics}=await import('./Analytics');
  return <Analytics id={id} enabled/>;
}
