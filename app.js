'use strict';
// Fictional fixtures only. This app does not connect to a network API.
const bots = [
 {id:'kiro',n:'01',name:'Kiro',status:'WATCHING',watch:['QQQ','AMZN'],
  events:[['10:42','Signal','QQQ retest on watch','Holding above the opening range. Waiting for buyers to confirm.','scan','QQQ'],['10:39','Skip','AMZN entry skipped','Volume was below the example threshold. The bot paused AMZN entries for this setup; no order was sent.','check','AMZN','Cooldown'],['10:35','Fill','AMZN paper exit','Target reached. Closed the last share at $182.15.','manage','AMZN'],['10:30','Coach','QQQ follow-through noted','The breakout held its retest in this example. No rule changes.','check','QQQ']],
  positions:[{symbol:'QQQ',shares:1,entry:486.50,mark:488.75}],
  trades:[{time:'10:35',symbol:'AMZN',side:'Sell',qty:1,price:182.15,pnl:4.75},{time:'10:07',symbol:'QQQ',side:'Buy',qty:1,price:486.50},{time:'09:58',symbol:'AMZN',side:'Buy',qty:1,price:177.40}]},
 {id:'antigravity',n:'02',name:'Antigravity',tone:'violet',status:'IN POSITION',watch:['QQQ','AMZN'],
  events:[['10:42','Risk','QQQ position within limits','1 paper share remains open. Current mark: $488.75.','manage','QQQ'],['10:36','Skip','AMZN breakout skipped','Price fell back below the opening range before confirmation.','check','AMZN'],['10:25','Fill','QQQ partial exit','Closed one share at $487.25. One share remains open.','manage','QQQ'],['10:14','Coach','No risk change','Trade is within the example size limit. Keep the existing plan.','check','QQQ']],
  positions:[{symbol:'QQQ',shares:1,entry:491.75,mark:488.75}],
  trades:[{time:'10:25',symbol:'QQQ',side:'Sell',qty:1,price:487.25,pnl:-4.50},{time:'10:02',symbol:'QQQ',side:'Buy',qty:2,price:491.75}]}
];
const usd = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const signed = (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${usd.format(Math.abs(n))}`;
const tone = (n) => n > 0 ? 'up' : n < 0 ? 'down' : '';
const el = (tag, cls, text) => {
 const node = document.createElement(tag);
 if (cls) node.className = cls;
 if (text !== undefined) node.textContent = text;
 return node;
};
function metric(name,value,cls){const d=el('div','metric');d.append(el('dt','',name),el('dd',cls,value));return d;}
function listOf(name, rows, empty){const ul=el('ul',name);if(!rows.length) return el('p','empty',empty);ul.append(...rows);return ul;}
function event([time,kind,title,detail],i,show){
 const row=el('li','event'), stamp=el('time','',time), body=el('div');stamp.dateTime=time;
 const line=el('button','event-show');line.type='button';line.setAttribute('aria-label',`Show ${time} ${kind.toLowerCase()} on the decision map: ${title}`);line.append(el('span',`event-type ${kind.toLowerCase()}-type`,kind.toUpperCase()),el('strong','',title),el('span','event-arrow','↗'));line.addEventListener('click',()=>show(i,true,true));body.append(line,el('p','',detail));row.append(stamp,body);return row;
}
function position({symbol,shares,entry,mark}){
 const row=el('li','position'),left=el('div'),right=el('span'),pnl=mark===null?null:(mark-entry)*shares;
 left.append(el('strong','',`${symbol} · ${shares} ${shares===1?'share':'shares'}`),el('small','',`${usd.format(entry)} entry`));
 right.append(pnl===null?el('small','','Mark unavailable'):el('strong',tone(pnl),signed(pnl)));if(pnl!==null)right.append(el('small','',`${usd.format(mark)} mark`));row.append(left,right);return row;
}
function trade({time,symbol,side,qty,price,pnl}){
 const row=el('li','trade'),left=el('div'),right=el('span');
 left.append(el('strong','',`${side} ${qty} ${symbol}`),el('small','',`${time} ET · ${usd.format(price)} / share`));
 if(pnl!==undefined)right.append(el('strong',tone(pnl),signed(pnl)),el('small','','Realized'));else right.append(el('small','','Paper fill'));
 row.append(left,right);return row;
}
function makeBoard(bot){
 const {id}=bot;
 const board=el('article',`board ${bot.tone??''}`);board.id=id;board.setAttribute('aria-labelledby',`${id}-title`);
 const head=el('div','bot-head'), title=el('div'), name=el('h3','',bot.name), status=el('span','status');
 name.id=`${id}-title`;title.append(el('div','kicker',`BRAIN ${bot.n}`),name);status.append(el('b'),document.createTextNode(bot.status));head.append(title,status);
 const map=el('figure','map'),caption=el('figcaption','map-caption');
 caption.append(el('span','','DECISION MAP'),el('span','',bot.live?'DECISION REPLAY':'DEMO REPLAY'));
 const diagram=document.querySelector('#brain-drawing').content.cloneNode(true);
 const legend=el('div','map-legend');legend.setAttribute('aria-hidden','true');
 const phases={scan:'Scan',check:'Check rules',manage:'Manage trade'};
 Object.entries(phases).forEach(([key,label])=>{const chip=el('span','',label);chip.dataset.legend=key;legend.append(chip);});
 const mapRead=el('div','map-read'),mapState=el('span','map-stage'),mapDetail=el('strong');
 mapRead.tabIndex=-1;mapRead.setAttribute('aria-live','polite');mapRead.append(mapState,mapDetail);
 const replay=el('div','replay'), older=el('button','','← Older'),newer=el('button','','Newer →'), step=el('span');
 older.type=newer.type='button';replay.append(older,step,newer);
 map.append(caption,diagram,legend,mapRead,replay);
 let selected=0;
 function show(index,pulse=false,moveFocus=false){
  selected=Math.min(Math.max(0,index),bot.events.length-1);
  const entry=bot.events[selected]; if(!entry){mapState.textContent='Waiting for decisions';mapDetail.textContent='No decisions reported.';step.textContent='0 / 0';older.disabled=newer.disabled=true;return;} const [time,kind,title,,phase,symbol,state]=entry;map.dataset.phase=phase;map.dataset.state=state??'active';
  mapState.textContent=`${time} ET · ${symbol || 'Session'} · ${phases[phase]} / ${state??kind}`;mapDetail.textContent=title;
  step.textContent=`Replay ${bot.events.length-selected}/${bot.events.length}`;
  older.disabled=selected===bot.events.length-1;newer.disabled=selected===0;
  map.querySelector('.is-pulsing')?.classList.remove('is-pulsing');
  if(pulse){const halo=map.querySelector(`[data-halo="${phase}"]`);halo.getBoundingClientRect();halo.classList.add('is-pulsing');}
  if(moveFocus){mapRead.focus({preventScroll:true});map.scrollIntoView({block:'start'});}
 }
 older.addEventListener('click',()=>show(selected+1,true));newer.addEventListener('click',()=>show(selected-1,true));show(0);
 const watch=el('p','watch');watch.append(el('span','','WATCHLIST'),...bot.watch.map(s=>el('span','',s)));
 const metrics=el('dl','metrics'),realized=bot.realized??bot.trades.reduce((total,t)=>total+(t.pnl??0),0),unrealized=bot.unrealized===null?null:bot.unrealized??bot.positions.reduce((total,p)=>total+(p.mark-p.entry)*p.shares,0),net=unrealized===null?null:realized+unrealized;
 map.dataset.pnl=net>0?'gain':net<0?'loss':'flat';
 metrics.append(metric(net===null?'Realized P&L':'Session P&L',bot.awaiting?'N/A':signed(net??realized),bot.awaiting?'':tone(net??realized)),metric('Open positions',bot.awaiting?'N/A':bot.positions.length),metric(bot.live?'Reported trades':'Paper fills',bot.trades.length));
 const tabs=el('div','tabs'), views=el('div','views');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label',`${bot.name} views`);
 const definitions=[['Decision log','Decision log · ET',listOf('events',bot.events.map((e,i)=>event(e,i,show)),'No decisions yet.')],['Positions','Open paper positions',listOf('positions',bot.positions.map(position),'No open paper positions.')],['Trades',bot.live?'Reported paper trades':'Session paper fills',listOf('trades',bot.trades.map(trade),'No paper fills yet.')]];
 const select=(idx,focus=false)=>{
  [...tabs.children].forEach((t,i)=>{t.setAttribute('aria-selected',i===idx);t.tabIndex=i===idx?0:-1;views.children[i].hidden=i!==idx;});
  if(focus)tabs.children[idx].focus();
 };
 definitions.forEach(([label,heading,content],i)=>{
  const tab=el('button','',label), view=el('section');tab.type='button';tab.id=`${id}-tab-${i}`;view.id=`${id}-panel-${i}`;
  tab.setAttribute('role','tab');tab.setAttribute('aria-controls',view.id);view.setAttribute('role','tabpanel');view.setAttribute('aria-labelledby',tab.id);view.tabIndex=0;
  tab.addEventListener('click',()=>select(i));tab.addEventListener('keydown',e=>{
   const next={ArrowLeft:(i+2)%3,ArrowRight:(i+1)%3,Home:0,End:2}[e.key];if(next!==undefined){e.preventDefault();select(next,true);}
  });
  view.append(el('h4','',heading),content);if(i===1)view.append(el('p','footnote',`Unrealized: ${unrealized===null?'unavailable':signed(unrealized)}`));if(i===2)view.append(el('p','footnote',`Realized: ${signed(realized)}`));
  tabs.append(tab);views.append(view);
 });
 select(0);
 board.append(head,map,watch,metrics,tabs,views);
 return board;
}
function drawBoards(models){document.querySelector('#boards').replaceChildren(...models.map(makeBoard));}

if(!document.querySelector("#signin"))drawBoards(bots);
