import PageContext from "@/components/seo/PageContext";
import HomeCoaching from "@/components/academy/HomeCoaching";
import Hero from "@/components/hero/Hero";
import GroundSection from "@/components/ground/GroundSection";
import WallSection from "@/components/wall/WallSection";
import CafeSection from "@/components/night/CafeSection";
import YourMoveSection from "@/components/move/YourMoveSection";

export default function Home() {
  return (
    <main className="home-page">
      <Hero />
      <nav className="home-directory" aria-label="Explore Club 7">
        <a className="home-sport-highlight" href="/play?sport=cricket">BOX CRICKET <span aria-hidden="true">↗</span></a>
        <a className="home-sport-highlight" href="/play?sport=football">FOOTBALL <span aria-hidden="true">↗</span></a>
        <a className="home-sport-highlight" href="/play?sport=pickleball">PICKLEBALL <span aria-hidden="true">↗</span></a>
        <a className="home-sport-highlight" href="#the-cafe">THE CAFÉ <span aria-hidden="true">↓</span></a>
        <a className="home-sport-highlight home-academy-link" href="/academy">ACADEMY <span aria-hidden="true">↗</span></a>
      </nav>
      <GroundSection />
      <HomeCoaching />
      <WallSection />
      <CafeSection />
      <PageContext title="Your sports ground in Sector 89, Faridabad" paragraphs={["Club 7 Arena brings box cricket, football and pickleball together at Plot 7, Kheri Kala, near Power House. Choose a sport, check the published sessions and plan a game with your friends or colleagues.","There is more to a visit than a match: children can join coach-led cricket sessions, groups can enquire about sports birthdays and corporate outings, and the on-site café offers food alongside your game."]} links={[{label:'Box cricket in Faridabad',href:'/sports/box-cricket'},{label:'Football turf',href:'/sports/football'},{label:'Pickleball court in Faridabad',href:'/sports/pickleball'},{label:'Find Club 7',href:'/location'}]}/><YourMoveSection />
    </main>
  );
}
