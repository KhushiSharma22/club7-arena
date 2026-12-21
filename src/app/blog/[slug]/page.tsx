import Image from 'next/image';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {pageMetadata,breadcrumbs,absoluteUrl,SITE_ORIGIN} from '@/lib/seo';
import {getPublishedPost} from '@/lib/blog';
import BlogBody from '@/components/blog/BlogBody';
import StructuredData from '@/components/seo/StructuredData';
import '@/styles/blog.css';

// Render per request: a post becomes visible on its publishedAt date (IST) and 404s before then.
export const dynamic='force-dynamic';

export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;const post=getPublishedPost(slug);
  if(!post)return {title:'Guide not found',robots:{index:false,follow:false}};
  const base=pageMetadata({title:post.title,description:post.description,path:`/blog/${post.slug}`,image:post.image,brandSuffix:false});
  return {...base,openGraph:{...base.openGraph,type:'article',publishedTime:post.publishedAt,modifiedTime:post.updatedAt}};
}

const dateLabel=(iso:string)=>new Date(iso+'T00:00:00+05:30').toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Kolkata'});

export default async function BlogPostPage({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;const post=getPublishedPost(slug);
  if(!post)notFound();
  const url=absoluteUrl(`/blog/${post.slug}`);
  return <main className="blog-page">
    <article className="blog-article">
      <nav className="blog-crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href="/blog">Guides</Link></nav>
      <header><p className="venue-kicker">CLUB 7 / GUIDES</p><h1>{post.title}</h1><p className="blog-meta">By the Club 7 Arena team · <time dateTime={post.publishedAt}>{dateLabel(post.publishedAt)}</time> · {post.readingMinutes} min read</p></header>
      <Image className="blog-hero" src={post.image} alt={post.imageAlt} width={1280} height={720} priority sizes="(max-width: 860px) 100vw, 820px"/>
      <div className="blog-body"><BlogBody blocks={post.body}/></div>
      <aside className="blog-cta"><h2>{post.cta.label}</h2><p>{post.cta.text}</p><Link className="sport-book" href={post.cta.href}>{post.cta.label} ↗</Link><p className="blog-contact">Prefer to talk? <a href="tel:+919911046717">Call</a> or <a href="https://wa.me/919911046717" target="_blank" rel="noopener noreferrer">WhatsApp</a> Club 7 on 99110 46717.</p></aside>
      <nav className="venue-related" aria-label="Related pages">{post.related.map(link=><Link key={link.href} href={link.href}>{link.label}<span aria-hidden="true">↗</span></Link>)}</nav>
    </article>
    <StructuredData data={breadcrumbs([{name:'Home',path:'/'},{name:'Guides',path:'/blog'},{name:post.title,path:`/blog/${post.slug}`}])}/>
    <StructuredData data={{'@context':'https://schema.org','@type':'BlogPosting','@id':url+'#article',mainEntityOfPage:url,headline:post.title,description:post.description,image:[absoluteUrl(post.image)],datePublished:post.publishedAt+'T09:00:00+05:30',dateModified:post.updatedAt+'T09:00:00+05:30',inLanguage:'en-IN',author:{'@type':'Organization',name:'Club 7 Arena',url:SITE_ORIGIN+'/'},publisher:{'@id':SITE_ORIGIN+'/#venue'}}}/>
  </main>;
}
