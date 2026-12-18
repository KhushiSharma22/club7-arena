import Link from 'next/link';
import {inlineParts,type BlogBlock} from '@/lib/blog';

function Inline({text}:{text:string}){return <>{inlineParts(text).map((part,i)=>'href' in part?<Link key={i} href={part.href}>{part.text}</Link>:<span key={i}>{part.text}</span>)}</>;}

export default function BlogBody({blocks}:{blocks:BlogBlock[]}){
  return <>{blocks.map((block,i)=>{
    if(block.type==='h2')return <h2 key={i}>{block.text}</h2>;
    if(block.type==='p')return <p key={i}><Inline text={block.text}/></p>;
    const items=block.items.map((item,j)=><li key={j}><Inline text={item}/></li>);
    return block.type==='ol'?<ol key={i}>{items}</ol>:<ul key={i}>{items}</ul>;
  })}</>;
}
