'use strict';
// Public key only. The user's session is held in memory, never localStorage.
const project='https://xsjszyfqkvdwormvewnw.supabase.co';
const key='sb_publishable_3a4bA1AYKys72GXBS8ehZg_H2nkYgeH';
const q=(id)=>document.getElementById(id);
let auth=null,interval=null,requesting=false,last='';
const isDemo=new URLSearchParams(location.search).has('demo');
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit'});
const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
const statuses={watching:'WATCHING',in_position:'IN POSITION',cooldown:'COOLDOWN',stopped:'STOPPED'};
const reasons={retest_watch:'Retest on watch',opening_range_breakout:'Opening-range breakout',volume_below_threshold:'Volume below threshold',range_not_confirmed:'Opening range not confirmed',position_within_limits:'Position within limits',cooldown:'Entry cooldown',no_change:'No rule change',coach_review:'Coach review completed',sideways_chop:'Sideways market filter',compressed_volatility:'Volatility below threshold',blackout:'News blackout window',entry_blocked:'Entry blocked by risk rules',position_recorded:'Position recorded by Kiro'};
const api=(path,{method='GET',body,token}={})=>fetch(project+path,{method,mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000),headers:{apikey:key,...token?{Authorization:`Bearer ${token}`}:{},...body?{'Content-Type':'application/json'}:{}},...body?{body:JSON.stringify(body)}:{}});
function signedOut(message=''){
 clearInterval(interval); interval=null; auth=null;last='';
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
async function refresh(){
 if(requesting||!auth||document.hidden)return;const session=auth;
 if(Date.now()/1000>=session.until-20){signedOut('Session expired. Sign in again.');return;}
 requesting=true;
 try{
  const date=day.format(new Date()), order='occurred_at.desc,seq.desc,event_id.desc';
  const query=(bot,kind,limit)=>`/rest/v1/bot_events?select=event_id,kind,symbol,occurred_at,received_at,payload&order=${order}&bot_id=eq.${bot}&kind=${kind}&limit=${limit}`;
  const configs=[['kiro','Kiro',''],['antigravity','Antigravity','violet']];
  const load=async(path)=>{const r=await api(path,{token:session.token});if(r.status===401)throw new Error('session');if(!r.ok)throw new Error('feed');return await r.json();};
  const models=await Promise.all(configs.map(async([id,name,color],i)=>{
   const [snap,decisions,fills]=await Promise.all([load(query(id,'eq.snapshot',1)),load(query(id,'in.(signal,skip,risk,fill,coach)',100)),load(query(id,'eq.fill',100))]);
   const p=snap[0]?.payload, fresh=p&&Date.now()-Date.parse(snap[0].occurred_at)<180000, today=p?.session_date===date;
   const trades=fills.filter(r=>day.format(new Date(r.occurred_at))===date).map(r=>({time:clock.format(new Date(r.occurred_at)),symbol:r.symbol,side:r.payload.side,qty:r.payload.quantity,price:r.payload.price,pnl:r.payload.realized??undefined}));
   const events=decisions.filter(r=>day.format(new Date(r.occurred_at))===date).slice(0,25).map(mapRow).filter(Boolean);
   return {live:true,id,n:`0${i+1}`,name,tone:color,status:!p?'NO FEED':!fresh?'STALE':statuses[p.status],awaiting:!today,watch:p?.watchlist??[],positions:today?p.positions:[],realized:today?p.realized:undefined,unrealized:today?p.unrealized:undefined,trades,events};
  }));
  if(auth!==session)return;
  const digest=JSON.stringify(models);if(digest!==last){drawBoards(models);last=digest;}
  q('feed-status').textContent=models.every(x=>x.status==='NO FEED')?'Signed in. Waiting for both reporters.':'Private paper feed · ET · connected';
 }catch(e){
  if(auth!==session)return;
  if(e.message==='session'){signedOut('Session expired. Sign in again.');return;}
  q('boards').replaceChildren();last='';q('feed-status').textContent='Private feed unavailable. Retrying while this tab is open.';
 }finally{requesting=false;}
}
if(isDemo){
 q('mode-label').textContent='DEMO DATA';q('access').hidden=true;q('demo-access').hidden=false;q('demo-session').hidden=false;q('data-view').hidden=false;drawBoards(bots);
}else{
 q('signin').addEventListener('submit',async(e)=>{
  e.preventDefault();const button=e.currentTarget.querySelector('button[type=submit]');button.disabled=true;q('access-status').textContent='Signing in…';
  try{
   const r=await api('/auth/v1/token?grant_type=password',{method:'POST',body:{email:q('login-email').value.trim(),password:q('login-password').value}});
   if(!r.ok)throw new Error(r.status===400||r.status===401?'credentials':'network');
   const a=await r.json(); if(typeof a.access_token!=='string'||!Number.isFinite(a.expires_in))throw new Error('network');
   auth={token:a.access_token,until:Date.now()/1000+a.expires_in,email:q('login-email').value.trim(),uid:a.user?.id};q('login-password').value='';
   q('access').hidden=true;q('live-access').hidden=false;q('data-view').hidden=false;if(q('account'))q('account').hidden=false;
   q('feed-status').textContent='Loading private feed…';await refresh();if(auth)interval=setInterval(refresh,45000);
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
