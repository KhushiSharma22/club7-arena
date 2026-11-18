import {getDb} from "../src/lib/server/db";
import {mkdirSync,chmodSync} from "node:fs";
import path from "node:path";
async function main(){const directory=path.resolve(process.argv[2]||'backups');mkdirSync(directory,{recursive:true,mode:0o700});const file=path.join(directory,`club7-${new Date().toISOString().replace(/[:.]/g,'-')}.sqlite`);await getDb().backup(file);chmodSync(file,0o600);console.log(`Consistent database backup saved to ${file}`);}
void main().catch(()=>{console.error('Database backup failed.');process.exitCode=1;});
