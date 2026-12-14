async function main(){
const key=process.env.RESEND_API_KEY;
const from=process.env.EMAIL_FROM;
const to=process.env.RESEND_SMOKE_TO;
if(!key?.startsWith('re_')||!from||!/^bookings@club7\.org\.in$/i.test(from)||to!=='club7academy@gmail.com'){
  console.error('Blocked: set the domain-scoped Resend key, verified sender and exact owner-only test recipient.');
  process.exit(1);
}
const idempotencyKey=`club7-resend-smoke-${new Date().toISOString().slice(0,10)}`;
const response=await fetch('https://api.resend.com/emails',{
  method:'POST',
  headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json','Idempotency-Key':idempotencyKey},
  body:JSON.stringify({from:`Club 7 Arena <${from}>`,to:[to],reply_to:to,subject:'Club 7 website email delivery check',text:'This is a one-time delivery check for Club 7 website email notifications. No booking was created and no customer was contacted.'}),
  signal:AbortSignal.timeout(20000),
});
const result=await response.json().catch(()=>null) as {id?:string;message?:string}|null;
if(!response.ok||!result?.id){console.error(`Resend delivery check failed (HTTP ${response.status}). Check Resend logs; no key or response body is printed.`);process.exit(1);}
console.log(`Owner-only email accepted by Resend. Message ID: ${result.id}. Check the owner's inbox and Resend delivery logs.`);
}
main().catch(()=>{console.error('Owner-only email test failed. Check Resend logs and private configuration; no key or response body is printed.');process.exitCode=1;});
