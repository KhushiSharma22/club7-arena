/** The same physical area must share a key across every offered sport. */
export function resourceKey(name:string){return name.normalize("NFKC").toLowerCase().replace(/[\s_-]+/g,"");}
