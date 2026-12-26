import PageContext from "@/components/seo/PageContext";
import {pageMetadata} from "@/lib/seo";
import {corporateService} from "@/lib/programme-facts";
import "../events.css";
import OccasionGuide from "@/components/events/OccasionGuide";
import EventsHero from "@/components/events/EventsHero";
import NightSequence from "@/components/events/NightSequence";
import PeopleMoment from "@/components/events/PeopleMoment";
import EnquiryForm from "@/components/events/EnquiryForm";
import EventsClosing from "@/components/events/EventsClosing";

export const metadata = pageMetadata({"title": "Corporate Sports Events & Team Outings in Faridabad | Club 7", "brandSuffix": false, "description": "Corporate team outings and sports days at Club 7 Arena, Sector 89, Faridabad. Turf, equipment and food included. Ask for a customised quotation.", "path": "/events/corporate", "image": "/corporate/team-day-original.jpg"});

export default function CorporatePage() {
  return (
    <main className="events-page corporate-page">
      <EventsHero
        eyebrow="Club 7 Arena / Sector 89"
        lines={["Corporate Sports Events", "& Team Outings in Faridabad"]}
        intro="Trade the meeting room for a match. Bring your colleagues together for cricket, football or pickleball, with turf, equipment and food included."
        primary={{ label: "Get a customised quote", href: "#plan" }}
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
        sub="Share your preferred date, headcount and sports, at least 15 days ahead. Add your company name, food preferences and any extras, such as umpires, trophies or a DJ, in the notes. You’ll receive a customised quotation."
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
    <PageContext title="Corporate sports outings in Faridabad" paragraphs={["Plan time together beyond the office with a sports outing at Club 7 Arena, Sector 89. Turf, equipment and food are included, and every group receives a customised quotation.", "Umpires, banners, trophies, a DJ and additional team-building activities can be arranged according to your requirements. Submit an enquiry for event planning, or use the booking calendar when you only need an available sports session."]} path="/events/corporate" label="Corporate sports outings in Faridabad" service="Corporate sports outings in Faridabad" serviceExtra={corporateService} links={[{label:"Sports & booking",href:"/play"},{label:"Corporate sports day checklist",href:"/blog/corporate-sports-day-faridabad"},{label:"Tournaments",href:"/events/tournament"},{label:"Box cricket",href:"/sports/box-cricket"},{label:"Pickleball",href:"/sports/pickleball"},{label:"Directions & contact",href:"/location"},{label:"All events",href:"/events"}]}/></main>
  );
}
