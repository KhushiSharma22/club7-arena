import {pageMetadata} from "@/lib/seo";
import { Suspense } from "react";
import PlayPageClient from "@/components/play/PlayPageClient";

export const metadata = pageMetadata({"title": "Book Cricket, Football & Pickleball in Faridabad", "description": "Check Club 7 Arena’s published slots for cricket, football and pickleball in Sector 89, Faridabad. Choose your duration and add an optional café pre-order.", "path": "/play"});

export const dynamic = 'force-dynamic';

export default function PlayPage() {
  return (
    <Suspense fallback={null}>
      <PlayPageClient manual={process.env.CLUB7_BOOKING_MODE === "whatsapp"} />
    </Suspense>
  );
}
