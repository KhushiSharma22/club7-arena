import PageContext from "@/components/seo/PageContext";
import {pageMetadata} from "@/lib/seo";
import "../events.css";
import EventsHero from "@/components/events/EventsHero";
import HowItWorks from "@/components/events/HowItWorks";
import TournamentForm from "@/components/events/TournamentForm";
import EventsClosing from "@/components/events/EventsClosing";

export const metadata = pageMetadata({"title": "Cricket & Football Tournaments in Faridabad", "description": "Enquire about cricket, football and pickleball tournaments at Club 7 Arena, Sector 89, Faridabad. Share your team details for upcoming event information.", "path": "/events/tournament"});

const STEPS = [
  { number: "01", title: "Register your team", text: "Tell us your team name and captain, then choose a sport. The team size is set by Club 7." },
  { number: "02", title: "Club 7 confirms your spot", text: "Our team follows up on WhatsApp with dates, format and entry details for the next tournament." },
  { number: "03", title: "Show up and play", text: "Bring your squad down to Sector 89 and settle it on the pitch." },
];

export default function TournamentPage() {
  return (
    <main className="events-page">
      <EventsHero
        eyebrow="Tournaments at Club 7"
        lines={["Sports tournaments.", "Bring your squad."]}
        intro="Box cricket, football or pickleball — get your team on our list for the next tournament at Club 7."
        primary={{ label: "Register your team", href: "#register" }}
        secondary={{ label: "How it works", href: "#how-it-works" }}
        image={{ src: "/venue/turf-top-down-night-clean.webp", alt: "Top-down view of Club 7's floodlit cricket turf at night" }}
        photoLabel="One ground. Every team."
        captionEyebrow="CLUB 7 / TOURNAMENTS"
        captionTitle="Get your team on the list."
      />
      <div id="how-it-works">
        <HowItWorks eyebrow="How it works" heading="Three steps to the pitch." steps={STEPS} />
      </div>
      <TournamentForm />
      <EventsClosing
        heading="Get On The List."
        sub="We'll take it from there."
        planHref="#register"
        planLabel="Register Your Team"
        tagLine="Box Cricket / Football / Pickleball"
      />
    <PageContext title="Organise a tournament at Club 7" paragraphs={["Bring your cricket or football group to Club 7 Arena in Sector 89, Faridabad. Share the sport, preferred date and team requirements when enquiring about a competition.", "For a listed tournament, check its event page for the actual date, entry information and players per team before registering. Team formats are managed by the organiser."]} path="/events/tournament" label="Organise a tournament at Club 7" service="Organise a tournament at Club 7" links={[{label:"Sports & booking",href:"/play"},{label:"Box cricket in Faridabad",href:"/sports/box-cricket"},{label:"Football turf",href:"/sports/football"},{label:"Directions & contact",href:"/location"},{label:"All events",href:"/events"}]}/></main>
  );
}
