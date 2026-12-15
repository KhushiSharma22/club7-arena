import { getDb } from "../src/lib/server/db";
import { processCancellationRefunds } from "../src/lib/server/refunds";

let stopping=false;
process.on("SIGTERM",()=>{stopping=true;});
process.on("SIGINT",()=>{stopping=true;});
async function main(){
 while(!stopping){
  getDb().prepare("INSERT INTO workerHeartbeats VALUES('refund',?) ON CONFLICT(name) DO UPDATE SET updatedAt=excluded.updatedAt").run(Date.now());
  const result=await processCancellationRefunds();
  if(result.processed)console.log(JSON.stringify({worker:"refund",processed:result.processed}));
  if(process.argv.includes("--once"))break;
  await new Promise(resolve=>setTimeout(resolve,15000));
 }
 getDb().close();
}
main().catch(error=>{console.error("Refund worker stopped:",error instanceof Error?error.message:"unknown error");process.exitCode=1;});
