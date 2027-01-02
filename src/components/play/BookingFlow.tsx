"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { PLAY_SPORTS, type PlaySportId } from "@/lib/play-data";
import { addDays, fromISODate, fullDateLabel, getTodayInKolkata, shortDateLabel, shortDayLabel, toISODate } from "@/lib/date-utils";
import { rupees, slotTime, type Slot } from "@/lib/booking-types";
import { cafeServingTimes } from "@/lib/cafe-schedule";

import CafeAddOn from "./CafeAddOn";
import type {CafeItem,CafeSelection} from "@/lib/cafe-types";
import PaymentReceipt, {type CheckoutReceipt as Receipt} from "./PaymentReceipt";
export default function BookingFlow({ activeId, onSelect }: { activeId: PlaySportId; onSelect: (id: PlaySportId) => void }) {
  const [today, setToday] = useState("");
  const [date, setDate] = useState("");
  const [durationChoice,setDurationChoice]=useState(60);
  const duration=activeId!=="pickleball"?Math.max(60,durationChoice):durationChoice;
  const [selection, setSelection] = useState<Slot | null>(null);
  const [inventory, setInventory] = useState<{ key: string; slots: Slot[] }>({key: "", slots: []});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [linkLoading,setLinkLoading]=useState(false);
  const [refresh, setRefresh] = useState(0);
  const [retry, setRetry] = useState<{ payload: Record<string, unknown>; slot: Slot } | null>(null);
  const [menu,setMenu]=useState<CafeItem[]>([]),[cart,setCart]=useState<CafeSelection[]>([]),[menuLoading,setMenuLoading]=useState(true),[menuError,setMenuError]=useState(""),[menuReload,setMenuReload]=useState(0),[cafeTime,setCafeTime]=useState(0),[cafeNotes,setCafeNotes]=useState("");
  const posting = useRef(false);
  const selectedDate = date || today;
  const key = `${activeId}:${selectedDate}:${duration}`;
  const loading = inventory.key !== key;
  const slots = loading ? [] : inventory.slots;
  const selected = slots.find(s => s.id === selection?.id && s.version === selection.version && s.quoteKey===selection.quoteKey) || null;
  const sport = PLAY_SPORTS.find(s => s.id === activeId)!;
  const availableCafeTimes=selected?cafeServingTimes(selected.startsAt,selected.endsAt):[];
  const cafeServeAt=selected?(availableCafeTimes.includes(cafeTime)?cafeTime:availableCafeTimes[0]??0):0;
  const cafeTotal=cart.reduce((sum,c)=>sum+(menu.find(i=>i.id===c.itemId)?.pricePaise||0)*c.quantity,0);
  const cafeInvalid=cart.some(c=>!menu.some(i=>i.id===c.itemId&&i.version===c.version));
  useEffect(()=>{const controller=new AbortController();fetch('/api/cafe/menu',{cache:'no-store',signal:controller.signal}).then(async r=>{const data=await r.json();if(!r.ok)throw new Error(data.error||'Could not load the café menu.');if(controller.signal.aborted)return;setMenu(data.items);if(menuReload){setCart(current=>current.flatMap(c=>{const item=(data.items as CafeItem[]).find(i=>i.id===c.itemId);return item?[{...c,version:item.version}]:[];}));setNotice('Café menu refreshed. Please review the basket and updated prices before continuing.');}setMenuError('');}).catch(e=>{if(!controller.signal.aborted)setMenuError(e.message);}).finally(()=>{if(!controller.signal.aborted)setMenuLoading(false);});return()=>controller.abort();},[menuReload]);


  useEffect(()=>{let active=true;const timer=window.setTimeout(async()=>{try{const params=new URLSearchParams(window.location.hash.slice(1)),booking=params.get("booking"),token=params.get("token");if(booking||token){if(!booking||!token)throw new Error("This booking link is incomplete. Please open it again from your email.");setLinkLoading(true);const response=await fetch("/api/payments/receipt",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({bookingId:booking,token}),cache:"no-store"}),data=await response.json();if(!response.ok)throw new Error(data.error||"This booking link could not be opened.");if(active){setReceipt(data);sessionStorage.setItem("club7_checkout",JSON.stringify(data));}return;}const saved=JSON.parse(sessionStorage.getItem("club7_checkout")||"null");if(active&&saved?.id&&saved?.token&&saved?.slot?.id&&["pending","confirmed","cancelled"].includes(saved.status))setReceipt(saved);}catch(e){if(active&&window.location.hash.includes("booking="))setNotice(e instanceof Error?e.message:"This booking link could not be opened.");}finally{if(active)setLinkLoading(false);}},0);return()=>{active=false;window.clearTimeout(timer);};},[]);
  useEffect(() => {
    const tick = () => setToday(toISODate(getTodayInKolkata()));
    tick(); const timer = setInterval(tick, 30000); return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!selectedDate) return;
    const controller = new AbortController();
    let fetching = false;
    async function load() {
      if (fetching) return;
      fetching = true;
      try {
        const response = await fetch(`/api/slots?sport=${activeId}&date=${selectedDate}&duration=${duration}`, {cache:"no-store", signal: controller.signal});
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load slots.");
        if (!controller.signal.aborted) { setInventory({key, slots:data.slots}); setError(""); }
      } catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Could not load slots."); }
      finally { fetching = false; }
    }
    void load(); const timer = setInterval(load, 15000);
    const focus = () => { void load(); }; window.addEventListener("focus", focus);
    return () => { controller.abort(); clearInterval(timer); window.removeEventListener("focus", focus); };
  }, [activeId, selectedDate, key, refresh,duration]);

  const receiptWasVisible = useRef(false);
  useEffect(() => {
    if (receipt) receiptWasVisible.current = true;
    else if (receiptWasVisible.current) {
      document.getElementById("slot-title")?.scrollIntoView({block:"start", behavior:"instant"});
      receiptWasVisible.current = false;
    }
  }, [receipt]);

  async function sendRequest(payload: Record<string, unknown>, slot: Slot) {
    if (posting.current) return;
    posting.current = true; setBusy(true); setNotice("");
    try {
      const response = await fetch("/api/bookings", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload)});
      const data = await response.json();
      if (!response.ok) { setRetry(null); setRefresh(v => v + 1); throw new Error(data.error || "Could not send your request."); }
      const saved={...data,slot}; setRetry(null); setReceipt(saved); try{sessionStorage.setItem("club7_checkout",JSON.stringify(saved));}catch{} setSelection(null); setRefresh(v => v + 1);
    } catch (e) { setNotice(e instanceof Error ? e.message : "Connection interrupted. Retry to check whether your request was saved."); }
    finally { posting.current = false; setBusy(false); }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || error) return;
    if (cart.length && !cafeServeAt) { setNotice("Café pre-orders are available daily from 2:00 PM to 11:00 PM IST. Choose a playing slot during café hours or remove the café items."); return; }
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const payload = {...values, people:Number(values.people), slotId:selected.id, quoteKey:selected.quoteKey, expectedVersion:selected.version, expectedPricePaise:selected.pricePaise, cafeItems:cart,cafeServeAt,cafeNotes, requestKey:crypto.randomUUID(), checkoutToken:Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,"0")).join("")};
    setRetry({payload, slot:selected});
    await sendRequest(payload, selected);
  }
  function chooseDate(next: string) { setDate(next); setSelection(null); setNotice(""); }
  // Same words everywhere: right before the summary, and below the receipt while a payment is still open.
  const terms = <>
    <div className="booking-preview-note"><strong>Venue-managed slots</strong><span>Prices are set by Club 7. Your slot is held for 15 minutes during secure checkout. Booking is confirmed after payment verification.</span></div>
    <aside className="booking-cancellation-policy" aria-labelledby="booking-policy-title"><p id="booking-policy-title">CANCELLATION & REFUND POLICY</p><ul><li><strong>48 hours or more before start:</strong> full refund.</li><li><strong>24 to under 48 hours before start:</strong> 50% refund.</li><li><strong>Less than 24 hours before start:</strong> no refund.</li></ul><p>The same policy applies to your game and any café pre-order. You can cancel online until the booking starts. Eligible refunds are automatically requested to your original payment method; your bank may take additional time to show the credit. Your confirmation email includes a secure link to view or cancel the booking.</p></aside>
  </>;
  return (
    <main className="booking-page" id="book-enquiry">
      <header className="booking-heading"><p>CLUB 7 / BOOK A SLOT</p><h1>Book your game at Club 7, Faridabad.</h1><span>Choose a slot, add your details and complete secure checkout.</span></header>
      <p className="booking-policy-line"><strong>Cancelling:</strong> 48 hours or more before start, full refund. 24 to under 48 hours, 50% refund. Less than 24 hours, no refund. <a href="#booking-policy-title">Full policy</a></p>
      {receipt ? <><PaymentReceipt initial={receipt} onUpdate={next=>{setReceipt(next);try{sessionStorage.setItem("club7_checkout",JSON.stringify(next));}catch{}}} onDone={()=>{setReceipt(null);setCart([]);setCafeNotes("");setNotice("");setRefresh(v=>v+1);try{sessionStorage.removeItem("club7_checkout");if(window.location.hash.includes("booking="))window.history.replaceState(null,"",window.location.pathname+window.location.search);}catch{}}}/>{terms}</> : linkLoading ? <><p className="booking-notice" role="status">Opening your booking…</p>{terms}</> : <>
      {notice&&<p className="booking-notice" role="alert">{notice}</p>}<form className="booking-layout" onSubmit={submit}>
        <nav className="booking-progress" aria-label="Booking steps"><a href="#slot-title"><span>01</span> Slot</a><a href="#details-title"><span>02</span> Details</a><a href="#cafe-title"><span>03</span> Café</a><a href="#booking-summary"><span>04</span> Review</a></nav>
        <div className="booking-fields">
          <section className="booking-step" aria-labelledby="slot-title">
            <div className="booking-step-title"><span>01</span><div><h2 id="slot-title">Choose your slot</h2><p>Live inventory · All times in IST</p></div></div>
            <label className="booking-label" htmlFor="booking-sport">Sport</label><select id="booking-sport" disabled={busy} value={activeId} onChange={e => {setSelection(null); onSelect(e.target.value as PlaySportId);}}>{PLAY_SPORTS.map(s => <option key={s.id} value={s.id}>{s.shortName}</option>)}</select>
            {activeId !== "pickleball" && <p className="booking-payment-note">7 vs 7 format · Turf 2 is shared by box cricket and football. Turf 1 is for cricket.</p>}
            <div className="booking-date-heading"><label className="booking-label" htmlFor="booking-date">Date</label><input id="booking-date" type="date" required disabled={busy} min={today} value={selectedDate} onChange={e => chooseDate(e.target.value)} /></div>
            <div className="booking-days" role="group" aria-label="Choose date">{today && Array.from({length:5}, (_, i) => addDays(fromISODate(today), i)).map(day => <button type="button" disabled={busy} key={toISODate(day)} aria-pressed={selectedDate === toISODate(day)} onClick={() => chooseDate(toISODate(day))}><span>{shortDayLabel(day, fromISODate(today))}</span><strong>{shortDateLabel(day)}</strong></button>)}</div>
            <label className="booking-label" htmlFor="booking-duration">How long do you want to play?</label><select id="booking-duration" disabled={busy} value={duration} onChange={e=>{setDurationChoice(Number(e.target.value));setSelection(null);setNotice("");}}>{Array.from({length:activeId==='pickleball'?16:15},(_,i)=>(activeId==='pickleball'?30:60)+i*30).map(minutes=><option value={minutes} key={minutes}>{Math.floor(minutes/60)?`${Math.floor(minutes/60)} hour${minutes>=120?'s':''}`:''}{minutes%60?`${minutes>=60?' ':''}30 minutes`:''}</option>)}</select><p className="booking-payment-note">{activeId==='pickleball'?'Minimum 30 minutes.':'Minimum 1 hour.'} Extend in 30-minute steps. Prices below cover your full duration.</p>
            <div className="booking-time-heading"><h3 id="time-label">Available slots</h3><span>Total for selected duration · INR</span></div>
            {error ? <div className="booking-empty" role="alert"><p>{error}</p><button type="button" onClick={() => setRefresh(v => v + 1)}>Retry loading slots ↗</button></div> : loading ? <p className="booking-empty" role="status">Checking the schedule…</p> : slots.length === 0 ? <div className="booking-empty"><h3>No open slots for this day.</h3><p>Try another date or sport. New times appear here as the team publishes them.</p></div> : <div className="booking-times booking-live-times" role="group" aria-labelledby="time-label">{slots.map(slot => <button type="button" disabled={busy} key={slot.id} aria-pressed={selected?.id === slot.id} onClick={() => {setSelection(slot); setNotice("");}}><strong>{slotTime(slot.startsAt)}</strong><span>to {slotTime(slot.endsAt)} · {(slot.endsAt-slot.startsAt)/60000} min</span><span>{slot.resource}</span><b>{rupees(slot.pricePaise)}</b></button>)}</div>}
            {selection && !selected && !loading && !error && <p className="booking-slot-warning" role="alert">Your selected slot changed or is no longer available. Please select an available slot.</p>}
          </section>
          <section className="booking-step" aria-labelledby="details-title"><div className="booking-step-title"><span>02</span><div><h2 id="details-title">Who&apos;s playing?</h2><p>We&apos;ll use these details to follow up on your request.</p></div></div><div className="booking-contact-grid"><label>Full name<input name="name" autoComplete="name" required maxLength={100} pattern=".*\S.*" placeholder="Your full name" /></label><label>Phone number<input name="phone" type="tel" inputMode="tel" autoComplete="tel" required pattern="[+]?[0-9 ]{8,20}" placeholder="+91 98765 43210" /></label><label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@example.com" /></label></div><input type="hidden" name="people" value={selected?.maxPeople ?? (activeId === "pickleball" ? 4 : 14)} /><label className="booking-notes">Anything we should know? <span>(optional)</span><textarea name="notes" rows={2} maxLength={500} placeholder="Equipment questions or anything about your group." /></label></section>
          <CafeAddOn items={menu} loading={menuLoading} error={menuError} onReload={()=>{setMenuLoading(true);setMenuReload(v=>v+1);}} cart={cart} onChange={setCart} serveAt={cafeServeAt} servingTimes={availableCafeTimes} onServeAt={setCafeTime} notes={cafeNotes} onNotes={setCafeNotes} slot={selected} disabled={busy||!!retry}/>
          {terms}
        </div>
        <aside className="booking-summary" id="booking-summary" aria-label="Review your booking"><div className="booking-summary-heading"><span>YOUR REQUEST</span><span>CLUB<span className="booking-brand-seven">7</span></span></div><h2>{sport.shortName}</h2><p className="booking-venue">Sector 89, Faridabad</p><dl className="booking-slot-details"><div><dt>Date</dt><dd>{selectedDate ? fullDateLabel(fromISODate(selectedDate)) : "Choose a date"}</dd></div><div><dt>Time</dt><dd>{selected ? `${slotTime(selected.startsAt)} – ${slotTime(selected.endsAt)}` : "Choose a slot"}</dd></div><div><dt>Court / turf</dt><dd>{selected?.resource || "—"}</dd></div><div><dt>Duration</dt><dd>{selected ? `${(selected.endsAt-selected.startsAt)/60000} minutes` : "—"}</dd></div></dl><div className="booking-price-heading"><h3>Price breakdown</h3><span>Venue rate</span></div><dl className="booking-prices"><div><dt>Selected duration</dt><dd>{selected ? rupees(selected.pricePaise) : "—"}</dd></div><div><dt>Café pre-order{cart.length?` (${cart.reduce((sum,c)=>sum+c.quantity,0)} items)`:""}</dt><dd>{cafeTotal?rupees(cafeTotal):"Not added"}</dd></div><div><dt>Added online fees</dt><dd>₹0</dd></div></dl><div className="booking-total" aria-live="polite"><div><span>Total</span><small>Secure Razorpay checkout</small></div><strong>{selected ? rupees(selected.pricePaise+cafeTotal) : "—"}</strong></div>{cafeInvalid&&<p role="alert">Café menu changed. Reload the menu and review your basket.</p>}<button className="booking-pay" type="submit" disabled={!selected || busy || !!error || !!retry || cafeInvalid || (cart.length>0&&!cafeServeAt)}>{busy ? "Holding your slot…" : "Continue to payment"}<span aria-hidden="true">↗</span></button><p className="booking-payment-note">Payment opens in secure Razorpay checkout.<br />Your game and café order are paid together.</p>{retry && !busy && <button className="booking-pay" type="button" onClick={() => {if(retry) void sendRequest(retry.payload, retry.slot);}}>Retry this request</button>}<div className="booking-summary-foot">The slot is held for 15 minutes during checkout. Prices and availability are checked again when you submit.</div></aside>
      </form></>}
    </main>
  );
}
