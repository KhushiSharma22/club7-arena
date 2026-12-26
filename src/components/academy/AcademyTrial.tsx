"use client";
import {useEnquirySubmission,SubmissionResult} from "@/components/site/SubmissionFlow";
import { useState } from "react";
import { whatsappHref } from "@/lib/constants";
import { ACADEMY } from "@/lib/programme-facts";

export default function AcademyTrial() {
  const submission = useEnquirySubmission();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email,setEmail]=useState("");
  const [age, setAge] = useState("");
  const [experience, setExperience] = useState("Just starting out");
  const message = `Hi Club 7, I'd like to ask about a free trial session at the cricket academy.\nParent / contact: ${name.trim()}\nPhone: ${phone.trim()}\nAge: ${age.trim() || "I'd like to discuss"}\nExperience: ${experience}\nPlease share the available trial days, fees and joining details.`;
  return (
    <section id="academy-enquiry" className="academy-enquiry events-container">
      <div><p className="events-eyebrow">Free trial session available</p><h2>The next innings<br />starts with a hello.</h2><p className="events-muted">Tell us a little about your child and ask for a free trial session. Coaching is for ages {ACADEMY.ages}, {ACADEMY.timings}. Contact us for fee details.</p><p className="academy-contact-note">Prefer to talk? <a className="underline underline-offset-4" href={whatsappHref("Hi Club 7, I'd like to ask about a free trial session at the cricket academy.")} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a> or <a className="whitespace-nowrap underline underline-offset-4" href="tel:+919911046717">call 9911046717</a>.</p><p className="academy-contact-note">Cricket coaching · Club 7 · Sector 89, Faridabad</p></div>
      {submission.result ? <SubmissionResult result={submission.result} onEdit={submission.clear} /> : <form onSubmit={async e => { e.preventDefault(); await submission.submit({type:"academy",name,phone,email,age,experience},whatsappHref(message)); }}>
        {submission.error && <p role="alert">{submission.error}</p>}
        <label htmlFor="academy-name">Parent / contact name</label><input id="academy-name" autoComplete="name" required maxLength={100} pattern={String.raw`.*\S.*`} value={name} onChange={e => setName(e.target.value)} />
        <label htmlFor="academy-phone">Phone number</label><input id="academy-phone" type="tel" autoComplete="tel" inputMode="tel" required pattern="[+]?[0-9 ]{8,20}" value={phone} onChange={e => setPhone(e.target.value)} />
        <label htmlFor="academy-email">Email <span>(optional, for acknowledgement)</span></label><input id="academy-email" type="email" autoComplete="email" maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/>
        <label htmlFor="academy-age">Child’s age <span>(optional)</span></label><input id="academy-age" type="number" min="1" max="21" inputMode="numeric" placeholder="e.g. 10" value={age} onChange={e => setAge(e.target.value)} />
        <label htmlFor="academy-experience">Cricket experience</label><select id="academy-experience" value={experience} onChange={e => setExperience(e.target.value)}><option>Just starting out</option><option>Plays for fun</option><option>Has had coaching before</option><option>Would like to discuss</option></select>
        <button type="submit" disabled={submission.busy} className="events-button">{submission.busy ? "Saving…" : submission.enabled ? "Ask about a free trial" : "Chat about a free trial"} <span aria-hidden="true">↗</span></button><p className="events-muted">{submission.enabled ? "Our team receives your enquiry and will contact you about coaching." : "Opens a draft in WhatsApp. Review it, then send it to our team."}</p>
      </form>}
    </section>
  );
}
