import {pageMetadata} from "@/lib/seo";
import { Suspense } from "react";
import PlayPageClient from "@/components/play/PlayPageClient";

export const metadata = pageMetadata({"title": "Turf Booking in Faridabad: Cricket, Football & Pickleball", "description": "Book a box cricket or football turf or a pickleball court online at Club 7 Arena, Sector 89, Faridabad. Live slots, open 24 hours, secure checkout.", "path": "/play"});

export const dynamic = 'force-dynamic';

export default function PlayPage() {
  return (
    <Suspense fallback={null}>
      <PlayPageClient manual={process.env.CLUB7_BOOKING_MODE === "whatsapp"} />
    </Suspense>
  );
}
