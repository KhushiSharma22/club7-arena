import PageContext from "@/components/seo/PageContext";
import {pageMetadata} from "@/lib/seo";
import "../events.css";
import OccasionGuide from "@/components/events/OccasionGuide";
import EventsHero from "@/components/events/EventsHero";
import NightSequence from "@/components/events/NightSequence";
import PeopleMoment from "@/components/events/PeopleMoment";
import EnquiryForm from "@/components/events/EnquiryForm";
import EventsClosing from "@/components/events/EventsClosing";

export const metadata = pageMetadata({"title": "Corporate Sports Events & Team Outings in Faridabad | Club 7", "brandSuffix": false, "description": "Bring colleagues together at Club 7 Arena, Sector 89, Faridabad, for cricket, football or pickleball. Enquire about your team outing and café plans.", "path": "/events/corporate", "image": "/corporate/team-day-original.jpg"});

export default function CorporatePage() {
  return (
    <main className="events-page corporate-page">
      <EventsHero
        eyebrow="Corporate sports events / Faridabad"
        lines={["Team outings.", "Into the game."]}
        intro="Trade the meeting room for a match. Bring your colleagues together for cricket, football or pickleball—and keep the conversation going at the café."
        primary={{ label: "Plan the team day", href: "#plan" }}
        secondary={{ label: "How it works", href: "#how-it-works" }}
        image={{ src: "/corporate/team-day-original.jpg", alt: "Colleagues celebrating their corporate cricket day together at Club 7", sizes: "90vw", quality: 75 }}
        photoLabel="A team day, the Club 7 way."
        captionEyebrow="ON THE TURF / AT CLUB 7"
        captionTitle="Team bonding, minus the trust falls."
      />
      <div id="how-it-works">
        <NightSequence />
      </div>
      <PeopleMoment />
      <OccasionGuide kind="corporate" />
      <EnquiryForm
        occasion="Team Day"
        eyebrow="Let's make it happen"
        heading="Plan the team day."
        sub="Share your preferred date, headcount and sports. Add your company name, food requirements and any tournament plans in the notes so the team can discuss a suitable event."
        headcountLabel="How Many People?"
        headcountPlaceholder="e.g. 25"
      />
      <EventsClosing
        heading="Get the Team Out."
        sub="We'll take it from there."
        planHref="#plan"
        planLabel="Plan the Team Day"
        tagLine="Box Cricket / Football / Pickleball / Café"
      />
    <PageContext title="Corporate sports outings in Faridabad" paragraphs={["Plan time together beyond the office with a sports outing at Club 7 Arena, Sector 89. Share your team size, preferred date and games so the venue can discuss a suitable plan.", "Cricket, pickleball, football and caf\u00e9 arrangements can be discussed together for your group. Submit an enquiry for event planning, or use the booking calendar when you only need an available sports session."]} path="/events/corporate" label="Corporate sports outings in Faridabad" service="Corporate sports outings in Faridabad" links={[{label:"Sports & booking",href:"/play"},{label:"Corporate sports day checklist",href:"/blog/corporate-sports-day-faridabad"},{label:"Box cricket",href:"/sports/box-cricket"},{label:"Pickleball",href:"/sports/pickleball"},{label:"Directions & contact",href:"/location"},{label:"All events",href:"/events"}]}/></main>
  );
}
