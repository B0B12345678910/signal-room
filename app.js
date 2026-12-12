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
const displayName=(bot)=>({kiro:'TEST 1',antigravity:'TEST 2'}[bot.id]??'BOT');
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
function event([time,kind,title,detail,,, ,fresh]){
 const row=el('li',fresh?'event event-new':'event'), stamp=el('time','',time), body=el('div');stamp.dateTime=time;
 body.append(el('span',`event-type ${kind.toLowerCase()}-type`,kind.toUpperCase()),el('strong','',title),el('p','',detail));row.append(stamp,body);return row;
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
 const head=el('div','bot-head'), title=el('div'), name=el('h3','',bot.label??displayName(bot)), status=el('span','status');
 name.id=`${id}-title`;title.append(el('div','kicker',`BOT ${bot.n}`),name);status.append(el('b'),document.createTextNode(bot.status));head.append(title,status);
 const watch=el('p','watch');watch.append(el('span','','WATCHLIST'),...bot.watch.map(s=>el('span','',s)));
 const metrics=el('dl','metrics'),realized=bot.realized??bot.trades.reduce((total,t)=>total+(t.pnl??0),0),unrealized=bot.unrealized===null?null:bot.unrealized??bot.positions.reduce((total,p)=>total+(p.mark-p.entry)*p.shares,0),net=unrealized===null?null:realized+unrealized;
 const results=bot.trades.filter(t=>Number.isFinite(t.pnl));
 const wins=results.filter(t=>t.pnl>0).length, losses=results.filter(t=>t.pnl<0).length, flat=results.length-wins-losses;
 const scoreboard=el('div','scoreboard');scoreboard.append(el('div','kicker','CLOSED TRADE SCORECARD'),el('div','scoreline'));
 scoreboard.children[1].append(el('strong','',bot.incomplete?'Partial':bot.awaiting&&!results.length?'No data':`${wins}W / ${losses}L / ${flat} flat`),el('span','',(bot.awaiting&&!results.length)||bot.incomplete?'':results.length?`${Math.round(wins/results.length*100)}% win rate`:'No closed trades'));
 const meter=el('div','score-meter');meter.setAttribute('aria-hidden','true');for(let i=0;i<Math.max(1,wins);i++)if(wins&&!bot.incomplete)meter.append(el('i','win'));for(let i=0;i<losses;i++)if(!bot.incomplete)meter.append(el('i','loss'));for(let i=0;i<flat;i++)if(!bot.incomplete)meter.append(el('i','flat'));
 if(meter.children.length)scoreboard.append(meter);
 if(!bot.incomplete&&(!bot.awaiting||results.length))scoreboard.append(el('p','score-note',`Realized from closed trades: ${signed(results.reduce((sum,t)=>sum+t.pnl,0))}`));
 const statusNote=el('p','score-note',bot.incomplete?'Trade count and win rate may be incomplete.':bot.note||'');if(statusNote.textContent)scoreboard.append(statusNote);
 metrics.append(metric(net===null?'Realized P&L':'Session P&L',bot.awaiting?'N/A':signed(net??realized),bot.awaiting?'':tone(net??realized)+(bot.tick?' pnl-tick':'')),metric('Open positions',bot.awaiting?'N/A':bot.positions.length),metric('Closed trades',bot.incomplete?'Partial':bot.awaiting&&!results.length?'N/A':results.length));
 const tabs=el('div','tabs'), views=el('div','views');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label',`${bot.label??displayName(bot)} views`);
 const definitions=[['Decision log','Decision log · ET',listOf('events',bot.events.map(event),'No decisions yet.')],['Positions',bot.live?'Positions at last reported snapshot':'Open paper positions',listOf('positions',bot.positions.map(position),bot.awaiting?'No position snapshot for this date.':'No open paper positions.')],['Trades',bot.live?'Reported paper trades':'Session paper fills',listOf('trades',bot.trades.map(trade),'No paper fills yet.')]];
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
 board.append(head,scoreboard,watch,metrics,tabs,views);
 return board;
}
function drawBoards(models){const root=document.querySelector('#boards');const active=document.activeElement,focusId=root.contains(active)?active.id:'';const picks=[...root.querySelectorAll('[role="tab"][aria-selected="true"]')].map(x=>x.id);root.replaceChildren(...models.map(makeBoard));picks.forEach(id=>{const target=document.getElementById(id);if(target)target.click()});if(focusId)document.getElementById(focusId)?.focus({preventScroll:true});}

if(!document.querySelector("#run-date"))drawBoards(bots);
