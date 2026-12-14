"use client";
import {createContext,useContext,useRef,useState} from "react";
import WhatsAppDraft from "./WhatsAppDraft";
import {trackConversion} from "@/lib/analytics";
const BackendContext=createContext(false);
export function SubmissionProvider({enabled,children}:{enabled:boolean;children:React.ReactNode}){return <BackendContext.Provider value={enabled}>{children}</BackendContext.Provider>;}
export function useEnquirySubmission(){
 const enabled=useContext(BackendContext),[result,setResult]=useState<{id?:string;href?:string}|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const pending=useRef(false),attempt=useRef<{fingerprint:string;requestKey:string}|null>(null);
 async function submit(payload:Record<string,unknown>,href:string){
  if(pending.current)return;
  if(!enabled){window.open(href,"_blank","noopener,noreferrer");setResult({href});return;}
  pending.current=true;setBusy(true);setError("");
  const fingerprint=JSON.stringify(payload);if(attempt.current?.fingerprint!==fingerprint)attempt.current={fingerprint,requestKey:crypto.randomUUID()};
  try{const r=await fetch("/api/enquiries",{method:"POST",headers:{"Content-Type":"application/json"},signal:AbortSignal.timeout(15000),body:JSON.stringify({...payload,requestKey:attempt.current.requestKey})});const data=await r.json();if(!r.ok)throw new Error(data.error||"Could not save your enquiry.");setResult({id:data.id});trackConversion("enquiry_submitted",{form_type:String(payload.type)});attempt.current=null;}
  catch(e){setError(e instanceof Error?e.message:"Connection interrupted. Retry to check whether your enquiry was saved.");}
  finally{pending.current=false;setBusy(false);}
 }
 return {enabled,result,busy,error,submit,clear:()=>{setResult(null);setError("");}};
}
export function SubmissionResult({result,onEdit}:{result:{id?:string;href?:string};onEdit:()=>void}){
 if(result.href)return <WhatsAppDraft href={result.href} onEdit={onEdit}/>;
 return <div className="whatsapp-draft" role="status" tabIndex={-1}><h2>Your enquiry is with Club 7.</h2><p>Our team has received your details and will contact you about the next steps. This enquiry does not reserve a slot or collect payment.</p><p>Reference: <strong>{result.id}</strong></p><button type="button" onClick={onEdit}>Send another enquiry</button><p>Need help? Call <a href="tel:+919911046717">9911046717</a>.</p></div>;
}
