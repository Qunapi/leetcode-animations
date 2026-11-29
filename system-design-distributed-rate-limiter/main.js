import {createPlayback,mountCode} from '/explorer-ui.js';
import {ALGORITHMS,EXAMPLES,LIMIT,WINDOW,CAPACITY,REFILL_RATE,rateLimiterSteps} from './solver.js';
import {snippets,architectureCode} from './code.js';

const $=id=>document.getElementById(id),meta={
 fixed:{name:'Fixed window',title:'A clean counter with a sharp edge',kicker:'FIXED WINDOWS · COUNTER STATE',copy:'Requests share a calendar bucket. The state is tiny and the reset is simple; the boundary can briefly double the effective allowance.',tradeoff:'Smallest state and simplest operation. A client can spend a full quota just before and just after a boundary.',meter:[['Memory','tiny'],['Accuracy','coarse'],['Burst','boundary']]},
 log:{name:'Sliding window log',title:'Exact history, precise decisions',kicker:'TRAILING WINDOW · TIMESTAMP LOG',copy:'Keep each accepted timestamp. Before checking the next request, evict entries outside the exact trailing window.',tradeoff:'No fixed-window boundary burst. Storing one timestamp per accepted request costs memory and pruning work.',meter:[['Accuracy','exact'],['Memory','per request'],['Work','prune']]},
 counter:{name:'Sliding window counter',title:'Blend the previous window into this one',kicker:'WEIGHTED WINDOWS · TWO COUNTERS',copy:'Approximate the trailing window by discounting the prior bucket as time passes, then add the current bucket.',tradeoff:'Two counters per client give a compact approximation. It assumes requests were evenly spread in the prior window.',meter:[['Memory','2 counters'],['Accuracy','approx.'],['Burst','smoothed']]},
 token:{name:'Token bucket',title:'Spend tokens. Let time refill them.',kicker:'BURST CAPACITY · CONTINUOUS REFILL',copy:'Each accepted request spends one token. Time adds tokens back at a steady rate until the bucket reaches capacity.',tradeoff:'A clear sustained rate plus a burst allowance. Capacity and refill rate need policy tuning; an idle bucket may start full.',meter:[['Memory','2 values'],['Pace','steady'],['Burst','explicit']]},
};

let algorithm='fixed',times=EXAMPLES.boundary,highlight=mountCode(snippets[algorithm]),architectureHighlight=null;
const player=createPlayback(()=>rateLimiterSteps(algorithm,times),renderAlgorithm);
player.reset();

document.querySelectorAll('[data-algorithm]').forEach(tab=>tab.addEventListener('click',()=>{
 algorithm=tab.dataset.algorithm;
 document.querySelectorAll('[data-algorithm]').forEach(item=>item.setAttribute('aria-selected',String(item===tab)));
 $('code').replaceChildren();highlight=mountCode(snippets[algorithm]);
 player.reset();
}));
$('example').addEventListener('change',()=>{times=[...EXAMPLES[$('example').value]];player.reset();});
document.querySelectorAll('#algorithms-tab,#architecture-tab').forEach(tab=>tab.addEventListener('click',()=>{
 const algorithms=tab.id==='algorithms-tab';
 $('algorithms-tab').setAttribute('aria-selected',String(algorithms));$('architecture-tab').setAttribute('aria-selected',String(!algorithms));
 $('algorithms-view').hidden=!algorithms;$('architecture-view').hidden=algorithms;
 if(!algorithms){$('code').replaceChildren();architectureHighlight=mountCode(architectureCode);renderArchitecture();}
 else{$('code').replaceChildren();highlight=mountCode(snippets[algorithm]);player.reset();}
}));

function renderAlgorithm(s){
 const m=meta[algorithm];$('viz-kicker').textContent=m.kicker;$('viz-title').textContent=m.title;$('viz-copy').textContent=m.copy;
 $('complexity').textContent=algorithm==='log'?'O(limit) timestamps / client':algorithm==='fixed'?'O(1) state / client':'O(1) state / client';
 $('status').textContent=s.message;$('call-stack').textContent=`isRequestAllowed(client, rule) · ${s.phase}`;highlight(s.line);
 const allowed=s.records.filter(r=>r.passes).length,denied=s.records.length-allowed;
 $('request-count').textContent=`${s.times.length} REQUESTS · ${allowed} ALLOW · ${denied} DENY`;
 $('live-label').textContent=s.type==='start'?'WAITING FOR REQUEST':s.type==='done'?'COMPLETE':`REQUEST ${s.index+1} · T=${s.now}S`;
 $('request-stream').replaceChildren(...s.times.map((time,index)=>{
  const item=document.createElement('div'),status=s.records.find(r=>r.index===index),active=s.index===index&&s.type!=='done';
  item.className=`request-item ${active?'active':''} ${status?(status.passes?'allowed':'denied'):''}`;
  item.innerHTML=`<span class="request-dot"></span><b>R${String(index+1).padStart(2,'0')}</b><small>t=${time}s</small><em>${status?(status.passes?'ALLOW':'429'):active?'NOW':'WAIT'}</em>`;
  return item;
 }));
 $('request-note').textContent=s.type==='done'?'Replay complete. Back restores the earlier request state.':'Every request uses the same client key and policy; only the counting algorithm changes.';
 $('live-state').innerHTML=liveState(s);
 const verdict=s.type==='verdict'?s.decision:null,evaluated=s.type==='check'?s.decision:null,pending=evaluated&&!verdict;
 $('outcome').className=`outcome-card ${(verdict||evaluated)?((verdict||evaluated).passes?'pass':'deny'):''}`;
 $('outcome').innerHTML=verdict?`<span>DECISION · REQUEST ${s.index+1}</span><strong>${verdict.passes?'✓ ALLOW':'× HTTP 429'}</strong><p>${verdict.passes?`${verdict.remaining} request${verdict.remaining===1?'':'s'} remain by the current rule.`:`${algorithm==='token'?`Next token in ${verdict.retryAfter.toFixed(1)}s.`:`Window resets in ${Math.max(0,verdict.resetAt-s.now)}s.`}`}</p>`:pending?`<span>REQUEST ${s.index+1} · EVALUATED</span><strong>${evaluated.passes?'WILL ALLOW':'WILL RETURN 429'}</strong><p>Decision computed. Advance once to commit the bucket state and response.</p>`:`<span>DECISION</span><strong>${s.type==='done'?'Replay complete':'Ready to simulate'}</strong><p>${s.type==='done'?`${allowed} accepted · ${denied} rejected.`:'The selected algorithm will decide each request in order.'}</p>`;
 $('tradeoff-index').textContent=`0${ALGORITHMS.indexOf(algorithm)+1} / 04`;$('tradeoff-title').textContent=m.name;$('tradeoff-copy').textContent=m.tradeoff;
 $('tradeoff-meter').replaceChildren(...m.meter.map(([label,value])=>{const row=document.createElement('div');row.innerHTML=`<span>${label}</span><b>${value}</b>`;return row;}));
 $('algorithm-viz').innerHTML=visualization(s);
 $('algorithm-viz').setAttribute('aria-label',`${m.name}. ${s.message}`);
 $('viz-legend').innerHTML=legendFor(algorithm);
}

function liveState(s){
 const d=s.data;
 if(algorithm==='fixed')return `<div class="state-row"><span>Window</span><b>${d.windowStart}–${d.windowStart+WINDOW}s</b></div><div class="state-row"><span>Accepted in bucket</span><b>${d.count} / ${LIMIT}</b></div><div class="state-meter"><i style="width:${Math.min(100,d.count/LIMIT*100)}%"></i></div><p>Counter resets at the next fixed boundary.</p>`;
 if(algorithm==='log')return `<div class="state-row"><span>Live timestamps</span><b>${d.timestamps.length} / ${LIMIT}</b></div><div class="timestamp-list">${d.timestamps.length?d.timestamps.map((t,i)=>`<span>t=${t}s <small>#${i+1}</small></span>`).join(''):'<em>empty after pruning</em>'}</div><p>Only accepted requests enter this exact trailing-window log.</p>`;
 if(algorithm==='counter')return `<div class="state-row"><span>Previous bucket</span><b>${d.previousCount}</b></div><div class="state-row"><span>Weighted prior</span><b>${(d.previousCount*s.weight).toFixed(2)}</b></div><div class="state-row"><span>Current bucket</span><b>${d.currentCount}</b></div><div class="state-formula">${d.previousCount} × ${s.weight.toFixed(2)} + ${d.currentCount} = ${(s.estimate??(d.previousCount*s.weight+d.currentCount)).toFixed(2)}</div>`;
 const full=Math.floor(d.tokens),part=d.tokens-full;
 return `<div class="token-summary"><strong>${d.tokens.toFixed(2)}</strong><span>of ${CAPACITY} tokens</span></div><div class="token-slots">${Array.from({length:CAPACITY},(_,i)=>`<i class="${i<full?'filled':i===full&&part?'partial':''}" style="--fill:${Math.round(part*100)}%"></i>`).join('')}</div><div class="state-row"><span>Refill pace</span><b>${REFILL_RATE} token / sec</b></div><p>Last update at t=${d.lastRefill}s. Rejected requests keep their token.</p>`;
}

function legendFor(kind){
 return `<span><i class="legend-allow"></i>Accepted</span><span><i class="legend-deny"></i>Rejected / 429</span><span><i class="legend-current"></i>Request in focus</span>${kind==='log'?'<span><i class="legend-expired"></i>Expired from log</span>':''}`;
}

function visualization(s){
 if(algorithm==='token')return tokenSvg(s);
 if(algorithm==='counter')return counterSvg(s);
 const maxTime=Math.max(WINDOW*2,Math.ceil(Math.max(...s.times,0)/WINDOW)*WINDOW),x=t=>56+(t/maxTime)*788;
 const dots=s.times.map((t,i)=>{
  const record=s.records.find(r=>r.index===i),active=s.index===i&&s.type!=='done',expired=algorithm==='log'&&t<=s.now-WINDOW&&record?.passes;
  const cls=active?'dot-current':record?(record.passes?'dot-allow':'dot-deny'):expired?'dot-expired':'dot-pending',y=130+(i%2)*24;
  return `<g class="request-mark ${active?'pulse':''}"><circle cx="${x(t)}" cy="${y}" r="${active?9:7}" class="${cls}"/><text x="${x(t)}" y="${y-15}" text-anchor="middle">${i+1}</text></g>`;
 }).join('');
 const axis=`<line x1="56" y1="188" x2="844" y2="188" class="axis"/><text x="56" y="216">0s</text>${Array.from({length:maxTime/WINDOW+1},(_,i)=>`<g><line x1="${x(i*WINDOW)}" x2="${x(i*WINDOW)}" y1="182" y2="194" class="tick"/><text x="${x(i*WINDOW)}" y="216" text-anchor="middle">${i*WINDOW}s</text></g>`).join('')}`;
 if(algorithm==='fixed'){
  const windows=Array.from({length:maxTime/WINDOW},(_,i)=>`<g><rect x="${x(i*WINDOW)}" y="58" width="${x((i+1)*WINDOW)-x(i*WINDOW)}" height="42" rx="8" class="window-card ${s.data.windowStart===i*WINDOW&&s.index>=0?'window-active':''}"/><text x="${(x(i*WINDOW)+x((i+1)*WINDOW))/2}" y="84" text-anchor="middle">WINDOW ${i+1} · ${i*WINDOW}–${(i+1)*WINDOW}s</text></g>`).join('');
  return `<svg viewBox="0 0 900 240" aria-hidden="true">${windows}<text x="56" y="32" class="viz-label">COUNTER RESETS ON THE CLOCK, NOT ON A REQUEST</text>${axis}${dots}<line x1="${x(s.now)}" y1="108" x2="${x(s.now)}" y2="184" class="now-line"/><text x="${x(s.now)}" y="48" text-anchor="middle" class="now-label">NOW ${s.now}s</text></svg>`;
 }
 const left=Math.max(0,s.now-WINDOW),from=x(left),to=x(s.now);
 return `<svg viewBox="0 0 900 240" aria-hidden="true"><text x="56" y="32" class="viz-label">EXACT ROLLING WINDOW · ${WINDOW}s</text><rect x="${from}" y="54" width="${Math.max(0,to-from)}" height="44" rx="8" class="rolling-window"/><text x="${(from+to)/2}" y="80" text-anchor="middle">${left}–${s.now}s · ${s.data.timestamps.length} ACTIVE</text>${axis}${dots}<line x1="${from}" y1="105" x2="${from}" y2="184" class="window-edge"/><line x1="${to}" y1="105" x2="${to}" y2="184" class="now-line"/><text x="${from}" y="48" class="edge-label">EXPIRES</text><text x="${to}" y="48" text-anchor="end" class="now-label">NOW</text></svg>`;
}

function counterSvg(s){
 const d=s.data,prev=Math.min(1,d.previousCount/LIMIT),weighted=Math.min(1,d.previousCount*s.weight/LIMIT),current=Math.min(1,d.currentCount/LIMIT),estimate=s.estimate??d.previousCount*s.weight+d.currentCount;
 const width=270;
 return `<svg viewBox="0 0 900 280" aria-hidden="true"><text x="56" y="32" class="viz-label">WEIGHT THE PREVIOUS WINDOW BY TIME REMAINING</text><g class="bucket-box"><text x="68" y="76">PREVIOUS WINDOW</text><text x="68" y="101">${d.previousCount} accepted</text><rect x="68" y="118" width="${width}" height="20" rx="10" class="bar-bg"/><rect x="68" y="118" width="${width*prev}" height="20" rx="10" class="bar-prev"/><text x="68" y="164">× ${(s.weight).toFixed(2)} remaining weight</text><rect x="68" y="178" width="${width}" height="20" rx="10" class="bar-bg"/><rect x="68" y="178" width="${width*weighted}" height="20" rx="10" class="bar-weight"/></g><text x="394" y="165" class="formula-sign">+</text><g class="bucket-box"><text x="454" y="76">CURRENT WINDOW</text><text x="454" y="101">${d.currentCount} accepted</text><rect x="454" y="118" width="${width}" height="20" rx="10" class="bar-bg"/><rect x="454" y="118" width="${width*current}" height="20" rx="10" class="bar-current"/><text x="454" y="164">FULL WEIGHT</text><rect x="454" y="178" width="${width}" height="20" rx="10" class="bar-bg"/><rect x="454" y="178" width="${width*current}" height="20" rx="10" class="bar-current"/></g><rect x="720" y="90" width="130" height="114" rx="16" class="estimate-card"/><text x="785" y="123" text-anchor="middle" class="estimate-label">ESTIMATE</text><text x="785" y="163" text-anchor="middle" class="estimate-number">${estimate.toFixed(2)}</text><text x="785" y="185" text-anchor="middle" class="estimate-limit">limit ${LIMIT}</text><text x="68" y="245" class="formula-caption">${d.previousCount} × ${s.weight.toFixed(2)} + ${d.currentCount} = ${estimate.toFixed(2)} ${s.decision?.passes?'· UNDER LIMIT':''}</text></svg>`;
}

function tokenSvg(s){
 const d=s.data,full=Math.floor(d.tokens),part=d.tokens-full,fillY=193-d.tokens/CAPACITY*116;
 return `<svg viewBox="0 0 900 280" aria-hidden="true"><text x="56" y="32" class="viz-label">BURSTS ARE BOUNDED · A STEADY CLOCK ADDS CAPACITY</text><path d="M270 74 L300 225 Q302 240 320 240 H540 Q558 240 560 225 L590 74" class="bucket-outline"/><path d="M286 ${fillY} H574 L560 225 Q558 238 540 238 H320 Q302 238 300 225 Z" class="bucket-water"/><line x1="290" y1="${fillY}" x2="570" y2="${fillY}" class="waterline"/><text x="420" y="100" text-anchor="middle" class="token-count">${d.tokens.toFixed(2)} <tspan> / ${CAPACITY}</tspan></text>${Array.from({length:CAPACITY},(_,i)=>`<circle cx="355" cy="${145+i*20}" r="6" class="token-dot ${i<full?'token-filled':i===full&&part?'token-partial':''}" style="--fill:${Math.round(part*100)}%"/>`).join('')}<path d="M635 205 C675 205 682 166 682 130" class="refill-path"/><path d="M673 139 L682 126 L691 139" class="refill-arrow"/><text x="650" y="225" class="refill-label">+${s.refilled.toFixed(2)} at ${REFILL_RATE}/s</text><rect x="96" y="112" width="110" height="92" rx="14" class="request-card ${s.type==='arrive'?'request-lit':''}"/><text x="151" y="145" text-anchor="middle">REQUEST</text><text x="151" y="173" text-anchor="middle" class="request-cost">−1 token</text><path d="M212 158 H260" class="request-path"/><text x="420" y="266" text-anchor="middle" class="bucket-caption">${d.tokens>=1?'A request spends one token':'Empty bucket · next token in '+(s.decision?.retryAfter?.toFixed(1)??'—')+'s'}</text></svg>`;
}

// Architecture stages share one moving request path; focused detail below changes per stage.
const stageIds=['brief','placement','identity','atomic','scale','availability','latency','hotkeys','config','response'];
const stageMeta={
 brief:['Requirements','Assumptions','Set the scale, latency budget, consistency tolerance, and API contract before choosing components.'],
 placement:['Placement','Where the check runs','Choose where request identity and policy context are available, then account for coordination and latency.'],
 identity:['Identity & rules','Who owns this quota?','Build a stable key from request context and evaluate every matching rule; the strictest applicable rule wins.'],
 atomic:['Atomic state','One read–modify–write','A shared store only helps if concurrent requests cannot both spend the same last token.'],
 scale:['Scale writes','Partition by the client key','Start with one shared Redis node; shard by client key when it cannot keep up with the write load.'],
 availability:['Availability','Choose the failure mode','A Redis outage forces an explicit choice between protecting the backend and keeping requests flowing.'],
 latency:['Latency','Keep the check close','Reuse connections and place gateways and Redis near users; regional state may be eventually consistent.'],
 hotkeys:['Hot keys','One key, concentrated load','A viral client can pin traffic to one shard. Separate legitimate volume from abusive traffic.'],
 config:['Rule updates','Change limits without deploys','Poll simple configuration for most systems; push only when update speed justifies coordination.'],
 response:['429 response','Reject fast, explain how to retry','A clear limit, remaining quota, reset time, and Retry-After prevent blind retry loops.'],
};
let currentStage='brief',placement='gateway',identity='user ID',atomicMode='lua',shardKey='alice',outage=false,failureMode='closed',region='near',pool=true,hotScenario='legitimate',configMode='poll';
const navLabels={brief:'01  Brief',placement:'02  Placement',identity:'03  Identity & rules',atomic:'04  Redis atomicity',scale:'05  Sharding',availability:'06  Availability',latency:'07  Latency',hotkeys:'08  Hot keys',config:'09  Rule updates',response:'10  Response'};

function renderArchitecture(){
 const [title,kicker,lede]=stageMeta[currentStage];$('stage-title').textContent=title;$('stage-kicker').textContent=kicker.toUpperCase();$('stage-number').textContent=`${String(stageIds.indexOf(currentStage)+1).padStart(2,'0')} / 10`;$('stage-lede').textContent=lede;
 $('stage-nav').replaceChildren(...stageIds.map((id,index)=>{const button=document.createElement('button');button.className=id===currentStage?'active':'';button.setAttribute('aria-current',id===currentStage?'step':'false');button.dataset.stage=id;button.innerHTML=`<small>${String(index+1).padStart(2,'0')}</small>${navLabels[id].slice(4)}`;button.onclick=()=>{currentStage=id;renderArchitecture();};return button;}));
 drawArchitecture();renderStageControls();renderStageDetails();
}

function drawArchitecture(){
 const focus={brief:'gateway',placement:'gateway',identity:'policy',atomic:'redis',scale:'redis',availability:'redis',latency:'gateway',hotkeys:'redis',config:'policy',response:'gateway'}[currentStage];
 const names={client:['CLIENT','user / IP / key'],gateway:['API GATEWAY','identity · edge check'],policy:['RULE MATCHER','endpoint · tier · quota'],redis:['REDIS CLUSTER','atomic bucket state'],backend:['API SERVICES','protected workload']};
 if(currentStage==='identity')names.policy=['RULES','user · IP · endpoint'];
 if(currentStage==='atomic')names.redis=['REDIS · LUA','single atomic check'];
 if(currentStage==='availability')names.redis=outage?['REDIS MASTER','unavailable']:['REDIS MASTER','replicas · automatic failover'];
 if(currentStage==='scale')names.redis=['REDIS CLUSTER','consistent hash → shard'];
 if(currentStage==='response')names.backend=['API / 429','headers · retry time'];
 const coords={client:55,gateway:250,policy:445,redis:640,backend:835},node=(id)=>`<g class="arch-node ${id===focus?'focused':''} ${id==='redis'&&currentStage==='availability'&&outage?'node-down':''}" transform="translate(${coords[id]} 74)"><rect width="150" height="92" rx="15"/><circle cx="22" cy="24" r="5"/><text x="18" y="50" class="node-title">${names[id][0]}</text><text x="18" y="70" class="node-subtitle">${names[id][1]}</text>${id==='redis'&&currentStage==='scale'?'<g class="mini-shards"><circle cx="31" cy="108" r="6"/><circle cx="59" cy="108" r="6"/><circle cx="87" cy="108" r="6"/><circle cx="115" cy="108" r="6"/></g>':''}${id==='redis'&&currentStage==='availability'&&!outage?'<text x="18" y="108" class="replica-label">M → R1 · R2</text>':''}</g>`;
 const routes=[['client','gateway'],['gateway','policy'],['policy','redis'],['redis','backend']].map(([a,b],i)=>{const x1=coords[a]+150,x2=coords[b];return `<path id="route-${i}" d="M${x1} 120 H${x2}" class="arch-route ${i==={brief:0,placement:1,identity:2,atomic:2,scale:2,availability:2,latency:1,hotkeys:2,config:2,response:3}[currentStage]?'route-hot':''}" marker-end="url(#arrow)"/>`;}).join('');
 let extra='';
 if(currentStage==='placement')extra=`<text x="520" y="37" text-anchor="middle" class="arch-callout">${placement==='gateway'?'Chosen · inspect headers at the edge':placement==='dedicated'?'Extra service hop on each request':'Local counters split across gateways'}</text>`;
 if(currentStage==='atomic')extra=`<text x="520" y="37" text-anchor="middle" class="arch-callout">${atomicMode==='lua'?'Lua script · read + refill + spend atomically':'MULTI/EXEC · separate read can race'}</text>`;
 if(currentStage==='scale')extra=`<text x="520" y="37" text-anchor="middle" class="arch-callout">${shardKey} → hash(key) → shard ${shardFor(shardKey)+1}</text>`;
 if(currentStage==='availability')extra=`<text x="520" y="37" text-anchor="middle" class="arch-callout ${outage?'callout-danger':''}">${outage?(failureMode==='open'?'Redis down · fail open → backend':'Redis down · fail closed → 503'):'Primary replicates state · replica promotion on failure'}</text>`;
 if(currentStage==='latency')extra=`<text x="520" y="37" text-anchor="middle" class="arch-callout">${pool?'Pooled connection · reused TCP session':'New connection · handshake per check'} · ${region==='near'?'same region':'cross-region'}</text>`;
 if(currentStage==='hotkeys')extra=`<text x="520" y="37" text-anchor="middle" class="arch-callout ${hotScenario==='abuse'?'callout-danger':''}">${hotScenario==='abuse'?'Abusive key · blocklist / DDoS edge':'Legitimate client · batch / tier / SDK smoothing'}</text>`;
 if(currentStage==='config')extra=`<text x="520" y="37" text-anchor="middle" class="arch-callout">${configMode==='poll'?'Poll every 30s · simple, bounded propagation delay':'Push update · fast, coordination and partial failures'}</text>`;
 if(currentStage==='response')extra=`<text x="520" y="37" text-anchor="middle" class="arch-callout">Denied requests fail fast · queued API calls amplify load</text>`;
 const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches&&currentStage!=='availability'&&currentStage!=='response'?'<circle r="5" class="arch-packet"><animateMotion dur="4s" repeatCount="indefinite" path="M205 120 H835"/></circle>':'';
 $('architecture-diagram').innerHTML=`<svg viewBox="0 0 1040 220" aria-hidden="true"><defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="#7892a8"/></marker></defs>${extra}${routes}${node('client')}${node('gateway')}${node('policy')}${node('redis')}${node('backend')}${motion}<text x="520" y="205" text-anchor="middle" class="diagram-caption">ONE SHARED POLICY DECISION · CLIENT KEY DETERMINES THE STATE OWNER</text></svg>`;
}

function renderStageControls(){
 const controls={
  brief:`<div class="assumption-grid"><div><strong>1M</strong><span>requests / second</span></div><div><strong>100M</strong><span>daily active users</span></div><div><strong>&lt;10ms</strong><span>check overhead target</span></div><div><strong>Eventual</strong><span>cross-node consistency acceptable</span></div></div><div class="interface-card"><code>isRequestAllowed(clientId, ruleId)</code><span>→ { passes, remaining, resetTime }</span></div>`,
  placement:`<div class="choice-row">${[['inprocess','In-process'],['dedicated','Dedicated service'],['gateway','API gateway']].map(([id,label])=>`<button data-placement="${id}" class="choice ${placement===id?'selected':''}">${label}</button>`).join('')}</div><p class="control-note">${placement==='gateway'?'Chosen design: enforce at the edge, before blocked traffic reaches application servers.':placement==='dedicated'?'Central state is easy to share, but every application request adds a service round trip and another failure point.':'Fast local memory cannot see requests handled by other gateways; enforcement drifts with traffic routing.'}</p>`,
  identity:`<div class="choice-row">${['user ID','IP address','API key'].map(value=>`<button class="choice ${identity===value?'selected':''}" data-identity="${value}">${value}</button>`).join('')}</div><div class="identity-example"><span>EXTRACTED KEY</span><code>${identity==='user ID'?'JWT → user:alice':identity==='IP address'?'X-Forwarded-For → 203.0.113.7':'X-API-Key → key:sk_live_…'}</code><p>${identity==='IP address'?'NAT and shared networks can group many people under one address.':identity==='user ID'?'Works for authenticated traffic; tier may be embedded in a verified token.':'Useful for developer APIs and per-key quotas.'}</p></div><div class="rule-pills"><span>User · 1000/hour</span><span>IP · 100/minute</span><span>Search · 10/minute</span></div>`,
  atomic:`<div class="choice-row"><button class="choice ${atomicMode==='split'?'selected':''}" data-atomic="split">Split HMGET + MULTI/EXEC</button><button class="choice ${atomicMode==='lua'?'selected':''}" data-atomic="lua">One atomic Lua script</button></div><div class="race-board ${atomicMode==='split'?'race-bad':'race-good'}"><div><span>GATEWAY A</span><b>${atomicMode==='split'?'reads 1 token':'script gets turn 1'}</b></div><div><span>GATEWAY B</span><b>${atomicMode==='split'?'also reads 1 token':'script gets turn 2'}</b></div><div><span>FINAL STATE</span><b>${atomicMode==='split'?'both allow · overspend':'one allow · one deny'}</b></div></div><p class="control-note">${atomicMode==='split'?'A transaction makes its writes atomic, but the earlier read is outside that boundary.':'The full read → refill → decide → write sequence runs atomically on Redis, so same-key requests serialize.'}</p>`,
  scale:`<label class="control-select">Client key<select id="shard-key">${['alice','203.0.113.7','api-key:42','client-omega'].map(key=>`<option value="${key}" ${shardKey===key?'selected':''}>${key}</option>`).join('')}</select></label><div class="shard-ring"><div class="ring-orbit"><i class="ring-key" style="transform:rotate(${hashPosition(shardKey)*360}deg) translateY(-42px) rotate(-${hashPosition(shardKey)*360}deg)">KEY</i>${[0,1,2,3].map(i=>`<span class="ring-node ${i===shardFor(shardKey)?'selected':''}" style="--i:${[0.12,0.36,0.62,0.86][i]*4}">S${i+1}</span>`).join('')}</div><div class="shard-copy"><strong>hash(${shardKey}) → shard ${shardFor(shardKey)+1}</strong><p>Consistent routing keeps every request for this key beside its bucket state. Redis Cluster manages slots and node routing.</p></div></div>`,
  availability:`<label class="toggle-line"><input type="checkbox" id="redis-outage" ${outage?'checked':''}> Simulate Redis shard unavailable</label><div class="choice-row">${[['closed','Fail closed'],['open','Fail open']].map(([id,label])=>`<button data-failure="${id}" class="choice ${failureMode===id?'selected':''}">${label}</button>`).join('')}</div><div class="failure-result ${outage?'visible':''}"><strong>${outage?(failureMode==='open'?'ALLOW · bypass limiter':'503 · Service Unavailable'):'HEALTHY · primary serves atomic checks'}</strong><p>${outage?(failureMode==='open'?'API stays reachable; an unprotected surge can overwhelm the backend.':'Protects the backend, while healthy API calls fail until the shard recovers.'):'Replicas follow the primary; automated promotion reduces recovery time, with replication lag as a trade-off.'}</p></div>`,
  latency:`<label class="toggle-line"><input type="checkbox" id="connection-pool" ${pool?'checked':''}> Reuse pooled Redis connections</label><label class="control-select">Gateway to Redis<select id="region-select"><option value="near" ${region==='near'?'selected':''}>Same region</option><option value="far" ${region==='far'?'selected':''}>Cross-region</option></select></label><div class="latency-readout"><strong>${(pool?(region==='near'?2:38):(region==='near'?24:72))} ms</strong><span>illustrative end-to-end check overhead</span><small>Connection reuse avoids a TCP handshake. Regional placement lowers distance; cross-region state raises consistency complexity.</small></div>`,
  hotkeys:`<div class="choice-row"><button class="choice ${hotScenario==='legitimate'?'selected':''}" data-hot="legitimate">Legitimate high-volume client</button><button class="choice ${hotScenario==='abuse'?'selected':''}" data-hot="abuse">Abusive traffic</button></div><div class="hotkey-visual"><span class="hot-client">${hotScenario==='legitimate'?'Analytics pipeline':'Botnet / scraper'}</span><span class="hot-arrow">→</span><span class="hot-shard">HOT SHARD <small>same client key</small></span><div class="mitigation-list">${(hotScenario==='legitimate'?['Client SDK rate smoothing','Batch requests','Premium tier / dedicated quota']:['Temporary key blocklist','DDoS edge protection','Use authenticated identity where possible']).map((item,i)=>`<span><b>0${i+1}</b>${item}</span>`).join('')}</div></div>`,
  config:`<div class="choice-row"><button class="choice ${configMode==='poll'?'selected':''}" data-config="poll">Poll gateways</button><button class="choice ${configMode==='push'?'selected':''}" data-config="push">Push updates</button></div><div class="config-timeline"><div class="config-source">RULE<br>CHANGED</div>${['GATEWAY A','GATEWAY B','GATEWAY C'].map((name,i)=>`<div class="config-gateway"><i class="${configMode==='push'?'instant':i===0?'synced':''}"></i><span>${name}</span><small>${configMode==='push'?'immediate notification':i===0?'next poll · 0s':'next poll · ≤30s'}</small></div>`).join('')}</div><p class="control-note">${configMode==='poll'?'Periodic polling plus local cache is simple; a change may take up to one poll interval to reach every gateway.':'Push can use ZooKeeper, Redis pub/sub, or a config service; it needs delivery, reconnect, and partial-update handling.'}</p>`,
  response:`<div class="response-code"><div><span>HTTP/1.1</span><b>429 Too Many Requests</b></div><code>X-RateLimit-Limit: 100</code><code>X-RateLimit-Remaining: 0</code><code>X-RateLimit-Reset: 1735689600</code><code>Retry-After: 60</code><pre>{ "error": "rate_limit_exceeded", "message": "Try again in 60 seconds." }</pre></div><p class="control-note">Fail fast for interactive APIs. Queuing rejected requests consumes resources and can trigger retries; use Retry-After to guide backoff.</p>`,
 };
 $('stage-controls').innerHTML=controls[currentStage];
 $('stage-controls').querySelectorAll('[data-placement]').forEach(button=>button.onclick=()=>{placement=button.dataset.placement;renderArchitecture();});
 $('stage-controls').querySelectorAll('[data-identity]').forEach(button=>button.onclick=()=>{identity=button.dataset.identity;renderArchitecture();});
 $('stage-controls').querySelectorAll('[data-atomic]').forEach(button=>button.onclick=()=>{atomicMode=button.dataset.atomic;renderArchitecture();});
 $('stage-controls').querySelectorAll('[data-failure]').forEach(button=>button.onclick=()=>{failureMode=button.dataset.failure;renderArchitecture();});
 $('stage-controls').querySelectorAll('[data-hot]').forEach(button=>button.onclick=()=>{hotScenario=button.dataset.hot;renderArchitecture();});
 $('stage-controls').querySelectorAll('[data-config]').forEach(button=>button.onclick=()=>{configMode=button.dataset.config;renderArchitecture();});
 if($('shard-key'))$('shard-key').onchange=event=>{shardKey=event.target.value;renderArchitecture();};
 if($('redis-outage'))$('redis-outage').onchange=event=>{outage=event.target.checked;renderArchitecture();};
 if($('connection-pool'))$('connection-pool').onchange=event=>{pool=event.target.checked;renderArchitecture();};
 if($('region-select'))$('region-select').onchange=event=>{region=event.target.value;renderArchitecture();};
}

function renderStageDetails(){
 const details={
  brief:{decision:'Identify the client, match configurable rules, and return a boolean with quota metadata. Complex analytics and long-term history stay out of scope.',tradeoff:'Assume a high-load social API: low check latency and high availability matter; slight enforcement drift across regions is acceptable.',steps:['Identify caller by user ID, IP address, or API key.','Match path and client context to policy rules.','Check and update the client’s rate state.','Allow the API call or reject with a helpful response.'],contract:'isRequestAllowed(clientId, ruleId)\n→ { passes, remaining, resetTime }'},
  placement:{decision:`Selected: ${placement==='gateway'?'API gateway / load balancer':placement==='dedicated'?'dedicated rate limiter service':'in-process limiter'}. The breakdown chooses the gateway for centralized edge protection without adding another service hop.`,tradeoff:'Gateway checks see headers, path, IP, and verified token claims. Deeper business context may require an application-level rule.',steps:['Client sends a request to the edge.','Gateway extracts identity and endpoint context.','Limiter checks shared state.','Forward allowed traffic; stop blocked requests before app servers.'],contract:'isRequestAllowed(clientId, ruleId)\n→ { passes, remaining, resetTime }'},
  identity:{decision:`Use ${identity} as the client key for this policy. In practice combine per-user, per-IP, global, and endpoint rules; block when any applicable rule is exhausted.`,tradeoff:'IP rules can group people behind NAT. Tier-specific limits need trusted context such as verified JWT claims.',steps:['Read user ID, X-Forwarded-For, or X-API-Key.','Build a stable client + rule key.','Evaluate all matching rules.','Enforce the most restrictive remaining quota.'],contract:'key = clientIdentity(request)\nrule = match(endpoint, clientTier)'},
  atomic:{decision:atomicMode==='lua'?'Run read, refill, check, spend, and expiry update in one Redis Lua script; expire buckets after an hour of inactivity.':'A Redis transaction can make writes atomic, but HMGET outside MULTI/EXEC leaves a read-modify-write race.',tradeoff:'Lua prevents same-key lost updates by serializing the whole decision. Scripts must stay short because Redis runs them atomically.',steps:['Gateway A and B receive same-key requests together.','Both read the last token in the split design.','Both may allow, then overwrite the same new state.','Move the whole decision into one atomic script.'],contract:'tokens, lastRefill = HMGET(key)\n-- read + refill + spend must be atomic\nHSET state · EXPIRE key 3600\nreturn { passes, remaining, retryAfter }'},
  scale:{decision:`Start with one shared Redis node; at the 1M checks/s target it becomes a bottleneck. The consistent-hash ring maps ${shardKey} to shard ${shardFor(shardKey)+1}.`,tradeoff:'The breakdown estimates roughly 50–100k checks/s per node for this read/write path. Shards spread clients; one very hot key still has one owner.',steps:['Extract user, IP, or API key.','Hash the stable limiter key onto the ring.','Route to its next shard owner.','Scale horizontally with Redis Cluster partitions.'],contract:'shard = cluster.route(hash(clientId))\natomicCheck(shard, clientId, rule)'},
  availability:{decision:outage?(failureMode==='open'?'Fail open: bypass the check and keep the API reachable.':'Fail closed: reject while shared state is unavailable.'):'Replicate each Redis primary and promote a replica after failure. Current policy: fail closed.',tradeoff:'Fail-open protects availability but can expose the backend to overload. Fail-closed protects downstream systems but interrupts healthy requests.',steps:['Gateway cannot reach a Redis shard.','Apply explicit open or closed policy.','Use replica promotion to restore shard service.','Monitor shard health, latency, and limiter outcomes.'],contract:'if redisUnavailable:\n    failOpen ? forward() : return 503'},
  latency:{decision:`${pool?'Persistent pooled':'New per-request'} connections in a ${region==='near'?'nearby':'distant'} region keep each check ${pool?(region==='near'?'low latency':'network-bound'):'handshake-heavy'}.`,tradeoff:'Connection pooling removes repeat setup; regional deployment reduces network distance but may accept eventual consistency between regions.',steps:['Reuse persistent Redis connections.','Keep gateway and Redis close to the caller.','Measure check latency against the 10ms budget.','Add caching or batching only when the measured bottleneck needs it.'],contract:'connection = pool.acquire(region)\nresult = atomicCheck(connection, key)'},
  hotkeys:{decision:hotScenario==='legitimate'?'Smooth legitimate volume with client SDKs, batching, higher tiers, or dedicated capacity.':'Use temporary blocklists and edge DDoS protection before abusive traffic overloads a shard.',tradeoff:'One client key must stay together for correctness. High volume on that key is not solved by adding ordinary shards.',steps:['Detect concentrated requests on a client key.','Decide if the pattern is legitimate or abusive.','Batch / smooth legitimate calls or block attacks.','Prefer authenticated quotas over broad IP limits where possible.'],contract:'if repeated429(key):\n    blocklist.add(key, ttl)\nelse: applyClientGuidance()'},
  config:{decision:configMode==='poll'?'Gateways poll and cache config every 30 seconds.':'Push changed rules through ZooKeeper, Redis pub/sub, or a config service.',tradeoff:'Polling adds bounded update delay; pushing adds delivery, reconnect, and partial rollout complexity.',steps:['Operator changes limit policy.','Config service stores the rule.','Gateways refresh cached policy.','Emergency changes may justify push delivery.'],contract:'rules = localConfigCache.get(ruleId)\n-- refresh by poll or push notification'},
  response:{decision:'Return 429 immediately with the limit, remaining quota, reset time, and Retry-After so clients can use backoff.',tradeoff:'Interactive APIs usually reject quickly. Queuing can consume resources, increase latency, and cause duplicate retries.',steps:['Reject the request as soon as the rule is exhausted.','Set X-RateLimit-Limit and Remaining.','Set reset time and Retry-After.','Client waits before retrying.'],contract:'HTTP/1.1 429 Too Many Requests\nX-RateLimit-Remaining: 0\nRetry-After: 60'},
 }[currentStage];
 $('stage-decision').textContent=details.decision;$('stage-tradeoff').textContent=details.tradeoff;$('stage-detail-title').textContent=currentStage==='atomic'?'The race, then the fix':currentStage==='availability'?'When Redis is down':'What happens';
 $('stage-steps').replaceChildren(...details.steps.map((text,i)=>{const row=document.createElement('div');row.innerHTML=`<b>0${i+1}</b><span>${text}</span>`;return row;}));$('stage-contract').textContent=details.contract;
 if(architectureHighlight)architectureHighlight(currentStage==='atomic'?3:currentStage==='scale'?2:currentStage==='response'?5:currentStage==='identity'?0:1);
}

function hashPosition(key){let hash=2166136261;for(const char of key)hash=Math.imul(hash^char.charCodeAt(0),16777619);return (hash>>>0)/4294967296;}
function shardFor(key){const position=hashPosition(key),owner=[0.12,0.36,0.62,0.86].findIndex(slot=>slot>=position);return owner<0?0:owner;}

document.addEventListener('keydown',event=>{
 if(event.target.closest('input,select,textarea,button,[contenteditable]')||$('algorithms-view').hidden)return;
 if(event.key==='ArrowLeft')$('back').click();if(event.key==='ArrowRight')$('step').click();if(event.key.toLowerCase()==='r')$('restart').click();
});

renderArchitecture();
for(const tablist of document.querySelectorAll('[role="tablist"]')){
 const tabs=[...tablist.querySelectorAll('[role="tab"]')];
 for(const tab of tabs)tab.tabIndex=tab.getAttribute('aria-selected')==='true'?0:-1;
 tablist.addEventListener('click',event=>{const chosen=event.target.closest('[role="tab"]');if(chosen)for(const tab of tabs)tab.tabIndex=tab===chosen?0:-1;});
 tablist.addEventListener('keydown',event=>{const current=tabs.indexOf(event.target.closest('[role="tab"]'));if(current<0)return;const next=event.key==='ArrowRight'||event.key==='ArrowDown'?(current+1)%tabs.length:event.key==='ArrowLeft'||event.key==='ArrowUp'?(current-1+tabs.length)%tabs.length:event.key==='Home'?0:event.key==='End'?tabs.length-1:-1;if(next>=0){event.preventDefault();tabs[next].focus();tabs[next].click();}});
}
