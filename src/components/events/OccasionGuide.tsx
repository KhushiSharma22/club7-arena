import { academyQuestions, academySteps, corporateQuestions, corporateSteps } from "@/lib/programme-facts";

type Kind = "birthday" | "corporate" | "academy";
const content = {
 birthday: {
  eyebrow: "Your people. Your celebration.", title: "Make it their kind of birthday.", intro: "A game to get everyone going. Cake to bring them together. Let’s work out the details around your group.",
  steps: [{ title: "Pick your play", text: "Cricket, football or pickleball? Tell us the birthday person’s age and what the group enjoys." }, { title: "Make room for cake", text: "Talk to us about food, cake-cutting and time together at the café, so the celebration has its own rhythm." }, { title: "Bring your people", text: "Share your date and group size. We’ll discuss availability and confirm the plan with you." }],
  questions: [{ q: "Can we plan a birthday for children?", a: "Yes. Share the birthday child’s age, the group size and preferred games so the team can discuss a suitable plan with you." }, { q: "Can we bring a cake or arrange food?", a: "Tell us what you have in mind. Confirm cake arrangements, food options and any decoration requests with the team before booking." }, { q: "Can we book the whole venue?", a: "You can enquire about full venue hire for your group. The team will confirm availability and the spaces included for your date." }, { q: "How do we confirm the celebration?", a: "Send an enquiry with your date and guest count. Your enquiry starts the conversation; your event booking is confirmed directly with Club 7." }]
 },
 corporate: {
  eyebrow: "A team day with a little more play", title: "Less agenda. More together.", intro: "A friendly match, a team celebration or an afternoon away from the desks. Start with the people, and we’ll build the plan around them.",
  steps: corporateSteps,
  questions: corporateQuestions
 },
 academy: {
  eyebrow: "A few things parents ask", title: "Before the first session.", intro: "Ages, timings, kit and the free trial session, answered.",
  steps: academySteps,
  questions: academyQuestions
 }
};
export default function OccasionGuide({ kind }: { kind: Kind }) {
 const data = content[kind];
 return <section className="occasion-guide events-container">
   <div className="occasion-heading"><div><p className="events-eyebrow">{data.eyebrow}</p><h2>{data.title}</h2></div><p className="events-muted">{data.intro}</p></div>
   {data.steps.length > 0 && <div className="occasion-steps">{data.steps.map((s, i) => <article key={s.title}><span>0{i + 1}</span><h3>{s.title}</h3><p>{s.text}</p></article>)}</div>}
   <div className="occasion-faq"><p className="events-eyebrow">Good to know</p><div>{data.questions.map(item => <details key={item.q}><summary>{item.q}<span aria-hidden="true">+</span></summary><p>{item.a}</p></details>)}</div></div>
 </section>;
}
