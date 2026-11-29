export const WINDOW=10,LIMIT=4,CAPACITY=4,REFILL_RATE=0.5;
export const EXAMPLES={
  boundary:[0,1,8,9,10,10,10,11],
  steady:[0,2,4,6,8,10,12,14],
  recovery:[0,1,2,3,4,12,13,14,15],
};
export const ALGORITHMS=['fixed','log','counter','token'];

export function validateTimes(times){
  if(!Array.isArray(times)||times.length>24||times.some((t,i)=>!Number.isFinite(t)||t<0||t>120||(i>0&&t<times[i-1])))throw new Error('Use up to 24 nonnegative request times in ascending order (0–120 seconds).');
  return [...times];
}

export function* rateLimiterSteps(kind,input){
  if(!ALGORITHMS.includes(kind))throw new Error('Choose fixed, log, counter, or token.');
  const times=validateTimes(input),records=[],data={windowStart:0,count:0,timestamps:[],previousWindow:null,previousCount:0,currentWindow:0,currentCount:0,tokens:CAPACITY,lastRefill:times[0]??0};
  let index=-1,now=0,expired=[],decision=null,estimate=null,weight=0,refilled=0;
  const copy=()=>({type:'',kind,phase:'',line:0,message:'',index,now,request:times[index]??null,times:[...times],records:records.map(record=>({...record})),data:{...data,timestamps:[...data.timestamps]},expired:[...expired],decision:decision&&{...decision},estimate,weight,refilled});
  const emit=(type,phase,line,message)=>{const s=copy();s.type=type;s.phase=phase;s.line=line;s.message=message;return s;};
  yield emit('start','initialize',0,`Ready. Limit ${LIMIT} requests per ${WINDOW}-second window. Step through ${times.length} requests.`);
  for(index=0;index<times.length;index++){
    now=times[index];expired=[];decision=null;estimate=null;weight=0;refilled=0;
    yield emit('arrive','arrive',0,`Request ${index+1} arrives at t=${now}s.`);
    if(kind==='fixed'){
      const start=Math.floor(now/WINDOW)*WINDOW;
      if(start!==data.windowStart){data.windowStart=start;data.count=0;yield emit('refresh','window',3,`Fixed window rolls over at t=${start}s. The counter resets to 0.`);}
      decision={passes:data.count<LIMIT,remaining:Math.max(0,LIMIT-data.count-(data.count<LIMIT?1:0)),resetAt:data.windowStart+WINDOW};
      yield emit('check','check',4,`Check ${data.count} used < ${LIMIT}: ${decision.passes?'yes':'no'}.`);
      if(decision.passes)data.count++;
    }else if(kind==='log'){
      expired=data.timestamps.filter(time=>now-time>=WINDOW);
      if(expired.length){data.timestamps=data.timestamps.filter(time=>now-time<WINDOW);yield emit('expire','expire',1,`Remove ${expired.length} timestamp${expired.length===1?'':'s'} at least ${WINDOW}s old.`);}
      decision={passes:data.timestamps.length<LIMIT,remaining:Math.max(0,LIMIT-data.timestamps.length-(data.timestamps.length<LIMIT?1:0)),resetAt:data.timestamps.length?data.timestamps[0]+WINDOW:now+WINDOW};
      yield emit('check','check',2,`Exact last-${WINDOW}s count is ${data.timestamps.length}; allow below ${LIMIT}.`);
      if(decision.passes)data.timestamps.push(now);
    }else if(kind==='counter'){
      const window=Math.floor(now/WINDOW);
      if(window!==data.currentWindow){data.previousWindow=window-1;data.previousCount=window===data.currentWindow+1?data.currentCount:0;data.currentWindow=window;data.currentCount=0;yield emit('refresh','window',4,`Move to window ${window}. Keep the prior count (${data.previousCount}); clear the new current count.`);}
      const elapsed=now%WINDOW;weight=(WINDOW-elapsed)/WINDOW;estimate=data.previousCount*weight+data.currentCount;
      const passes=estimate<LIMIT;
      decision={passes,remaining:passes?Math.max(0,Math.ceil(LIMIT-estimate-1)):0,resetAt:(data.currentWindow+1)*WINDOW};
      yield emit('check','check',8,`Estimate ${data.previousCount} × ${weight.toFixed(2)} + ${data.currentCount} = ${estimate.toFixed(2)}; allow below ${LIMIT}.`);
      if(decision.passes)data.currentCount++;
    }else{
      const before=data.tokens,elapsed=now-data.lastRefill;refilled=elapsed*REFILL_RATE;data.tokens=Math.min(CAPACITY,data.tokens+refilled);data.lastRefill=now;
      yield emit('refill','refill',2,`Refill for ${elapsed}s: +${refilled.toFixed(2)} token${refilled===1?'':'s'}, capped at ${CAPACITY}.`);
      decision={passes:data.tokens>=1,remaining:Math.floor(data.tokens)-(data.tokens>=1?1:0),retryAfter:data.tokens>=1?0:(1-data.tokens)/REFILL_RATE};
      estimate=before;
      yield emit('check','check',3,`Bucket has ${data.tokens.toFixed(2)} token${data.tokens===1?'':'s'}; ${decision.passes?'spend one':'wait for refill'}.`);
      if(decision.passes)data.tokens--;
    }
    records.push({index,at:now,passes:decision.passes});
    const verdictLine={fixed:decision.passes?6:8,log:decision.passes?4:6,counter:decision.passes?10:12,token:decision.passes?5:7}[kind];
    yield emit('verdict','verdict',verdictLine,decision.passes?`ALLOW. ${decision.remaining} request${decision.remaining===1?'':'s'} remain after this check.`:`DENY. Return 429; retry after ${kind==='token'?decision.retryAfter.toFixed(1)+'s':Math.max(0,decision.resetAt-now).toFixed(0)+'s'}.`);
  }
  yield emit('done','done',5,`Complete. ${records.filter(record=>record.passes).length} allowed · ${records.filter(record=>!record.passes).length} denied.`);
}
