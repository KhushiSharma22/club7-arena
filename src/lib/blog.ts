/** Club 7 guides (blog). Plain data, no CMS.
 * Facts used here must exist in the published site or be confirmed by the venue.
 * Inline links use [label](/internal-path); only internal paths are rendered as links.
 */
export type BlogBlock =
  | {type:'p';text:string}
  | {type:'h2';text:string}
  | {type:'ul';items:string[]}
  | {type:'ol';items:string[]};

export type BlogPost = {
  slug:string;
  title:string;          // <title> and H1
  description:string;    // meta description (<=160 chars)
  publishedAt:string;    // ISO date (IST). Posts stay hidden until this date.
  updatedAt:string;
  image:string;
  imageAlt:string;
  readingMinutes:number;
  related:{label:string;href:string}[];
  cta:{label:string;href:string;text:string};
  body:BlogBlock[];
};

export const posts:BlogPost[] = [
  {
    slug:'corporate-sports-day-faridabad',
    title:'Planning a Corporate Sports Day in Faridabad: An HR Checklist',
    description:'A practical checklist for planning a corporate sports day in Faridabad: headcount, game formats, timing, food, logistics and the questions to ask a venue.',
    publishedAt:'2026-12-16',
    updatedAt:'2026-12-16',
    image:'/venue/night-aerial-clean.webp',
    imageAlt:'Aerial view of the Club 7 Arena turfs at night in Sector 89, Faridabad',
    readingMinutes:5,
    related:[{label:'Corporate sports events',href:'/events/corporate'},{label:'Box cricket',href:'/sports/box-cricket'},{label:'Football',href:'/sports/football'},{label:'Pickleball',href:'/sports/pickleball'}],
    cta:{label:'Plan the team day',href:'/events/corporate',text:'Share your preferred date, headcount and sports with Club 7, and the team will discuss formats, timings and café arrangements with you.'},
    body:[
      {type:'p',text:'A sports outing can do more for a team than another dinner or a conference-room offsite. Colleagues from different departments end up on the same side, and the conversation carries on after the final whistle. What usually goes wrong is the planning: a format that suits only the regular players, a slot that clashes with shift timings, or food that arrives after half the group has left.'},
      {type:'p',text:'This checklist walks through the decisions in roughly the order you will need to make them.'},
      {type:'h2',text:'1. Start with the purpose and the headcount'},
      {type:'p',text:'Before comparing venues, write down two things.'},
      {type:'ul',items:['Why you are doing it. A relaxed evening for one team, a cross-department mixer and a competitive inter-team league each need a different format.','How many people will play, and how many will come along to watch. Not everyone wants to bat or chase a football, so plan for spectators and make sure food covers everyone.']},
      {type:'p',text:'A rough number is enough to start talking to a venue. Firm it up a week before the event.'},
      {type:'h2',text:'2. Pick formats that work for mixed abilities'},
      {type:'p',text:'Most office groups mix people who play every week with people who have not played in years. These formats tend to work:'},
      {type:'ul',items:['Box cricket. Short matches on an enclosed turf keep everyone involved. At Club 7, cricket is played 7 vs 7, and two turfs can host it ([box cricket at Club 7](/sports/box-cricket)).','Football. Fast and easy to rotate players in and out. At Club 7, football is played 7 vs 7 on Turf 2, which is shared with cricket, so plan both sports together if you want them at the same time ([football at Club 7](/sports/football)).','Pickleball. Quick to learn and a good option for colleagues who prefer something less physical ([pickleball at Club 7](/sports/pickleball)).','A mini-league. For bigger groups, short matches with a simple points table keep everyone busy and give the day a natural finish.']},
      {type:'p',text:'Ask the venue how many sports can run at once for your group and what group size works best. These depend on the date and the spaces available.'},
      {type:'h2',text:'3. Choose a time people can actually make'},
      {type:'ul',items:['Weekday evenings suit teams on regular office hours. Many people can come straight from work.','Weekend mornings suit larger groups and families, but compete with personal plans.','Allow for travel time from the office, and think about how people will get home afterwards.']},
      {type:'p',text:'Club 7’s turf and courts are open 24 hours, so late slots are possible. Available start times for each date are shown in the [booking calendar](/play).'},
      {type:'h2',text:'4. Sort out food early'},
      {type:'p',text:'Food is often what people remember. Decide whether you want snacks during play, a meal afterwards, or both, and collect dietary requirements before you confirm numbers.'},
      {type:'p',text:'Club 7 has an on-site café. Café items can be pre-ordered with a slot booking (pre-orders run daily from 2:00 PM to 11:00 PM IST), and food for larger groups can be discussed with the team when you enquire.'},
      {type:'h2',text:'5. Cover the logistics'},
      {type:'ul',items:['Kit and footwear: check what the venue provides and put it in the invite.','Getting there: share the map pin. Club 7 is at Plot 7, Kheri Kala, near Power House, Sector 89, Faridabad ([directions](/location)).','Paperwork: if your finance team needs an invoice in a particular format, ask before you confirm.','Safety: ask people to warm up, keep water close, and name one person to contact on the day.']},
      {type:'h2',text:'6. Questions to ask any venue'},
      {type:'ol',items:['Which formats and group sizes can you handle at the same time?','What is included in the price, and what costs extra?','What equipment do you provide?','What are the cancellation and rescheduling terms?','Can food be arranged, and how far ahead do you need numbers?','Where can people who are not playing sit?']},
      {type:'p',text:'For individual slot bookings, Club 7 publishes its cancellation policy on the booking page: a full refund 48 hours or more before the start, 50% between 24 and 48 hours, and no refund within 24 hours. Group events are confirmed directly with the venue.'},
      {type:'h2',text:'7. Send a clear invite'},
      {type:'p',text:'Include the date, start and finish times, the address and map link, what to wear, what is provided, the food plan, and a phone number for the day.'},
    ],
  },
  {
    slug:'box-cricket-rules-faridabad',
    title:'Box Cricket Rules & How to Book Your First Game in Faridabad',
    description:'New to box cricket? How the format works, team sizes, common house rules, how long to book and how online turf booking works at Club 7 in Sector 89.',
    publishedAt:'2027-01-05',
    updatedAt:'2027-01-05',
    image:'/venue/turf-top-down-night-clean.webp',
    imageAlt:'Top-down view of a Club 7 Arena cricket turf at night',
    readingMinutes:5,
    related:[{label:'Box cricket in Faridabad',href:'/sports/box-cricket'},{label:'Book a slot',href:'/play?sport=cricket'},{label:'Tournaments',href:'/events/tournament'},{label:'Directions',href:'/location'}],
    cta:{label:'Check box cricket slots',href:'/play?sport=cricket',text:'Pick a date, see the open start times on both cricket turfs and book online in a few minutes.'},
    body:[
      {type:'p',text:'Box cricket takes the parts of cricket people love (batting, bowling and close finishes) and fits them into a short game on an enclosed turf. It is quick to organise, it works with a small group, and nobody spends an afternoon fielding at long-off.'},
      {type:'p',text:'If your group is new to it, here is how the format usually works and what to expect when you book your first game at Club 7.'},
      {type:'h2',text:'How box cricket differs from regular cricket'},
      {type:'ul',items:['It is played on an enclosed turf instead of an open ground, so the ball stays in play more often.','Teams are smaller. At Club 7, box cricket is played 7 vs 7.','Matches are short, so a one- or two-hour booking can fit several games.','Many venues use special scoring for hitting the enclosure, for example limiting or banning sixes over the top.']},
      {type:'h2',text:'Common house rules'},
      {type:'p',text:'There is no single official rulebook for box cricket. Each venue and group sets its own rules. Agree on these before the first ball:'},
      {type:'ul',items:['Overs per innings and the number of overs each bowler can bowl.','What happens when the ball hits the side or roof nets: runs, a dead ball, or out if caught off the net.','Whether every player bats, and whether the last batter can bat alone.','Wides, no-balls and free hits.','The type of ball you will use.']},
      {type:'p',text:'If you are unsure what the venue allows, ask the Club 7 team when you book.'},
      {type:'h2',text:'How long to book'},
      {type:'p',text:'At Club 7, cricket bookings start at one hour and can be extended in 30-minute steps when the calendar shows a continuous free window. Most groups find one to two hours enough for a few matches with a break.'},
      {type:'p',text:'Turf 1 is used only for cricket. Turf 2 is shared with football, so a football booking on Turf 2 blocks that time for cricket, and the other way round. The calendar shows only the turfs and times that are actually free.'},
      {type:'h2',text:'Booking your first game online'},
      {type:'ol',items:['Open the [booking page](/play?sport=cricket) and choose Box Cricket.','Pick a date and how long you want to play, then choose from the available start times. Prices for the selected date, time and turf are shown before you pay.','Add your name, phone number and email.','Optionally add café items to your booking.','Review the total and pay through secure Razorpay checkout. Your slot is held for 15 minutes while you pay, and the booking is confirmed once payment is verified.']},
      {type:'p',text:'Cancellation terms are published on the booking page: a full refund 48 hours or more before the start, 50% between 24 and 48 hours, and no refund within 24 hours. You can cancel online until the booking starts.'},
      {type:'h2',text:'Playing late'},
      {type:'p',text:'The turf and courts at Club 7 are open 24 hours, which makes after-work and late-night games possible. Check the calendar for the times available on your date.'},
      {type:'h2',text:'Planning something bigger?'},
      {type:'p',text:'For a league, a group of teams or an office tournament, see [tournaments at Club 7](/events/tournament) or send an enquiry about [corporate sports events](/events/corporate).'},
    ],
  },
];

/** Posts whose publish date (IST) has arrived. */
export function publishedPosts(now:Date=new Date()):BlogPost[] {
  const today=new Date(now.getTime()+330*60*1000).toISOString().slice(0,10);
  return posts.filter(post=>post.publishedAt<=today).sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt));
}

export function getPublishedPost(slug:string,now:Date=new Date()):BlogPost|null {
  return publishedPosts(now).find(post=>post.slug===slug)??null;
}

/** Splits text into plain strings and internal links. External or malformed links stay as text. */
export function inlineParts(text:string):({text:string}|{text:string;href:string})[] {
  const parts:({text:string}|{text:string;href:string})[]=[];
  const pattern=/\[([^\]]+)\]\((\/[a-z0-9\-/?=&#]*)\)/gi;
  let last=0;let match:RegExpExecArray|null;
  while((match=pattern.exec(text))){if(match.index>last)parts.push({text:text.slice(last,match.index)});parts.push({text:match[1],href:match[2]});last=match.index+match[0].length;}
  if(last<text.length)parts.push({text:text.slice(last)});
  return parts;
}
