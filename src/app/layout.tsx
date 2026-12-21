import AnalyticsGate from '@/components/site/AnalyticsGate';
import {BUSINESS} from '@/lib/business';
import Link from 'next/link';
import { SubmissionProvider } from "@/components/site/SubmissionFlow";
import { isClientPreview } from "@/lib/preview-mode";
import type { Metadata } from "next";
import {SITE_ORIGIN, SITE_NAME, pageMetadata, venueData} from "@/lib/seo";
import StructuredData from "@/components/seo/StructuredData";
import { Bebas_Neue, Inter } from "next/font/google";
import PublicChrome from "@/components/site/PublicChrome";
import SiteHeader from "@/components/site/SiteHeader";
import WhatsAppFloat from "@/components/site/WhatsAppFloat";
import "./globals.css";
import "@/styles/seo.css";
import {hasPublishedPosts} from '@/lib/blog';

// DISPLAY — condensed, athletic, poster/stadium-signage weight.
const bebasNeue = Bebas_Neue({
  variable: "--font-bebas-neue",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

// BODY/UI — clean grotesk, carries anything that needs to be read.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  ...pageMetadata({title:"Club 7 Arena | Box Cricket, Football & Pickleball Turf in Faridabad",brandSuffix:false,description:"Box cricket, football and pickleball turf in Sector 89, Faridabad, open 24 hours with online booking. Plus kids’ cricket coaching, group events and a café.",path:"/"}),
  metadataBase:new URL(SITE_ORIGIN),
  applicationName:SITE_NAME,
  // Keep Google's favicon discovery pointed at the stable root URL.
  icons:{icon:[{url:"/favicon.ico",type:"image/x-icon",sizes:"256x256"}]},
  ...(process.env.GOOGLE_SITE_VERIFICATION?{verification:{google:process.env.GOOGLE_SITE_VERIFICATION}}:{}),
  robots:isClientPreview()?{index:false,follow:false}:{index:true,follow:true,googleBot:{index:true,follow:true,"max-image-preview":"large","max-snippet":-1,"max-video-preview":-1}},
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${bebasNeue.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-c7-bg-1 text-c7-ink font-body">
        <StructuredData data={venueData}/>
        <PublicChrome><SiteHeader /></PublicChrome>
        <SubmissionProvider enabled={!isClientPreview()}>{children}</SubmissionProvider>
        <PublicChrome><footer className="site-contact-footer"><div className="site-footer-address"><strong>{BUSINESS.name}</strong><address>{BUSINESS.street},{" "}<br/>{BUSINESS.city}, {BUSINESS.region}</address></div><nav className="site-footer-links" aria-label="Explore the venue"><Link href="/sports/box-cricket">Box cricket</Link><Link href="/sports/football">Football</Link><Link href="/sports/pickleball">Pickleball</Link><Link href="/academy">Cricket coaching</Link><Link href="/events">Events</Link><Link href="/location">Directions & contact</Link>{hasPublishedPosts()&&<Link href="/blog">Guides</Link>}</nav><a href={`tel:${BUSINESS.phone}`}>Call us: {BUSINESS.displayPhone}</a><a href={`https://wa.me/${BUSINESS.whatsappNumber}`} target="_blank" rel="noopener noreferrer">WhatsApp: {BUSINESS.displayPhone} ↗</a></footer>
        <WhatsAppFloat /><AnalyticsGate/></PublicChrome>
      </body>
    </html>
  );
}
