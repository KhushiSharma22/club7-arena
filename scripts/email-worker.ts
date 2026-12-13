import {getDb} from '../src/lib/server/db';
import {deliverEmails,smtpConfig} from '../src/lib/server/email';
let stopping=false;
process.on('SIGTERM',()=>{stopping=true;});process.on('SIGINT',()=>{stopping=true;});
async function main(){if(!smtpConfig())throw new Error('Email disabled or SMTP configuration incomplete. Configure EMAIL_ENABLED, SMTP_HOST/PORT/USER/PASSWORD/FROM.');while(!stopping){getDb().prepare("INSERT INTO workerHeartbeats VALUES('email',?) ON CONFLICT(name) DO UPDATE SET updatedAt=excluded.updatedAt").run(Date.now());const result=await deliverEmails();console.log(JSON.stringify({worker:'email',...result}));if(process.argv.includes('--once'))break;await new Promise(r=>setTimeout(r,10000));}getDb().close();}
main().catch(()=>{console.error('Email worker stopped. Verify private SMTP configuration and database access.');process.exitCode=1;});
