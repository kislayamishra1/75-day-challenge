"use client";

import { useEffect,useMemo,useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Challenge,Task,Member,Checkin } from "@/lib/types";
import { Check,Copy,Flame,Users,ChevronLeft,ChevronRight } from "lucide-react";

const parse=(s:string)=>new Date(s+"T00:00:00");
const fmt=(d:Date)=>{const x=new Date(d);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`};
const add=(d:Date,n:number)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const diff=(a:string,b:string)=>Math.round((parse(b).getTime()-parse(a).getTime())/86400000)+1;
const today=()=>fmt(new Date());

export default function ChallengeDashboard({challengeId}:{challengeId:string}) {
  const supabase=createClient();
  const [challenge,setChallenge]=useState<Challenge|null>(null);
  const [tasks,setTasks]=useState<Task[]>([]);
  const [members,setMembers]=useState<Member[]>([]);
  const [checkins,setCheckins]=useState<Checkin[]>([]);
  const [user,setUser]=useState<any>(null);
  const [selected,setSelected]=useState(today());
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");

  const load=async()=>{
    const {data:{user}}=await supabase.auth.getUser(); setUser(user);
    const [{data:c,error:e},{data:t},{data:m},{data:k}]=await Promise.all([
      supabase.from("challenges").select("*").eq("id",challengeId).single(),
      supabase.from("tasks").select("*").eq("challenge_id",challengeId).order("position"),
      supabase.from("challenge_members").select("user_id,display_name").eq("challenge_id",challengeId),
      supabase.from("checkins").select("user_id,task_id,checkin_date,completed").eq("challenge_id",challengeId)
    ]);
    if(e){setError(e.message);setLoading(false);return}
    setChallenge(c);setTasks(t||[]);setMembers(m||[]);setCheckins(k||[]);setLoading(false);
  };
  useEffect(()=>{load()},[challengeId]);

  const currentDay=challenge?Math.min(challenge.duration_days,Math.max(1,diff(challenge.start_date,today()))):1;
  const selectedDay=challenge?diff(challenge.start_date,selected):1;
  const mine=checkins.filter(c=>c.user_id===user?.id);
  const isMember=members.some(m=>m.user_id===user?.id);

  const join=async()=>{
    if(!user){location.href="/";return}
    const name=prompt("Choose your display name:",user.email?.split("@")[0]||"Member");
    if(!name)return;
    const {error}=await supabase.from("challenge_members").insert({challenge_id:challengeId,user_id:user.id,display_name:name.trim()});
    if(error)setError(error.message);else load();
  };

  const toggle=async(taskId:string)=>{
    if(!user||!isMember||selectedDay>currentDay)return;
    const existing=mine.find(c=>c.task_id===taskId&&c.checkin_date===selected);
    const completed=!existing?.completed;
    setCheckins(prev=>{
      const rest=prev.filter(c=>!(c.user_id===user.id&&c.task_id===taskId&&c.checkin_date===selected));
      return [...rest,{user_id:user.id,task_id:taskId,checkin_date:selected,completed}];
    });
    const {error}=await supabase.from("checkins").upsert({
      challenge_id:challengeId,user_id:user.id,task_id:taskId,checkin_date:selected,completed
    },{onConflict:"user_id,task_id,checkin_date"});
    if(error){setError(error.message);load()}
  };

  const statsFor=(uid:string)=>{
    let done=0,streak=0; const full:boolean[]=[];
    for(let d=1;d<=currentDay;d++){
      const date=fmt(add(parse(challenge!.start_date),d-1));
      const n=checkins.filter(c=>c.user_id===uid&&c.checkin_date===date&&c.completed).length;
      done+=n; full.push(tasks.length>0&&n===tasks.length);
    }
    let i=full.length-1;if(i>=0&&!full[i])i--;
    while(i>=0&&full[i]){streak++;i--}
    return {streak,pct:tasks.length?Math.round(done/(tasks.length*currentDay)*100):0};
  };
  const myStats=challenge&&user?statsFor(user.id):{streak:0,pct:0};
  const leaderboard=challenge?members.map(m=>({...m,...statsFor(m.user_id)})).sort((a,b)=>b.streak-a.streak||b.pct-a.pct):[];

  if(loading)return <main className="shell"><div className="container muted">Loading challenge…</div></main>;
  if(error&&!challenge)return <main className="shell"><div className="container error">{error}</div></main>;
  if(!challenge)return null;

  return <main className="shell"><div className="container">
    <header className="header"><div><div className="eyebrow">{challenge.title}</div><h1 style={{fontSize:36,margin:"6px 0"}}>Day {currentDay} <span className="muted" style={{fontSize:17,fontWeight:400}}>/ {challenge.duration_days}</span></h1></div>
      <button className="btn btn-secondary row" onClick={()=>navigator.clipboard.writeText(location.href)}><Copy size={16}/> Invite</button>
    </header>
    {!isMember&&<div className="card row" style={{marginBottom:20}}><span className="spacer">Join this challenge to track your habits.</span><button className="btn btn-primary" onClick={join}>Join challenge</button></div>}
    <div className="progress"><div style={{width:`${currentDay/challenge.duration_days*100}%`}}/></div>
    <div className="grid3" style={{marginBottom:28}}>
      <div className="stat"><div className="stat-label row"><Flame size={15}/> Streak</div><div className="stat-value">{myStats.streak}d</div></div>
      <div className="stat"><div className="stat-label">Completion</div><div className="stat-value">{myStats.pct}%</div></div>
      <div className="stat"><div className="stat-label">Days left</div><div className="stat-value">{challenge.duration_days-currentDay}</div></div>
    </div>
    <section className="card" style={{marginBottom:28}}>
      <div className="row" style={{justifyContent:"space-between",marginBottom:16}}>
        <button className="btn btn-secondary" disabled={selectedDay<=1} onClick={()=>setSelected(fmt(add(parse(selected),-1)))}><ChevronLeft size={17}/></button>
        <div style={{textAlign:"center"}}><strong>{selected===today()?"Today":parse(selected).toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"})}</strong><div className="muted" style={{fontSize:12}}>Day {selectedDay}</div></div>
        <button className="btn btn-secondary" disabled={selectedDay>=currentDay} onClick={()=>setSelected(fmt(add(parse(selected),1)))}><ChevronRight size={17}/></button>
      </div>
      <div className="stack">{tasks.map(t=>{const done=mine.some(c=>c.task_id===t.id&&c.checkin_date===selected&&c.completed);return <button key={t.id} className={`task ${done?"done":""}`} disabled={!isMember||selectedDay>currentDay} onClick={()=>toggle(t.id)}><span className="check">{done&&<Check size={13}/>}</span>{t.label}</button>})}</div>
    </section>
    <section style={{marginBottom:30}}><div className="label" style={{marginBottom:12}}>Your {challenge.duration_days} days</div><div className="days">{Array.from({length:challenge.duration_days},(_,i)=>i+1).map(d=>{
      const date=fmt(add(parse(challenge.start_date),d-1));const n=mine.filter(c=>c.checkin_date===date&&c.completed).length;const future=d>currentDay;
      const cls=future?"future":n===tasks.length&&tasks.length?"full":n>0?"partial":d<currentDay?"missed":"";
      return <button aria-label={`Day ${d}`} title={`Day ${d} · ${date}`} key={d} disabled={future} onClick={()=>setSelected(date)} className={`day ${cls} ${date===today()?"today":""}`}/>
    })}</div></section>
    <section><div className="label row" style={{marginBottom:10}}><Users size={14}/> Group standing</div>{leaderboard.map((m,i)=><div className={`leader-row ${m.user_id===user?.id?"me":""}`} key={m.user_id}><span className="muted">{i+1}</span><span className="spacer">{m.display_name}</span><span style={{color:"var(--amber)"}} className="row"><Flame size={13}/>{m.streak}</span><span className="muted" style={{width:44,textAlign:"right"}}>{m.pct}%</span></div>)}</section>
    {error&&<p className="error">{error}</p>}
  </div></main>
}
