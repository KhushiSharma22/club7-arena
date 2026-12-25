import PageContext from "@/components/seo/PageContext";
import {pageMetadata} from "@/lib/seo";
import {ACADEMY,academyService} from "@/lib/programme-facts";
import "../events/events.css";
import OccasionGuide from "@/components/events/OccasionGuide";
import AcademyHero from "@/components/academy/AcademyHero";
import AcademyProgram from "@/components/academy/AcademyProgram";
import AcademyTrial from "@/components/academy/AcademyTrial";

export const metadata = pageMetadata({"title": "Cricket Academy & Kids’ Coaching in Faridabad", "description": "Cricket academy for ages 6 to 18 at Club 7 Arena, Sector 89, Faridabad. Monday to Friday, 4:00 PM to 6:30 PM. Ask about a free trial session.", "path": "/academy", "image": "/academy/coach-guidance-clean.webp"});

export default function AcademyPage() {
  return (
    <main className="events-page academy-page">
      <AcademyHero />
      <AcademyProgram />
      <OccasionGuide kind="academy" />
      <AcademyTrial />
    <PageContext title="Cricket coaching in Sector 89, Faridabad" paragraphs={[`The Club 7 cricket academy coaches ages ${ACADEMY.ages} at Club 7 Arena, Sector 89, Faridabad. Coaching runs ${ACADEMY.timings}, and the coach is ${ACADEMY.coach}.`, "A free trial session is available. Children bring their own cricket kit, and the academy can provide guidance and help arrange equipment. Contact us for fee details."]} path="/academy" label="Cricket coaching in Sector 89, Faridabad" service="Cricket coaching in Sector 89, Faridabad" serviceExtra={academyService} links={[{label:"Sports & booking",href:"/play"},{label:"Box cricket in Faridabad",href:"/sports/box-cricket"},{label:"Directions & contact",href:"/location"},{label:"All events",href:"/events"}]}/></main>
  );
}
