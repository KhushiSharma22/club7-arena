/** Small HTML inspection helpers used by the deployment gate (not a general HTML parser). */
export function decodeHtml(value:string){return value.replace(/&(?:amp|quot|apos|lt|gt|#39|#x27);/g,v=>({'&amp;':'&','&quot;':'"','&apos;':"'",'&#39;':"'",'&#x27;':"'",'&lt;':'<','&gt;':'>'}[v]||v));}
export function attrs(tag:string){const out:Record<string,string>={};for(const match of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))out[match[1].toLowerCase()]=decodeHtml(match[2]??match[3]??match[4]);return out;}
export function inspectHtml(html:string){
 const meta=[...html.matchAll(/<meta\b[^>]*>/gi)].map(m=>attrs(m[0]));
 const links=[...html.matchAll(/<link\b[^>]*>/gi)].map(m=>attrs(m[0]));
 const anchors=[...html.matchAll(/<a\b[^>]*>/gi)].map(m=>attrs(m[0]).href).filter(Boolean);
 const resources=[...html.matchAll(/<(?:img|script|source|video)\b[^>]*>/gi)].flatMap(m=>{const a=attrs(m[0]);return [a.src,a.poster].filter(Boolean);});
 resources.push(...links.filter(l=>l.rel==='stylesheet').map(l=>l.href));
 const ids=new Set([...html.matchAll(/\bid\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m=>decodeHtml(m[1]??m[2])));
 const text=(value:string)=>decodeHtml(value.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim());
 const titles=[...html.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)].map(m=>text(m[1]));
 const h1=[...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(m=>text(m[1]));
 const schemas=[...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map(m=>JSON.parse(m[1]));
 const images=[...html.matchAll(/<img\b[^>]*>/gi)].map(m=>attrs(m[0]));
 return {meta,links,anchors,resources,ids,titles,h1,schemas,images};
}
export function isPrivatePath(path:string){return /^\/(?:admin|api)(?:\/|$)/.test(path)&&!path.startsWith('/api/event-media/');}
export function canonicalKey(url:string){const u=new URL(url);return u.origin+u.pathname.replace(/\/$/,'')+u.search+u.hash;}
