"use client";
import Link from "next/link";

import { useRevealOnView } from "@/lib/useRevealOnView";

const occasions = [
  { title: "Birthdays", description: "Good games, great company, your kind of celebration.", href: "/events/birthday" },
  { title: "Corporate & team days", description: "A change of scene. A little friendly competition.", href: "/events/corporate" },
  { title: "Tournaments", description: "Bring your squad. Get on the list for the next one.", href: "/events/tournament" },
];

export default function WallSection() {
  const { ref, visible } = useRevealOnView<HTMLDivElement>(0.1);
  return (
    <section id="off-the-pitch" className="relative bg-c7-bg-1" aria-labelledby="gather-title">
      <div ref={ref} className={`gather-section ${visible ? "is-visible" : ""}`}>
        <div className="gather-intro">
          <p className="gather-eyebrow">Together at Club 7</p>
          <h2 id="gather-title">Good company.<br /><span>A better occasion.</span></h2>
          <p className="gather-description">Bring your people together for a day that feels a little different. A game, a celebration, and time well spent.</p>
        </div>
        <nav className="gather-occasions" aria-label="Group occasions">
          {occasions.map((occasion) => (
            <Link key={occasion.href} href={occasion.href}>
              <div><h3>{occasion.title}</h3><p>{occasion.description}</p></div>
              <span aria-hidden="true">↗</span>
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}
