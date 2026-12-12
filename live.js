'use strict';
// Public key only. The user's session is held in memory, never localStorage.
const project='https://xsjszyfqkvdwormvewnw.supabase.co';
const key='sb_publishable_3a4bA1AYKys72GXBS8ehZg_H2nkYgeH';
const q=(id)=>document.getElementById(id);
let auth=null,interval=null,requesting=null,last='';
const isDemo=new URLSearchParams(location.search).has('demo');
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit'});
const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
const statuses={watching:'WATCHING',in_position:'IN POSITION',cooldown:'COOLDOWN',stopped:'STOPPED'};
const reasons={retest_watch:'Retest on watch',opening_range_breakout:'Opening-range breakout',volume_below_threshold:'Volume below threshold',range_not_confirmed:'Opening range not confirmed',position_within_limits:'Position within limits',cooldown:'Entry cooldown',no_change:'No rule change',coach_review:'Coach review completed',sideways_chop:'Sideways market filter',compressed_volatility:'Volatility below threshold',blackout:'News blackout window',entry_blocked:'Entry blocked by risk rules',position_recorded:'Position recorded by Kiro'};
const api=(path,{method='GET',body,token}={})=>fetch(project+path,{method,mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000),headers:{apikey:key,...token?{Authorization:`Bearer ${token}`}:{},...body?{'Content-Type':'application/json'}:{}},...body?{body:JSON.stringify(body)}:{}});
function signedOut(message=''){
 clearInterval(interval); interval=null; auth=null;last='';latestDate='';fetchGeneration++;
 q('access').hidden=false;q('live-access').hidden=true;q('data-view').hidden=true;
 if(q('account')){q('account').hidden=true;q('account').open=false;q('change-password').reset();q('password-status').textContent='';}
 q('boards').replaceChildren();q('access-status').textContent=message;
}
function mapRow(r){
 const p=r.payload,s=r.symbol,t=clock.format(new Date(r.occurred_at));
 const k={signal:'Signal',skip:'Skip',risk:'Risk',fill:'Trade',coach:'Coach'}[r.kind];
 if(r.kind==='fill')return [t,k,`${p.side.toUpperCase()} ${p.quantity} ${s}`,`Reported paper trade at ${usd.format(p.price)} per share.`,'manage',s];
 const label=reasons[p.reason_code];if(!label||!k)return null;
 return [t,k,label,s?`Reported by the bot for ${s}.`:'Reported by the bot.',p.phase,s,p.reason_code==='cooldown'?'Cooldown':undefined];
}
const dates=q('run-date'),demoDays=['2026-12-10','2026-12-09','2026-12-08'];
let selectedDate='',latestDate='',fetchGeneration=0;
const prettyDate=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',weekday:'short',month:'short',day:'numeric',year:'numeric'});
function shiftDate(iso,n){const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
// Exchange-day offsets must follow New York DST, not the viewer's device.
function etBoundary(iso){
 const tz=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',timeZoneName:'longOffset'});
 const reference=new Date(iso+'T00:00:00Z');let t=reference;
 for(let i=0;i<3;i++){const zone=tz.formatToParts(t).find(x=>x.type==='timeZoneName').value;t=new Date(iso+'T00:00:00'+zone.replace('GMT',''));}
 return t.toISOString();
}
function showDateText(s){q('date-summary').textContent=s;}
function renderDemo(){
 const offset=demoDays.indexOf(selectedDate);
 const items=bots.map((b,i)=>{
  if(offset===0)return {...b, status:'DEMO CLOSED', positions:[], note:'Fictional archived session',trades:b.trades.filter(t=>Number.isFinite(t.pnl))};
  const pnl=offset===1?(i===0?-3.78:10.32):(i===0?6.41:-2.07), second=offset===1?(i===0?1.16:-4.30):(i===0?-1.17:-4.20);
  return {...b, status:'DEMO CLOSED', positions:[], note:'Fictional archived session',
   events:[['15:58','Trade','AMZN paper close','Fictional closing result.'],['13:16','Skip','QQQ signal skipped','Example volume filter blocked entry.'],['10:05','Signal','AMZN retest on watch','Example range retest.']],
   trades:[{time:'15:58',symbol:'AMZN',side:'Sell',qty:1,price:181.10,pnl},{time:'11:39',symbol:'QQQ',side:'Sell',qty:1,price:487.48,pnl:second}]};
 });
 showDateText(`${prettyDate.format(new Date(selectedDate+'T12:00:00Z'))} · Fictional sessions only`);drawBoards(items);
}
function setDate(iso){
 if(!/^\d{4}-\d\d-\d\d$/.test(iso))return;
 if(!Number.isFinite(Date.parse(iso+'T12:00:00Z'))||iso<'2000-01-01'){dates.value=selectedDate;return;}
 if(isDemo&&!demoDays.includes(iso)){dates.value=selectedDate;return;}
 const today=day.format(new Date());if(!isDemo&&iso>today){dates.value=selectedDate;return;}
 selectedDate=iso;dates.value=iso;fetchGeneration++;last='';
 q('prior-date').disabled=isDemo&&iso===demoDays.at(-1);
 q('next-date').disabled=iso===(isDemo?demoDays[0]:today);
 q('latest-date').hidden=isDemo||!latestDate||latestDate===iso;
 if(isDemo){renderDemo();return;}
 q('boards').replaceChildren();showDateText('Loading this session…');refresh();
}
function stepDate(n){if(isDemo){const i=demoDays.indexOf(selectedDate)-n;if(demoDays[i])setDate(demoDays[i]);}else setDate(shiftDate(selectedDate,n));}
q('prior-date').addEventListener('click',()=>stepDate(-1));q('next-date').addEventListener('click',()=>stepDate(1));
q('latest-date').addEventListener('click',()=>setDate(latestDate));dates.addEventListener('change',()=>setDate(dates.value));
async function refresh(){
 if(!auth||document.hidden||!selectedDate)return;const session=auth, date=selectedDate, generation=fetchGeneration;
 if(Date.now()/1000>=session.until-20){signedOut('Session expired. Sign in again.');return;}
 if(requesting===generation)return;requesting=generation;
 const today=day.format(new Date());
 const load=async(path)=>{const r=await api(path,{token:session.token});if(r.status===401)throw new Error('session');if(!r.ok)throw new Error('feed');return await r.json();};
 const cols='select=event_id,kind,symbol,occurred_at,received_at,payload&order=occurred_at.desc,seq.desc,event_id.desc';
 const bounds=`&occurred_at=gte.${encodeURIComponent(etBoundary(date))}&occurred_at=lt.${encodeURIComponent(etBoundary(shiftDate(date,1)))}`;
 try{
  const latestRequest=load(`/rest/v1/bot_events?${cols}&limit=1`);
  const configs=[['kiro','Kiro',''],['antigravity','Antigravity','violet']];
  const [latestRows,models]=await Promise.all([latestRequest,Promise.all(configs.map(async([id,name,color],i)=>{
   const base=`/rest/v1/bot_events?${cols}${bounds}&bot_id=eq.${id}`;
   const [snap,decisions,fills]=await Promise.all([load(base+'&kind=eq.snapshot&limit=1'),load(base+'&kind=in.(signal,skip,risk,fill,coach)&limit=151'),load(base+'&kind=eq.fill&limit=1000')]);
   const p=snap[0]?.payload, seen=!!p||!!decisions.length||!!fills.length;
   const fresh=p&&Date.now()-Date.parse(snap[0].occurred_at)<180000;
   const trades=fills.map(r=>({time:clock.format(new Date(r.occurred_at)),symbol:r.symbol,side:r.payload.side,qty:r.payload.quantity,price:r.payload.price,pnl:r.payload.realized??undefined}));
   const events=decisions.slice(0,150).map(mapRow).filter(Boolean);
   const description=!seen?'No telemetry was recorded for this date.':`${date<today?'Final reported':'Latest reported'} snapshot${p?' · '+clock.format(new Date(snap[0].occurred_at))+' ET':': unavailable'}.`+(decisions.length>150?' Showing newest 150 decisions.':'');
   return {live:true,id,n:`0${i+1}`,name,tone:color,status:!seen?'NO DATA':date<today?'ARCHIVED':!p?'NO SNAPSHOT':!fresh?'STALE':statuses[p.status],awaiting:!seen||!p,incomplete:fills.length===1000,note:description,watch:p?.watchlist??[],positions:p?.positions??[],realized:p?.realized,unrealized:p?.unrealized,trades,events};
  }))]);
  if(auth!==session||fetchGeneration!==generation)return;
  if(latestRows[0])latestDate=day.format(new Date(latestRows[0].occurred_at));
  const digest=JSON.stringify(models);if(digest!==last){drawBoards(models);last=digest;}
  q('latest-date').hidden=!latestDate||latestDate===selectedDate;
  const dateLabel=prettyDate.format(new Date(date+'T12:00:00Z'));
  showDateText(`${dateLabel} · ${date===today?'Current session':'Archived view'}`);
  q('feed-status').textContent=models.every(x=>x.status==='NO DATA')?'Signed in. No bot data for this date.':'Private paper feed · ET';
 }catch(e){
  if(auth!==session||fetchGeneration!==generation)return;
  if(e.message==='session'){signedOut('Session expired. Sign in again.');return;}
  q('boards').replaceChildren();last='';q('feed-status').textContent='Private feed unavailable. Retrying while this tab is open.';
  showDateText('Could not load this session.');
 }finally{if(requesting===generation)requesting=null;}
}
if(isDemo){
 q('mode-label').textContent='DEMO DATA';q('access').hidden=true;q('demo-access').hidden=false;q('data-view').hidden=false;dates.min=demoDays.at(-1);dates.max=demoDays[0];setDate(demoDays[0]);
}else{
 q('signin').addEventListener('submit',async(e)=>{
  e.preventDefault();const button=e.currentTarget.querySelector('button[type=submit]');button.disabled=true;q('access-status').textContent='Signing in…';
  try{
   const r=await api('/auth/v1/token?grant_type=password',{method:'POST',body:{email:q('login-email').value.trim(),password:q('login-password').value}});
   if(!r.ok)throw new Error(r.status===400||r.status===401?'credentials':'network');
   const a=await r.json(); if(typeof a.access_token!=='string'||!Number.isFinite(a.expires_in))throw new Error('network');
   auth={token:a.access_token,until:Date.now()/1000+a.expires_in,email:q('login-email').value.trim(),uid:a.user?.id};q('login-password').value='';
   q('access').hidden=true;q('live-access').hidden=false;q('data-view').hidden=false;if(q('account'))q('account').hidden=false;
   q('feed-status').textContent='Loading private feed…';dates.max=day.format(new Date());setDate(dates.max);if(auth)interval=setInterval(refresh,45000);
  }catch(err){q('access-status').textContent=err.message==='credentials'?'Sign-in failed. Check your email and viewer password.':'Could not reach the private feed. Try again.';}
  finally{button.disabled=false;}
 });
 q('change-password')?.addEventListener('submit',async(e)=>{
  e.preventDefault();if(!auth)return;
  const session=auth,button=e.currentTarget.querySelector('button'),status=q('password-status');
  const next=q('new-password').value,current=q('current-password').value;
  if(next!==q('confirm-password').value){status.textContent='The new passwords do not match.';return;}
  if(next.length<8||new TextEncoder().encode(next).length>72){status.textContent='Use at least 8 characters and no more than 72 bytes.';return;}
  if(next===current){status.textContent='Choose a different password.';return;}
  button.disabled=true;q('sign-out').disabled=true;status.textContent='Checking your current password…';
  let fresh;
  try{
   const verify=await api('/auth/v1/token?grant_type=password',{method:'POST',body:{email:session.email,password:current}});
   if(verify.status===400||verify.status===401){status.textContent='Your current password did not match.';return;}
   if(!verify.ok)throw new Error('auth');
   fresh=await verify.json();if(!session.uid||fresh.user?.id!==session.uid||typeof fresh.access_token!=='string')throw new Error('auth');
   if(auth!==session)return;
   const changed=await api('/auth/v1/user',{method:'PUT',token:fresh.access_token,body:{password:next}});
   if(changed.status===422||changed.status===400){status.textContent='This password was not accepted. Try a longer password you have not used before.';return;}
   if(!changed.ok)throw new Error('auth');
   signedOut('Password changed. Sign in again with your new password.');
  }catch{status.textContent='Could not confirm the change. Try signing in with the new password before retrying.';}
  finally{
   q('change-password').reset();button.disabled=false;q('sign-out').disabled=false;
   if(typeof fresh?.access_token==='string')api('/auth/v1/logout?scope=local',{method:'POST',token:fresh.access_token}).catch(()=>{});
   if(!auth)api('/auth/v1/logout?scope=local',{method:'POST',token:session.token}).catch(()=>{});
  }
 });
 q('sign-out').addEventListener('click',()=>{const old=auth;signedOut('Signed out.');if(old)api('/auth/v1/logout?scope=local',{method:'POST',token:old.token}).catch(()=>{});});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
 window.addEventListener('pagehide',()=>signedOut());
}
