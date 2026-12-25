import PageContext from "@/components/seo/PageContext";
import {pageMetadata} from "@/lib/seo";
import "../events.css";
import OccasionGuide from "@/components/events/OccasionGuide";
import EventsHero from "@/components/events/EventsHero";
import FullVenueHire from "@/components/events/FullVenueHire";
import EventGallery from "@/components/events/EventGallery";
import EnquiryForm from "@/components/events/EnquiryForm";
import EventsClosing from "@/components/events/EventsClosing";

export const metadata = pageMetadata({"title": "Sports Birthday Parties in Faridabad", "description": "Plan a sports birthday at Club 7 Arena, Sector 89, Faridabad. Explore cricket, football, pickleball, cake-cutting and café arrangements for your group.", "path": "/events/birthday", "image": "/birthday/cake-celebration.jpg"});

export default function BirthdayPage() {
  return (
    <main className="events-page birthday-page">
      <EventsHero
        eyebrow="Birthdays at Club 7"
        lines={["Birthday parties.", "Made for play."]}
        intro="Their favourite people. A game they love. And that big cake-cutting moment. Celebrate a birthday with room to play, cheer and be together."
        primary={{ label: "Plan the birthday", href: "#plan" }}
        secondary={{ label: "See the gallery", href: "#gallery" }}
        image={{ src: "/birthday/cake-celebration.jpg", alt: "Friends gathered around a sports-themed birthday cake at Club 7", quality: 75 }}
        photoLabel="Cake can wait. Match point first."
        captionEyebrow="CLUB 7 / BIRTHDAYS"
        captionTitle="Play first. Cake after."
      />
      <FullVenueHire />
      <EventGallery />
      <OccasionGuide kind="birthday" />
      <EnquiryForm
        occasion="Birthday"
        eyebrow="Let's make it happen"
        heading="Plan the birthday."
        sub="Share your date and guest count. Add the birthday child’s age and any food or cake plans in the notes."
        headcountLabel="How Many People?"
        headcountPlaceholder="e.g. 15"
      />
      <EventsClosing
        heading="Another Year. On the Turf."
        sub="We'll take it from there."
        planHref="#plan"
        planLabel="Plan the Birthday"
        tagLine="Box Cricket / Football / Pickleball / Café"
      />
    <PageContext title="A sports birthday at Club 7" paragraphs={["Bring the birthday group to Sector 89, Faridabad for games, celebration and food at Club 7 Arena. Tell the team the age group, number of guests and preferred date so they can help plan the day.", "Use the birthday enquiry form to discuss the sports, food and celebration arrangements you need. Event availability and the final plan are confirmed directly by the venue."]} path="/events/birthday" label="A sports birthday at Club 7" service="A sports birthday at Club 7" links={[{label:"Sports & booking",href:"/play"},{label:"Directions & contact",href:"/location"},{label:"All events",href:"/events"}]}/></main>
  );
}
