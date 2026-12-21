import Image from 'next/image';
import Link from 'next/link';
import {pageMetadata,breadcrumbs,absoluteUrl,SITE_NAME} from '@/lib/seo';
import {publishedPosts,hasPublishedPosts} from '@/lib/blog';
import StructuredData from '@/components/seo/StructuredData';
import '@/styles/blog.css';

// Posts carry a publish date; render per request so scheduled posts appear on their date without a redeploy.
export const dynamic='force-dynamic';

const baseMetadata=pageMetadata({title:'Guides: Box Cricket, Football & Pickleball in Faridabad',description:'Practical guides from Club 7 Arena in Sector 89, Faridabad: booking a turf, box cricket rules, planning team sports days and more.',path:'/blog'});

// An empty guides page is thin content: keep it out of the index until the first post is live.
export function generateMetadata(){return hasPublishedPosts()?baseMetadata:{...baseMetadata,robots:{index:false,follow:true}};}

const dateLabel=(iso:string)=>new Date(iso+'T00:00:00+05:30').toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Kolkata'});

export default function BlogIndex(){
  const list=publishedPosts();
  return <main className="blog-page">
    <header className="blog-head"><p className="venue-kicker">CLUB 7 / GUIDES</p><h1>Guides for your next game</h1><p>Practical advice on booking a turf, playing box cricket, football and pickleball, and planning group sports days in Faridabad.</p></header>
    <section className="blog-list" aria-label="Guides">
      {list.length===0&&<p>New guides are on the way.</p>}
      {list.map(post=><article key={post.slug} className="blog-card">
        <Link href={`/blog/${post.slug}`} className="blog-card-media" tabIndex={-1} aria-hidden="true"><Image src={post.image} alt="" width={800} height={600} sizes="(max-width: 760px) 100vw, 33vw"/></Link>
        <div><p className="blog-meta"><time dateTime={post.publishedAt}>{dateLabel(post.publishedAt)}</time> · {post.readingMinutes} min read</p><h2><Link href={`/blog/${post.slug}`}>{post.title}</Link></h2><p>{post.description}</p></div>
      </article>)}
    </section>
    <section className="blog-cta"><h2>Ready to play?</h2><p>Box cricket, football and pickleball in Sector 89, Faridabad. Open 24 hours.</p><Link className="sport-book" href="/play">Find a slot ↗</Link></section>
    <StructuredData data={breadcrumbs([{name:'Home',path:'/'},{name:'Guides',path:'/blog'}])}/>
    <StructuredData data={{'@context':'https://schema.org','@type':'Blog','@id':absoluteUrl('/blog')+'#blog',name:`${SITE_NAME} guides`,url:absoluteUrl('/blog'),publisher:{'@id':absoluteUrl('/')+'#venue'},blogPost:list.map(post=>({'@type':'BlogPosting',headline:post.title,url:absoluteUrl(`/blog/${post.slug}`),datePublished:post.publishedAt}))}}/>
  </main>;
}
