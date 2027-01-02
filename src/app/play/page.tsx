import {pageMetadata} from "@/lib/seo";
import { Suspense } from "react";
import PlayPageClient from "@/components/play/PlayPageClient";
import PageContext from "@/components/seo/PageContext";

export const metadata = pageMetadata({"title": "Turf Booking in Faridabad: Cricket, Football & Pickleball", "description": "The official booking page of Club 7 Arena, Sector 89, Faridabad. Book box cricket, football or pickleball online: live slots, open 24 hours, secure checkout.", "path": "/play"});

export const dynamic = 'force-dynamic';

export default function PlayPage() {
  return (
    <>
      <Suspense fallback={null}>
        <PlayPageClient manual={process.env.CLUB7_BOOKING_MODE === "whatsapp"} />
        <PageContext title="Turf booking in Faridabad" paragraphs={["Book a slot for box cricket, pickleball or football at Club 7 Arena in Sector 89. The turfs and pickleball court are open 24 hours, every day. Cricket and football are played 7 vs 7, with a minimum booking of one hour. Pickleball starts at 30 minutes.", "Prices depend on the sport, the slot and how long you play, and you see the total before you pay. Planning a team outing? Send a corporate enquiry instead, and the team will discuss a plan with you."]} links={[{label:"Box cricket",href:"/sports/box-cricket"},{label:"Pickleball",href:"/sports/pickleball"},{label:"Football",href:"/sports/football"},{label:"Corporate events",href:"/events/corporate"}]}/>
      </Suspense>
    </>
  );
}
