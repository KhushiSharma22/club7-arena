import {getDb} from '../src/lib/server/db';
import {mkdirSync,chmodSync,readdirSync,statSync,unlinkSync} from 'node:fs';
import path from 'node:path';
let stopping=false;process.on('SIGTERM',()=>{stopping=true;});process.on('SIGINT',()=>{stopping=true;});
async function main(){const directory=path.resolve(process.env.CLUB7_BACKUP_DIR||'.data/backups');mkdirSync(directory,{recursive:true,mode:0o700});while(!stopping){const file=path.join(directory,`club7-auto-${new Date().toISOString().replace(/[:.]/g,'-')}.sqlite`);await getDb().backup(file);chmodSync(file,0o600);const files=readdirSync(directory).filter(f=>/^club7-auto-.*\.sqlite$/.test(f)).sort().reverse();for(const old of files.slice(48)){const p=path.join(directory,old);if(statSync(p).isFile())unlinkSync(p);}console.log('Consistent hourly backup completed (48 snapshots retained). Off-server copy is configured separately.');if(process.argv.includes('--once'))break;for(let i=0;i<360&&!stopping;i++)await new Promise(r=>setTimeout(r,10000));}getDb().close();}
main().catch(()=>{console.error('Database backup worker failed. Check private disk permissions and storage.');process.exitCode=1;});
