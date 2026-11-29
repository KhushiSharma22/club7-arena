import {randomUUID} from 'node:crypto';
import sharp from 'sharp';
import {handle,json,sameOrigin,requireAdmin,ApiError} from '@/lib/server/http';
import {getDb} from '@/lib/server/db';
import {audit} from '@/lib/server/booking-store';
export const runtime='nodejs';
export async function POST(request:Request){return handle(async()=>{
 sameOrigin(request,'multipart/form-data');const admin=await requireAdmin();const max=9*1024*1024;
 if(Number(request.headers.get('content-length'))>max)throw new ApiError(413,'Upload an image under 8 MB.');
 const reader=request.body?.getReader();if(!reader)throw new ApiError(400,'Choose an image.');let size=0;const chunks:Uint8Array[]=[];
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();throw new ApiError(413,'Upload an image under 8 MB.');}chunks.push(value);}
 const form=await new Response(Buffer.concat(chunks),{headers:{'content-type':request.headers.get('content-type')!}}).formData();const file=form.get('image');
 if(!(file instanceof File)||file.size>8*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw new ApiError(400,'Choose a JPG, PNG or WebP image under 8 MB.');
 let output:Buffer;try{const input=Buffer.from(await file.arrayBuffer());const image=sharp(input,{limitInputPixels:40000000,animated:false});const info=await image.metadata();if(!['jpeg','png','webp'].includes(info.format||'')||(info.pages||1)>1)throw new Error();output=await image.rotate().resize({width:2000,height:2000,fit:'inside',withoutEnlargement:true}).webp({quality:88}).toBuffer();}catch{throw new ApiError(400,'This image could not be processed. Try a different JPG, PNG or WebP.');}
 const id=randomUUID();getDb().prepare('INSERT INTO eventMedia(id,mime,bytes,createdAt) VALUES(?,?,?,?)').run(id,'image/webp',output,Date.now());audit(admin.id,'event.image-upload',id);return json({url:`/api/event-media/${id}`},201);
});}
