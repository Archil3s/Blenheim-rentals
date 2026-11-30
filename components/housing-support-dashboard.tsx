"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import type { Rental, RentalsResponse } from "@/lib/rentals/types";

type Household = { id: string; areas: string; budget: number; beds: number; pets: boolean; active: boolean };
type Application = { household: string; rental: string; address: string; url: string; status: string; followUp: string };
type Records = { households: Household[]; applications: Application[] };
const KEY = "rental-finder-housing-support-v1";
const EVENT = "housing-support-change";
const EMPTY = JSON.stringify({ households: [], applications: [] });
const LOCAL = ["blenheim","blenheim central","mayfield","redwoodtown","witherlea","springlands","grovetown","riverlands","riversdale","burleigh","islington","omaka","fairhall","rarangi","renwick"];
const norm = (s?: string) => (s ?? "").trim().toLowerCase();
const money = (n: number) => new Intl.NumberFormat("en-NZ",{style:"currency",currency:"NZD",maximumFractionDigits:0}).format(n);
const statusOptions = ["Shortlisted","Enquiry sent","Viewing booked","Submitted","Accepted","Declined","Closed"];
function snapshot() { try { return localStorage.getItem(KEY) ?? EMPTY; } catch { return EMPTY; } }
function subscribe(fn: () => void) {
  window.addEventListener("storage",fn); window.addEventListener(EVENT,fn);
  return () => { window.removeEventListener("storage",fn); window.removeEventListener(EVENT,fn); };
}
function parse(raw: string): Records {
  try { const p=JSON.parse(raw); if(Array.isArray(p.households)&&Array.isArray(p.applications))return p; } catch {}
  return {households:[],applications:[]};
}
function write(next: Records) { localStorage.setItem(KEY,JSON.stringify(next)); window.dispatchEvent(new Event(EVENT)); }
function isLocal(r: Rental) {
  return norm(r.area)==="blenheim" || (norm(r.region)==="marlborough" && (LOCAL.includes(norm(r.suburb)) || LOCAL.includes(norm(r.address.split(",").at(-1)))));
}
function petPolicy(r: Rental) {
  const words=(r.features ?? []).join(" ").toLowerCase();
  if(/\b(no pets|pets not allowed|no animals)\b/.test(words))return "no";
  if(/\b(pets allowed|pet friendly|pet-friendly)\b/.test(words))return "yes";
  return "unknown";
}
function matching(r: Rental,h: Household) {
  const areas=h.areas.split(",").map(norm).filter(Boolean);
  return h.active && isLocal(r) && r.rent!=null && r.rent>0 && r.rent<=h.budget &&
    r.bedrooms!=null && r.bedrooms>=h.beds &&
    (!areas.length||areas.includes("any")||areas.includes(norm(r.suburb))||areas.includes(norm(r.address.split(",").at(-1)))||(areas.includes("blenheim")&&norm(r.area)==="blenheim")) &&
    (!h.pets||petPolicy(r)!=="no");
}
function listingUrl(url: string) { try {const u=new URL(url);return ["https:","http:"].includes(u.protocol)?u.href:undefined;}catch{return undefined;} }
const panel={padding:18,border:"1px solid #dce5df",borderRadius:16,background:"#fff",marginBottom:16,color:"#173f2d"};
const fields={display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,210px),1fr))",gap:12};
const control={width:"100%",padding:"12px",fontSize:16,border:"1px solid #a8beb0",borderRadius:8,background:"#fff",color:"#173f2d"};
const action={padding:"12px 16px",border:0,borderRadius:9,background:"#173f2d",color:"white",fontWeight:700,cursor:"pointer"};
const emptyForm={id:"",areas:"Any",budget:"",beds:"",pets:false,active:true};

export function HousingSupportDashboard(){
  const raw=useSyncExternalStore(subscribe,snapshot,()=>EMPTY);
  const {households,applications}=parse(raw);
  const [form,setForm]=useState(emptyForm);
  const [selected,setSelected]=useState("");
  const [feed,setFeed]=useState<RentalsResponse|null>(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  async function refresh(force=false){
    setLoading(true);setError("");
    try{
      const res=await fetch("/api/rentals"+(force?"?refresh=1":""),{cache:"no-store"});
      if(!res.ok)throw new Error("Could not load listings.");
      const data: RentalsResponse=await res.json();
      if(!Array.isArray(data.rentals))throw new Error("Invalid listing response.");
      setFeed(data);
    }catch{setError("Refresh failed. Previous results, if shown, may be stale.");}
    finally{setLoading(false);}
  }
  useEffect(()=>{let cancelled=false;fetch("/api/rentals",{cache:"no-store"}).then(r=>{if(!r.ok)throw new Error();return r.json();}).then((d:RentalsResponse)=>{if(!cancelled&&Array.isArray(d.rentals))setFeed(d);}).catch(()=>{if(!cancelled)setError("Could not load current listings. Try Refresh.");});return()=>{cancelled=true;};},[]);
  function save(e: FormEvent<HTMLFormElement>){
    e.preventDefault();
    const budget=Number(form.budget),beds=Number(form.beds);
    if(!Number.isFinite(budget)||budget<=0||!Number.isInteger(beds)||beds<1){setNotice("Enter a positive budget and whole bedroom count.");return;}
    const id=form.id||"HH-"+crypto.randomUUID().slice(0,8).toUpperCase();
    const h={id,areas:form.areas.trim()||"Any",budget,beds,pets:form.pets,active:form.active};
    try{const current=parse(snapshot());write({...current,households:[...current.households.filter(x=>x.id!==id),h]});setSelected(id);setForm(emptyForm);setNotice("Saved "+id+" on this device.");}
    catch{setNotice("Could not save. Browser storage may be unavailable.");}
  }
  const h=households.find(x=>x.id===selected)??households[0];
  const matches=(feed?.rentals??[]).filter(r=>h&&matching(r,h)).sort((a,b)=>(a.rent??0)-(b.rent??0));
  const records=applications.filter(a=>a.household===h?.id);
  function updateApplication(a:Application){
    try{const current=parse(snapshot());write({...current,applications:[...current.applications.filter(x=>x.household!==a.household||x.rental!==a.rental),a]});setNotice("Application saved on this device.");}
    catch{setNotice("Could not save application.");}
  }
  function editHousehold(x:Household){setForm({id:x.id,areas:x.areas,budget:String(x.budget),beds:String(x.beds),pets:x.pets,active:x.active});setSelected(x.id);}
  return <main style={{maxWidth:980,margin:"0 auto",padding:"20px 14px"}}>
    <h1>Housing support</h1>
    <p>Match anonymous household requirements with the existing Blenheim rental feed.</p>
    <p style={{fontSize:14}}>Prototype: saved records stay in this browser only, are not encrypted, and do not sync with Google Sheets or other devices. Do not enter names, contact details or sensitive client information. Confirm listings before applying.</p>
    <section style={panel}>
      <h2>{form.id?"Edit household "+form.id:"New household"}</h2>
      <form onSubmit={save} style={fields}>
        <label>Acceptable suburbs (comma-separated)<input style={control} value={form.areas} onChange={e=>setForm({...form,areas:e.target.value})}/></label>
        <label>Maximum weekly rent (NZD)<input style={control} type="number" min="1" step="1" required value={form.budget} onChange={e=>setForm({...form,budget:e.target.value})}/></label>
        <label>Minimum bedrooms<input style={control} type="number" min="1" step="1" required value={form.beds} onChange={e=>setForm({...form,beds:e.target.value})}/></label>
        <label style={{alignSelf:"center"}}><input type="checkbox" checked={form.pets} onChange={e=>setForm({...form,pets:e.target.checked})}/> Pets required</label>
        <label style={{alignSelf:"center"}}><input type="checkbox" checked={form.active} onChange={e=>setForm({...form,active:e.target.checked})}/> Actively looking</label>
        <button style={action} type="submit">Save household</button>
        {form.id&&<button type="button" style={action} onClick={()=>setForm(emptyForm)}>Cancel edit</button>}
      </form>
      <p aria-live="polite">{notice}</p>
    </section>
    <section style={panel}>
      <h2>Saved households ({households.length})</h2>
      {households.length===0?<p>Save a household to begin matching.</p>:<div style={fields}>
        <label>Select household<select style={control} value={h?.id??""} onChange={e=>setSelected(e.target.value)}>{households.map(x=><option key={x.id} value={x.id}>{x.id} · {money(x.budget)}/wk · {x.beds}+ beds{x.active?"":" · paused"}</option>)}</select></label>
        {h&&<button type="button" style={action} onClick={()=>editHousehold(h)}>Edit selected household</button>}
      </div>}
    </section>
    <section style={panel}>
      <h2>Current potential matches ({matches.length})</h2>
      <button style={action} type="button" disabled={loading} onClick={()=>void refresh(true)}>{loading?"Refreshing…":"Refresh live listings"}</button>
      <p aria-live="polite">{error||(!feed?"Loading listings…":"Feed checked: "+new Date(feed.checkedAt).toLocaleString("en-NZ"))}</p>
      {feed&&<details><summary>Listing source status</summary>{feed.sources.map((s,i)=><p key={i}>{s.source}: {!s.configured?"Not connected":s.ok?s.count+" listings":"Unavailable"}</p>)}</details>}
      {h&&matches.length===0&&feed&&!error&&<p>{h.active?"No listings in the current feed meet these requirements. Other providers may have listings.":"This household is paused."}</p>}
      {matches.map(r=><article key={r.id} style={{borderTop:"1px solid #dce5df",padding:"14px 0"}}>
        <strong>{r.address}</strong><p>{money(r.rent!)}/wk · {r.bedrooms} bedrooms · {r.source}</p>
        <p>{money(h.budget-r.rent!)} below budget{h.pets&&petPolicy(r)!=="yes"?" · Confirm pet policy":""}. Verify availability.</p>
        {listingUrl(r.url)&&<a href={listingUrl(r.url)} target="_blank" rel="noopener noreferrer">Open original listing</a>}
        <div style={{marginTop:10}}><button style={action} type="button" disabled={records.some(a=>a.rental===r.id)} onClick={()=>updateApplication({household:h.id,rental:r.id,address:r.address,url:r.url,status:"Shortlisted",followUp:""})}>{records.some(a=>a.rental===r.id)?"Already tracked":"Add to application tracker"}</button></div>
      </article>)}
    </section>
    <section style={panel}>
      <h2>Applications ({records.length})</h2>
      {records.length===0&&<p>Shortlist a matched rental to track an enquiry or application.</p>}
      {records.map(a=><article key={a.rental} style={{borderTop:"1px solid #dce5df",padding:"14px 0"}}>
        <strong>{a.address}</strong>{listingUrl(a.url)&&<p><a href={listingUrl(a.url)} target="_blank" rel="noopener noreferrer">Original listing</a></p>}
        <div style={fields}><label>Status<select style={control} value={a.status} onChange={e=>updateApplication({...a,status:e.target.value})}>{statusOptions.map(s=><option key={s}>{s}</option>)}</select></label>
        <label>Follow-up date<input style={control} type="date" value={a.followUp} onChange={e=>updateApplication({...a,followUp:e.target.value})}/></label></div>
        {a.followUp&&a.followUp<=new Date().toLocaleDateString("en-CA")&&!["Accepted","Declined","Closed"].includes(a.status)&&<p>Follow-up due</p>}
      </article>)}
    </section>
  </main>;
}
