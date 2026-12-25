import PageContext from "@/components/seo/PageContext";
import {pageMetadata} from "@/lib/seo";
import "../events/events.css";
import OccasionGuide from "@/components/events/OccasionGuide";
import AcademyHero from "@/components/academy/AcademyHero";
import AcademyProgram from "@/components/academy/AcademyProgram";
import AcademyTrial from "@/components/academy/AcademyTrial";

export const metadata = pageMetadata({"title": "Cricket Academy & Kids’ Coaching in Faridabad", "description": "Coach-led cricket coaching for kids at the Club 7 Arena academy, Sector 89, Faridabad. Enquire about current batches, session timings and joining details.", "path": "/academy", "image": "/academy/coach-guidance-clean.webp"});

export default function AcademyPage() {
  return (
    <main className="events-page academy-page">
      <AcademyHero />
      <AcademyProgram />
      <OccasionGuide kind="academy" />
      <AcademyTrial />
    <PageContext title="Cricket coaching in Sector 89, Faridabad" paragraphs={["Children can learn cricket with a coach at Club 7 Arena. Explore the programme, then share your child\u2019s details with the academy team to discuss a suitable current batch.", "Ask the team about session timings, age suitability, equipment and joining details before planning your first visit. Coaching fees are discussed directly with the academy."]} path="/academy" label="Cricket coaching in Sector 89, Faridabad" service="Cricket coaching in Sector 89, Faridabad" links={[{label:"Sports & booking",href:"/play"},{label:"Box cricket in Faridabad",href:"/sports/box-cricket"},{label:"Directions & contact",href:"/location"},{label:"All events",href:"/events"}]}/></main>
  );
}
