import { createHmac,timingSafeEqual } from "node:crypto";
import { paymentConfig } from "./payment-config";
import { ApiError } from "./http";
export type ProviderPayment={id:string;order_id:string;amount:number;currency:string;status:string;captured?:boolean;amount_refunded?:number};
export type ProviderOrder={id:string;amount:number;currency:string;receipt?:string;status?:string};
export function validSignature(message:string,signature:unknown,secret:string) {
  if(typeof signature!=="string"||!/^[a-f0-9]{64}$/i.test(signature))return false;
  return timingSafeEqual(Buffer.from(signature,"hex"),createHmac("sha256",secret).update(message).digest());
}
export async function razorpay<T>(path:string,method="GET",data?:unknown,extraHeaders:Record<string,string>={}):Promise<T> {
  const {keyId,secret}=paymentConfig();
  let response:Response;
  try {response=await fetch(`https://api.razorpay.com/v1/${path}`,{method,headers:{Authorization:`Basic ${Buffer.from(`${keyId}:${secret}`).toString("base64")}`,"Content-Type":"application/json",...extraHeaders},...(data?{body:JSON.stringify(data)}:{}),cache:"no-store",signal:AbortSignal.timeout(15000)});}
  catch{throw new ApiError(502,"Payment service connection interrupted. Your request is saved; please check payment status before retrying.");}
  if(!response.ok)throw new ApiError(502,"Payment service could not complete this request. Please retry checking the status or contact Club 7.");
  return response.json() as Promise<T>;
}
