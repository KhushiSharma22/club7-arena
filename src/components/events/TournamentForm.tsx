"use client";

import {useEnquirySubmission,SubmissionResult} from "@/components/site/SubmissionFlow";
import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent, InputHTMLAttributes } from "react";
import { useRevealOnView } from "@/lib/useRevealOnView";
import { WHATSAPP_HREF, whatsappHref } from "@/lib/constants";
import { TOURNAMENT_SPORTS, TOURNAMENT_TIMING, type TournamentSport } from "@/lib/events-data";

type Errors = Partial<Record<"team" | "captain" | "phone" | "sport" | "squad", string>>;

function Field({
  id,
  label,
  error,
  className = "",
  ...rest
}: { id: string; label: string; error?: string; className?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const errorId = `${id}-error`;
  return (
    <div className={className}>
      <label htmlFor={id} className="font-body text-tag tracking-[0.2em] uppercase text-c7-ink-dim">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined}
        className="mt-3 w-full border-b border-c7-line/25 bg-transparent pb-2.5 font-body text-body text-c7-ink outline-none transition-colors placeholder:text-c7-ink-dim/50 focus:border-c7-red"
        {...rest}
      />
      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 font-body text-body-sm text-c7-red">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Saves structured enquiries to the staff inbox; presentation builds retain WhatsApp handoff. */
export default function TournamentForm({eventId,eventSport,eventPlayers}:{eventId?:string;eventSport?:string;eventPlayers?:number}) {
  const { ref, visible } = useRevealOnView<HTMLDivElement>(0.15);

  const [team, setTeam] = useState("");
  const [captain, setCaptain] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [sport, setSport] = useState<TournamentSport | "">((eventSport as TournamentSport)||"");
  const [limits,setLimits]=useState<Record<string,number>>({});
  const [limitError,setLimitError]=useState("");
  const [timing, setTiming] = useState<(typeof TOURNAMENT_TIMING)[number] | "">("");
  const [players, setPlayers] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const submission = useEnquirySubmission();

  useEffect(()=>{if(eventPlayers)return;let active=true;fetch('/api/tournament-settings',{cache:'no-store'}).then(async r=>{if(!r.ok)throw new Error();return r.json();}).then(data=>{if(active)setLimits(data.players);}).catch(()=>{if(active)setLimitError('Could not load the team format. Refresh the page or contact Club 7.');});return()=>{active=false;};},[eventPlayers]);
  const requiredPlayers=eventPlayers||limits[sport]||0;
  function validate(): Errors {
    const next: Errors = {};
    if (!team.trim()) next.team = "Give your team a name.";
    if (!captain.trim()) next.captain = "Who's the captain / contact?";
    if (!phone.replace(/[^0-9]/g, "") || phone.replace(/[^0-9]/g, "").length < 8) {
      next.phone = "Add a valid phone number.";
    }
    if (!sport) next.sport = "Choose a sport.";
    if (!requiredPlayers) next.squad = "Wait for the team format to load, then choose your sport.";
    return next;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) {
      const form = e.currentTarget as HTMLFormElement;
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }

    const lines = [
      `Hi Club 7, I'd like to register a team for your next tournament.`,
      `Team name: ${team.trim()}`,
      `Captain / contact: ${captain.trim()}`,
      `Phone: ${phone.trim()}`,
      email.trim() ? `Email: ${email.trim()}` : null,
      `Sport: ${sport}`,
      `Squad size: ${requiredPlayers} players`,
      timing ? `Timing: ${timing}` : null,
      players.trim() ? `Player names: ${players.trim()}` : null,
    ].filter(Boolean);

    const href = whatsappHref(lines.join("\n"));
    await submission.submit({type:"tournament",name:captain,phone,email,team,sport,squad:requiredPlayers,timing,players,eventId}, href);
  }

  return (
    <section
      id="register"
      ref={ref}
      className="events-planner relative mx-auto w-full max-w-[1600px] scroll-mt-[calc(var(--header-height,90px)+24px)] bg-c7-bg-1 px-edge pb-20 pt-16 md:pb-24 md:pt-20"
    >
      <div className="border-t border-c7-line/15" />

      <div
        className="mt-12 max-w-xl transition-[opacity,transform] duration-700 ease-out md:mt-14"
        style={{ opacity: visible ? 1 : 0, transform: visible ? "translateY(0)" : "translateY(16px)" }}
      >
        <p className="font-body text-tag tracking-[0.24em] uppercase text-c7-red">Register your team</p>
        <h2 className="-ml-1 mt-3 font-display uppercase leading-[0.94] text-c7-ink text-[clamp(2.5rem,4vw,4.25rem)]">
          Get on the list.
        </h2>
        <p className="mt-4 font-body text-body-lg text-c7-ink-dim">
          {eventId?"Register your team for this event. Club 7 will follow up with your captain about entry and match details.":"Register interest in the next tournament. Club 7 sets the team size for each sport and confirms dates and entry details with your captain."}
        </p>
      </div>

      <div
        className="mt-12 max-w-xl transition-[opacity,transform] duration-700 ease-out md:mt-14"
        style={{ opacity: visible ? 1 : 0, transform: visible ? "translateY(0)" : "translateY(20px)", transitionDelay: visible ? "140ms" : "0ms" }}
      >
        {submission.result ? (
          <SubmissionResult result={submission.result} onEdit={submission.clear} />
        ) : (
          <form onSubmit={handleSubmit} noValidate className="events-plan-form flex flex-col gap-y-9">
            {limitError&&<p className="submission-error" role="alert">{limitError}</p>}{submission.error && <p className="submission-error" role="alert">{submission.error}</p>}
            <div className="grid grid-cols-1 gap-x-8 gap-y-9 sm:grid-cols-2">
              <Field id="team-name" label="Team Name" type="text" value={team} onChange={(e: ChangeEvent<HTMLInputElement>) => setTeam(e.target.value)} error={errors.team} />
              <Field id="team-captain" label="Captain / Contact Name" type="text" value={captain} onChange={(e: ChangeEvent<HTMLInputElement>) => setCaptain(e.target.value)} error={errors.captain} />
            </div>

            <div className="grid grid-cols-1 gap-x-8 gap-y-9 sm:grid-cols-2">
              <Field
                id="team-phone"
                label="Phone / WhatsApp"
                type="tel"
                inputMode="tel"
                placeholder="+91 ..."
                value={phone}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setPhone(e.target.value)}
                error={errors.phone}
              />
              <Field
                id="team-email"
                label="Email (Optional)"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
              />
            </div>

            <fieldset>
              <legend className="font-body text-tag tracking-[0.2em] uppercase text-c7-ink-dim">Sport</legend>
              <div className="mt-4 flex flex-wrap gap-x-8 gap-y-4">
                {TOURNAMENT_SPORTS.filter(opt=>opt!=="Not sure yet"&&(!eventSport||opt===eventSport)).map((opt) => {
                  const active = sport === opt;
                  return (
                    <label key={opt} className="flex cursor-pointer items-center gap-2.5">
                      <input type="radio" name="sport" value={opt} checked={active} onChange={() => setSport(opt)} className="peer sr-only" />
                      <span
                        aria-hidden="true"
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-c7-red ${
                          active ? "border-c7-red" : "border-c7-line/40"
                        }`}
                      >
                        <span className={`h-2 w-2 rounded-full bg-c7-red transition-transform duration-150 ${active ? "scale-100" : "scale-0"}`} />
                      </span>
                      <span className={`font-body text-body font-medium uppercase tracking-[0.03em] ${active ? "text-c7-ink" : "text-c7-ink-dim"}`}>{opt}</span>
                    </label>
                  );
                })}
              </div>
              {errors.sport ? (
                <p role="alert" className="mt-2 font-body text-body-sm text-c7-red">
                  {errors.sport}
                </p>
              ) : null}
            </fieldset>

            <div className="grid grid-cols-1 gap-x-8 gap-y-9 sm:grid-cols-2">
              <Field
                id="team-squad"
                label="Players per team (set by Club 7)"
                type="text"
                inputMode="numeric"
                placeholder="Choose a sport"
                value={requiredPlayers||""}
                readOnly
                error={errors.squad}
              />
              <div>
                <label htmlFor="team-timing" className="font-body text-tag tracking-[0.2em] uppercase text-c7-ink-dim">
                  When Works For You?
                </label>
                <select
                  id="team-timing"
                  value={timing}
                  onChange={(e) => setTiming(e.target.value as (typeof TOURNAMENT_TIMING)[number])}
                  className="mt-3 w-full border-b border-c7-line/25 bg-transparent pb-2.5 font-body text-body text-c7-ink outline-none transition-colors focus:border-c7-red [color-scheme:dark]"
                >
                  <option value="" disabled>
                    Choose one
                  </option>
                  {TOURNAMENT_TIMING.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="team-players" className="font-body text-tag tracking-[0.2em] uppercase text-c7-ink-dim">
                Player Names (Optional)
              </label>
              <textarea
                id="team-players"
                rows={3}
                placeholder="List your squad, one per line — or add these later."
                value={players}
                onChange={(e) => setPlayers(e.target.value)}
                className="mt-3 max-h-32 w-full resize-none border-b border-c7-line/25 bg-transparent pb-2.5 font-body text-body text-c7-ink outline-none transition-colors placeholder:text-c7-ink-dim/50 focus:border-c7-red"
              />
            </div>

            <div className="mt-2 flex flex-col items-start gap-3">
              <button
                disabled={submission.busy||!requiredPlayers}
                type="submit"
                className="inline-flex items-center gap-2 bg-c7-red px-7 py-4 font-body text-body font-medium uppercase tracking-[0.08em] text-c7-ink transition-colors hover:bg-c7-red-dim focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-c7-red"
              >
                {submission.busy ? "Saving…" : submission.enabled ? "Register interest" : "Register on WhatsApp"}
                <span aria-hidden="true">↗</span>
              </button>
              <p className="font-body text-body-sm text-c7-ink-dim">{submission.enabled ? "Your details are saved securely for Club 7 to follow up." : "Review your team’s details in WhatsApp, then send it to our team."}</p>
            </div>

            <div className="border-t border-c7-line/15 pt-6">
              <a
                href={WHATSAPP_HREF}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2 font-body text-body-sm font-medium uppercase tracking-[0.08em] text-c7-ink-dim transition-colors hover:text-c7-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-c7-red"
              >
                Prefer WhatsApp? Message Club 7
                <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-[3px]">
                  ↗
                </span>
              </a>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
