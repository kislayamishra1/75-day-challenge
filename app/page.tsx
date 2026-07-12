"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ArrowRight, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";

const suggestions = ["Workout","Drink 3L water","No junk food","Read 10 pages","Meditate 10 min","Sleep by 11pm"];
const today = () => new Date().toISOString().slice(0,10);

export default function Home() {
  const supabase = createClient();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [title,setTitle]=useState("75 Day Challenge");
  const [start,setStart]=useState(today());
  const [tasks,setTasks]=useState<string[]>([]);
  const [input,setInput]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");

  useEffect(()=>{ supabase.auth.getUser().then(({data})=>setUser(data.user)); },[]);

  const add=(value:string)=>{
    const clean=value.trim();
    if(clean && !tasks.some(t=>t.toLowerCase()===clean.toLowerCase())) setTasks([...tasks,clean]);
    setInput("");
  };

  const signIn=async()=>{
    const email=prompt("Enter your email for a secure magic link:");
    if(!email) return;
    const {error}=await supabase.auth.signInWithOtp({
      email,
      options:{emailRedirectTo:`${location.origin}/auth/callback`}
    });
    if(error) setError(error.message); else alert("Check your email for the sign-in link.");
  };

  const create=async()=>{
    if(!user){ await signIn(); return; }
    if(!tasks.length){setError("Add at least one habit.");return}
    setBusy(true); setError("");
    const {data:challenge,error:e1}=await supabase.from("challenges").insert({
      title:title.trim()||"75 Day Challenge", start_date:start, duration_days:75, owner_id:user.id
    }).select().single();
    if(e1){setError(e1.message);setBusy(false);return}
    const name=user.user_metadata?.full_name || user.email?.split("@")[0] || "Member";
    const {error:e2}=await supabase.from("challenge_members").insert({challenge_id:challenge.id,user_id:user.id,display_name:name});
    const {error:e3}=await supabase.from("tasks").insert(tasks.map((label,i)=>({challenge_id:challenge.id,label,position:i})));
    if(e2||e3){setError((e2||e3)!.message);setBusy(false);return}
    router.push(`/challenge/${challenge.id}`);
  };

  return <main className="shell"><div className="container" style={{maxWidth:520,paddingTop:60}}>
    <div className="eyebrow">Start something with the crew</div>
    <h1 style={{fontSize:36,margin:"8px 0 6px"}}>Set up your 75 days</h1>
    <p className="muted" style={{marginBottom:32}}>Define the habits everyone commits to. Invite friends after creating the challenge.</p>
    <div className="stack">
      <label className="label">Challenge name</label><input className="input" value={title} onChange={e=>setTitle(e.target.value)}/>
      <label className="label">Day 1 date</label><input className="input" type="date" value={start} onChange={e=>setStart(e.target.value)} style={{colorScheme:"dark"}}/>
      <label className="label">Daily habits</label>
      <div className="row"><input className="input" value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&add(input)} placeholder="e.g. Gym session"/><button className="btn btn-primary" onClick={()=>add(input)}><Plus size={18}/></button></div>
      <div className="row" style={{flexWrap:"wrap"}}>{suggestions.filter(s=>!tasks.includes(s)).map(s=><button className="pill" key={s} onClick={()=>add(s)}>+ {s}</button>)}</div>
      {tasks.map((t,i)=><div className="row card" style={{padding:"10px 12px"}} key={t}><span className="spacer">{t}</span><button style={{background:"none",border:0,color:"var(--dim)"}} onClick={()=>setTasks(tasks.filter((_,j)=>j!==i))}><X size={16}/></button></div>)}
      {error&&<div className="error">{error}</div>}
      <button className="btn btn-primary row" style={{justifyContent:"center",marginTop:10}} disabled={busy} onClick={create}>{busy?"Creating…":user?"Create challenge":"Sign in & create"} <ArrowRight size={18}/></button>
    </div>
  </div></main>
}
