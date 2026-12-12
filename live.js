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
 clearInterval(interval); interval=null; auth=null;last='';latestDate='';fetchGeneration++;archive={kiro:[],antigravity:[],partial:false};archiveKey='';archiveAt=0;seenDecisions.clear();lastPnl.clear();closeFlags.clear();shownModels=[];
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
const botIds=['kiro','antigravity'];
const labelsOff=['TEST 1','TEST 2'],labelsOn=['Kiro','Antigravity'];
let revealed=false,shownModels=[],archive={kiro:[],antigravity:[],partial:false},archiveKey='',archiveAt=0;
const seenDecisions=new Map(),lastPnl=new Map(),closeFlags=new Map();
const marketClosedDates=new Set('2026-01-01 2026-01-19 2026-02-16 2026-04-03 2026-05-25 2026-06-19 2026-07-03 2026-09-07 2026-11-26 2026-12-25 2027-01-01 2027-01-18 2027-02-15 2027-03-26 2027-05-31 2027-06-18 2027-07-05 2027-09-06 2027-11-25 2027-12-24'.split(' '));
const earlyMarket=new Set(['2026-11-27','2026-12-24','2027-11-26']);
const names=()=>revealed?labelsOn:labelsOff;
function getMarket(now=new Date()){
 const iso=day.format(now), weekday=new Date(iso+'T12:00:00Z').getUTCDay(), c=clock.format(now).split(':').map(Number), mins=c[0]*60+c[1], close=earlyMarket.has(iso)?780:960;
 if(!['2026','2027'].includes(iso.slice(0,4)))return {open:false,after:false,label:'Market schedule unavailable'};
 if(!weekday||weekday===6||marketClosedDates.has(iso))return {open:false,after:false,label:'Market scheduled closed'};
 if(mins<570)return {open:false,after:false,label:'Pre-market · 9:30 ET open'};
 if(mins>=close)return {open:false,after:true,label:'Market scheduled closed'};
 return {open:true,after:false,label:earlyMarket.has(iso)?'Market scheduled open · 1 ET close':'Market scheduled open'};
}
function marketPills(){const m=getMarket();q('market-status').textContent=isDemo?'Demo · simulated session':m.label;q('market-status').classList.toggle('market-open',m.open&&!isDemo);q('refresh-status').hidden=!auth||isDemo;q('refresh-status').textContent=m.open?'AUTO-REFRESH · 45 SEC':'AUTO-REFRESH · 90 SEC';return m;}
function confetti(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const colors=['#5ff1bc','#7bdbff','#d1a7ff','#ffdc92'];for(let i=0;i<30;i++){const x=el('i','confetti');x.setAttribute('aria-hidden','true');x.style.setProperty('--x',`${3+(i*37)%94}%`);x.style.setProperty('--c',colors[i%colors.length]);x.style.setProperty('--d',`${i%8*26}ms`);document.body.append(x);setTimeout(()=>x.remove(),1600);}}
const roundMoney=(x)=>Math.round((x+Math.sign(x)*Number.EPSILON)*100)/100;
const svgNS='http://www.w3.org/2000/svg';
function svgNode(tag,attrs={},text){const e=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text!==undefined)e.textContent=text;return e;}
function renderArena(){
 const ns=names(),stats=q('match-score'),leader=q('match-leader'),chart=q('curve'),note=q('curve-note');
 const groups=botIds.map(x=>archive[x]);const any=groups.some(g=>g.length);stats.replaceChildren();chart.replaceChildren();
 const wins=groups.map(g=>g.filter(x=>x.pnl>0).length), finals=groups.map(g=>roundMoney(g.reduce((s,r)=>s+r.pnl,0)));
 groups.forEach((g,i)=>{const item=el('section');item.append(el('div','match-bot',ns[i]),el('strong','match-value',g.length?`${wins[i]} green / ${g.length} days`:'No closed sessions'),el('p','score-note',g.length?`${signed(finals[i])} cumulative`:'Awaiting archived data'));stats.append(item);});
 leader.textContent=!any?'No recorded closed sessions yet.':groups.some(g=>g.length===0)?'Only one test has closed-session data.':wins[0]===wins[1]?'Green-day tally tied.':`${ns[wins[0]>wins[1]?0:1]} leads on green days.`;
 const dateList=[...new Set(groups.flat().map(x=>x.date))].sort();
 note.textContent=archive.partial?'Recent reported history only. The all-time result is incomplete.':'Closed sessions with reported snapshots only. Missing days are not counted as wins or losses.';
 if(!any){chart.append(el('p','','The equity curve appears after a session is archived.'));return;}
 const vals=[],series=groups.map(g=>{const map=new Map(g.map(x=>[x.date,x.pnl]));let sum=0;const pts=[];dateList.forEach((d,i)=>{if(!map.has(d))return;sum=roundMoney(sum+map.get(d));pts.push([i,sum,d]);vals.push(sum);});return pts;});
 const min=Math.min(0,...vals),max=Math.max(0,...vals),range=max-min||1;
 const width=420,height=184,left=62,right=405,top=14,bottom=143;
 const xx=(i)=>dateList.length===1?(left+right)/2:left+i*(right-left)/(dateList.length-1);
 const yy=(v)=>bottom-(v-min)*(bottom-top)/range;
 const svg=svgNode('svg',{viewBox:`0 0 ${width} ${height}`,role:'img','aria-label':`Cumulative reported realized P&L: ${ns[0]} ${groups[0].length?signed(finals[0]):'no data'}, ${ns[1]} ${groups[1].length?signed(finals[1]):'no data'}`});
 for(const v of [...new Set([min,0,max])]){const y=yy(v);svg.append(svgNode('line',{x1:left,x2:right,y1:y,y2:y,class:v===0?'curve-zero':'curve-grid'}),svgNode('text',{x:left-4,y:y+3,'text-anchor':'end'},signed(v)));}
 series.forEach((pts,i)=>{if(!pts.length)return;const suffix=i?'b':'a';svg.append(svgNode('polyline',{points:pts.map(([x,y])=>`${xx(x)},${yy(y)}`).join(' '),class:`curve-line-${suffix}`}));const dots=pts.length>60?pts.slice(-1):pts;dots.forEach(([x,y,d])=>{const dot=svgNode('circle',{cx:xx(x),cy:yy(y),r:3.6,class:`curve-dot-${suffix}`});dot.append(svgNode('title',{},`${ns[i]} · ${d}: ${signed(y)}`));svg.append(dot);});});
 svg.append(svgNode('text',{x:xx(0),y:166,'text-anchor':dateList.length===1?'middle':'start'},dateList[0].slice(5)));
 if(dateList.length>1)svg.append(svgNode('text',{x:xx(dateList.length-1),y:166,'text-anchor':'end'},dateList.at(-1).slice(5)));
 chart.append(svg);
}
function paint(models){shownModels=models;drawBoards(models.map((x,i)=>({...x,label:names()[i]})));q('jump-kiro').textContent=names()[0];q('jump-antigravity').textContent=names()[1];}
q('reveal-names').addEventListener('click',()=>{revealed=!revealed;q('reveal-names').setAttribute('aria-pressed',String(revealed));q('reveal-names').textContent=revealed?'Hide names':'Reveal names';renderArena();paint(shownModels.map(x=>({...x,tick:false,events:x.events.map(e=>e.slice(0,7))})));});
q('demo-confetti').addEventListener('click',confetti);
q('demo-live').addEventListener('click',()=>{
 if(!isDemo||!shownModels.length)return;
 const next=shownModels.map((b,i)=>i?b:{...b,tick:true,status:'DEMO LIVE',note:'Simulated update, not part of this archived day',unrealized:(b.unrealized??0)+0.25,events:[['11:04','Signal','QQQ volume check passed','Fictional live event preview.',null,null,null,true],...b.events.filter(e=>e[2]!=='QQQ volume check passed')]});
 paint(next);document.querySelector('#kiro').scrollIntoView({block:'start'});
});
async function loadArchive(load,cols,today){
 const keyStart=etBoundary(today);const byBot={kiro:[],antigravity:[],partial:false};
 await Promise.all(botIds.map(async id=>{const days=new Map(),limit=1000,maxPages=12;
  for(let page=0;page<maxPages;page++){
   const rows=await load(`/rest/v1/bot_events?${cols}&kind=eq.snapshot&bot_id=eq.${id}&occurred_at=lt.${encodeURIComponent(keyStart)}&limit=${limit}&offset=${limit*page}`);
   for(const r of rows){const iso=r.payload.session_date;if(!/^\d{4}-\d\d-\d\d$/.test(iso)||iso>=today||days.has(iso)||!Number.isFinite(r.payload.realized))continue;days.set(iso,r.payload.realized);}
   if(rows.length<limit)break;if(page===maxPages-1)byBot.partial=true;
  }
  byBot[id]=[...days].sort(([a],[b])=>a.localeCompare(b)).map(([date,pnl])=>({date,pnl}));
 }));return byBot;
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
 showDateText(`${prettyDate.format(new Date(selectedDate+'T12:00:00Z'))} · Fictional sessions only`);paint(items);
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
 const today=day.format(new Date()),m=marketPills();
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
   const events=decisions.slice(0,150).map(r=>{const e=mapRow(r);if(e)e[6]=r.event_id;return e;}).filter(Boolean);
   const description=!seen?'No telemetry was recorded for this date.':`${date<today?'Final reported':'Latest reported'} snapshot${p?' · '+clock.format(new Date(snap[0].occurred_at))+' ET':': unavailable'}.`+(decisions.length>150?' Showing newest 150 decisions.':'');
   return {live:true,id,n:`0${i+1}`,name,tone:color,finalCandidate:!!p&&(p.status==='stopped'||fresh),snapshotOpen:p?p.positions.length>0:null,status:!seen?'NO DATA':date<today?'ARCHIVED':!p?'NO SNAPSHOT':!fresh?'STALE':statuses[p.status],awaiting:!seen||!p,incomplete:fills.length===1000,note:description,watch:p?.watchlist??[],positions:p?.positions??[],realized:p?.realized,unrealized:p?.unrealized,trades,events};
  }))]);
  if(auth!==session||fetchGeneration!==generation)return;
  if(latestRows[0])latestDate=day.format(new Date(latestRows[0].occurred_at));
  const digest=JSON.stringify([m.open,m.after,models]);if(digest!==last){
   const animate=m.open&&date===today;
   const painted=models.map(x=>{const viewKey=x.id+':'+date,previous=seenDecisions.get(viewKey),price=x.realized===undefined?null:x.realized+(x.unrealized??0),known=lastPnl.get(viewKey);
    seenDecisions.set(viewKey,new Set(x.events.map(e=>e[6])));lastPnl.set(viewKey,price);
    const closed=m.after&&date===today&&x.snapshotOpen===false&&x.finalCandidate&&Number.isFinite(x.realized)&&x.realized>0;
    if(closed&&closeFlags.get(viewKey)===false)confetti();if(!closeFlags.has(viewKey)||closed)closeFlags.set(viewKey,closed);
    return {...x,tick:animate&&price!==null&&known!==null&&known!==undefined&&known!==price,events:x.events.map(e=>[...e,animate&&!!previous&&!previous.has(e[6])])};
   });paint(painted);last=digest;
  }
  if(archiveKey!==today||(!m.open&&Date.now()-archiveAt>15*60000)){
   archiveKey=today;archiveAt=Date.now();loadArchive(load,cols,today).then(records=>{if(auth===session){archive=records;renderArena();}}).catch(()=>{if(auth===session){archiveKey='';q('curve-note').textContent='Could not load closed-session history. Retrying.';}});
  }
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
 archive={kiro:[{date:'2026-12-08',pnl:5.24},{date:'2026-12-09',pnl:-2.62},{date:'2026-12-10',pnl:4.75}],antigravity:[{date:'2026-12-08',pnl:-6.27},{date:'2026-12-09',pnl:6.02},{date:'2026-12-10',pnl:-4.5}],partial:false};q('demo-actions').hidden=false;renderArena();q('mode-label').textContent='DEMO DATA';q('access').hidden=true;q('demo-access').hidden=false;q('data-view').hidden=false;dates.min=demoDays.at(-1);dates.max=demoDays[0];setDate(demoDays[0]);
}else{
 q('signin').addEventListener('submit',async(e)=>{
  e.preventDefault();const button=e.currentTarget.querySelector('button[type=submit]');button.disabled=true;q('access-status').textContent='Signing in…';
  try{
   const r=await api('/auth/v1/token?grant_type=password',{method:'POST',body:{email:q('login-email').value.trim(),password:q('login-password').value}});
   if(!r.ok)throw new Error(r.status===400||r.status===401?'credentials':'network');
   const a=await r.json(); if(typeof a.access_token!=='string'||!Number.isFinite(a.expires_in))throw new Error('network');
   auth={token:a.access_token,until:Date.now()/1000+a.expires_in,email:q('login-email').value.trim(),uid:a.user?.id};q('login-password').value='';
   q('access').hidden=true;q('live-access').hidden=false;q('data-view').hidden=false;if(q('account'))q('account').hidden=false;
   q('feed-status').textContent='Loading private feed…';renderArena();dates.max=day.format(new Date());setDate(dates.max);if(auth){let lastPoll=Date.now();interval=setInterval(()=>{const status=marketPills();if(Date.now()-lastPoll>=(status.open?44500:89500)){lastPoll=Date.now();refresh();}},45000);}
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

marketPills();setInterval(marketPills,15000);
