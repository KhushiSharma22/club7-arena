import Image from "next/image";

export default function AcademyHero() {
  return (
    <section className="academy-hero events-container">
      <div>
        <p className="events-eyebrow"><span /> Cricket coaching / Ages 6 to 18</p>
        <h1>Cricket academy{" "}<br /><span>in Faridabad.</span></h1>
        <p className="academy-trial-highlight"><strong>Free trial session available</strong><span>Ages 6 to 18. Bring your own cricket kit.</span></p>
        <p className="events-intro">A love for the game starts with someone showing you how. Give your child time on the turf, a coach to learn from, and a free trial session to begin with.</p>
        <div className="events-actions"><a href="#academy-enquiry" className="events-button">Ask about a free trial <span aria-hidden="true">↗</span></a><a href="#academy-session" className="events-text-link">See a session <span aria-hidden="true">↓</span></a></div>
        <p className="events-location">Monday to Friday, 4:00 PM to 6:30 PM · Sector 89, Faridabad</p>
      </div>
      <figure className="academy-entrance entrance-photo">
        <Image src="/venue/entrance-video-still.jpg" alt="The illuminated Club 7 entrance and Play Train Devour sign at night" fill preload quality={90} sizes="(min-width: 900px) 40vw, 100vw" />
      </figure>
    </section>
  );
}
