import {getDb} from '../src/lib/server/db';
import {deliverEmails,resendConfig} from '../src/lib/server/email';
let stopping=false;
process.on('SIGTERM',()=>{stopping=true;});process.on('SIGINT',()=>{stopping=true;});
async function main(){if(!resendConfig())throw new Error('Email disabled or Resend configuration incomplete. Configure EMAIL_ENABLED, RESEND_API_KEY and EMAIL_FROM.');while(!stopping){getDb().prepare("INSERT INTO workerHeartbeats VALUES('email',?) ON CONFLICT(name) DO UPDATE SET updatedAt=excluded.updatedAt").run(Date.now());const result=await deliverEmails();console.log(JSON.stringify({worker:'email',...result}));if(process.argv.includes('--once'))break;await new Promise(r=>setTimeout(r,10000));}getDb().close();}
main().catch(()=>{console.error('Email worker stopped. Verify private Resend configuration and database access.');process.exitCode=1;});
