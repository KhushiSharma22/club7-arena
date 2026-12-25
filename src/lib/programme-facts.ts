// Academy and corporate facts confirmed by the client on 25 Dec 2026. The pages and structured data read them from here.
// Never add prices, batch sizes, or claims about the coach's qualifications or experience.
export type Question={q:string;a:string};
export type Step={title:string;text:string};

export const ACADEMY={minAge:6,maxAge:18,days:['Monday','Tuesday','Wednesday','Thursday','Friday'],opens:'16:00',closes:'18:30',ages:'6 to 18',timings:'Monday to Friday, 4:00 PM to 6:30 PM',coach:'Kanha Thakur'} as const;

export const academySteps:Step[]=[
  {title:`Ages ${ACADEMY.ages}`,text:'Just starting out or already playing? Tell us your child’s age and experience when you enquire.'},
  {title:'Monday to Friday',text:'Coaching runs from 4:00 PM to 6:30 PM at Club 7 in Sector 89, Faridabad.'},
  {title:'Start with a free trial',text:`The academy’s coach is ${ACADEMY.coach}. A free trial session is available, so ask us for a day.`},
];
export const academyQuestions:Question[]=[
  {q:'What age can children join the cricket academy?',a:`The academy is for ages ${ACADEMY.ages}. Share your child’s age and cricket experience when you enquire.`},
  {q:'What are the coaching days and timings?',a:`${ACADEMY.timings}. These are the academy’s coaching hours. The venue itself is open 24 hours for turf and court bookings.`},
  {q:'Is there a free trial session?',a:'Yes, a free trial session is available. Send the enquiry form below or message us on WhatsApp, and the team will confirm a day with you.'},
  {q:'Who is the coach?',a:`The academy’s coach is ${ACADEMY.coach}.`},
  {q:'What are the cricket academy fees?',a:'Contact us for fee details. Send the enquiry form, message us on WhatsApp or call 9911046717.'},
  {q:'What should my child bring?',a:'Children need to bring their own cricket kit. If you don’t have one yet, the academy can provide guidance and help arrange equipment.'},
  {q:'My child is new to cricket. Can we enquire?',a:'Yes. Tell us their age and that they’re starting out. The free trial session is a simple way to begin.'},
];

export const corporateSteps:Step[]=[
  {title:'What’s included',text:'Turf, equipment and food are standard inclusions in a corporate event at Club 7.'},
  {title:'Add what you need',text:'Umpires, banners, trophies, a DJ and additional team-building activities can be arranged according to your requirements.'},
  {title:'A quote for your group',text:'Every group receives a customised quotation, and GST invoices are available. Book at least 15 days in advance, subject to availability.'},
];
export const corporateQuestions:Question[]=[
  {q:'What is included in a corporate event at Club 7?',a:'Turf, equipment and food are the standard inclusions. Tell us your sports, headcount and anything extra you’d like, and we’ll plan the event around your team.'},
  {q:'Can you arrange umpires, trophies, banners or a DJ?',a:'Yes. Umpires, banners, trophies, a DJ and additional team-building activities can be arranged according to your requirements. Mention them in your enquiry so they’re part of your quotation.'},
  {q:'Can the food be customised?',a:'Yes. Customised food arrangements are available, including options outside the regular menu. Share your preferences and any dietary requirements when you enquire.'},
  {q:'How far in advance should we book?',a:'At least 15 days before your event. Dates are subject to availability, so share your preferred date as early as you can.'},
  {q:'How much does a corporate event cost?',a:'Every corporate group receives a customised quotation. Send your date, headcount, sports and requirements through the enquiry form to get yours.'},
  {q:'Do you provide a GST invoice?',a:'Yes, GST invoices are available for corporate events. Tell us when you enquire.'},
  {q:'Can we hold a corporate cricket tournament?',a:'Tell us how many teams and players you expect, and the team will discuss a format and timings with you. Umpires and trophies can be arranged.'},
  {q:'Do we need to be regular players?',a:'Tell us your group’s experience and preferred sport. The team can discuss a format that suits your colleagues, whether it’s a casual game or some friendly competition.'},
  {q:'Can the outing include more than one sport?',a:'Ask about cricket, football and pickleball for your preferred date. The team will confirm how the spaces and timings can work for your group.'},
  {q:'How large a group can Club 7 host?',a:'There’s no fixed group-size limit for corporate events, and the venue can accommodate 200+ visitors. Share your headcount, date and sports, and the team will confirm the spaces and timings for your event.'},
  {q:'What facilities does the venue have?',a:'Parking, washrooms, drinking water, seating and an on-site café. Share your headcount so the team can advise on arrangements for your group.'},
];

/** Extra schema.org Service properties. Everything here is also visible on the page. */
export const academyService={serviceType:'Cricket coaching',audience:{'@type':'PeopleAudience',suggestedMinAge:ACADEMY.minAge,suggestedMaxAge:ACADEMY.maxAge},hoursAvailable:{'@type':'OpeningHoursSpecification',dayOfWeek:[...ACADEMY.days],opens:ACADEMY.opens,closes:ACADEMY.closes}};
export const corporateService={serviceType:'Corporate sports events and team outings'};
