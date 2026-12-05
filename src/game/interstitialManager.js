/** App-scoped interstitial lifecycle. Dependencies injected for deterministic tests. */
export function createInterstitialManager({prepare,createAd,now=Date.now,schedule=setTimeout,cancel=clearTimeout,log=()=>{}}){
  const maxAge=55*60*1000;
  let state='idle', active=false, foreground=true, enabled=true, ad=null, listeners=[], retry=null, expiry=null, opening=null, loadedAt=0, failures=0, generation=0, finish=null, completions=0;
  function clearRetry(){if(retry!==null){cancel(retry);retry=null;}}
  function clearExpiry(){if(expiry!==null){cancel(expiry);expiry=null;}}
  function clearOpening(){if(opening!==null){cancel(opening);opening=null;}}
  function discard(){
    generation++;clearExpiry();clearOpening();
    for(const unsub of listeners){try{unsub();}catch(error){log('listener cleanup failed',error);}}
    listeners=[];ad=null;loadedAt=0;state='idle';
  }
  function finishLevel(){const done=finish;finish=null;done?.();}
  function retryLater(){
    clearRetry();
    if(!active||!foreground||!enabled)return;
    const delay=Math.min(300000,30000*2**Math.min(Math.max(failures-1,0),4));
    log('retry scheduled',{delay,failures});
    retry=schedule(()=>{retry=null;void preload();},delay);
  }
  function failed(error){log('ad failed',error);failures++;discard();finishLevel();retryLater();}
  function expire(){if(state==='ready'){log('cached ad expired');discard();void preload();}}
  async function preload(){
    if(!active||!foreground||!enabled||state!=='idle'||retry!==null)return;
    state='preparing';const id=++generation;
    try{
      const allowed=await prepare();
      if(id!==generation)return;
      if(!allowed||!active||!foreground||!enabled){state='idle';log('request skipped: consent or activity');return;}
      ad=createAd();
      if(!ad){state='idle';log('missing ad unit');return;}
      state='loading';
      const listen=(event,callback)=>listeners.push(ad.on(event,callback));
      listen('loaded',()=>{if(id!==generation||state!=='loading')return;state='ready';loadedAt=now();failures=0;log('loaded');expiry=schedule(expire,maxAge);});
      listen('opened',()=>{if(id===generation&&state==='showing'){clearOpening();log('opened');}});
      listen('impression',()=>{if(id===generation)log('impression');});
      listen('closed',()=>{if(id!==generation||state!=='showing')return;log('closed');discard();finishLevel();void preload();});
      listen('error',error=>{if(id===generation)failed(error);});
      log('request');ad.load();
    }catch(error){if(id===generation)failed(error);}
  }
  function resume(){if(state==='ready'&&now()-loadedAt>=maxAge)expire();else if(failures&&state==='idle'&&retry===null)retryLater();else void preload();}
  function setActive(value){active=value;if(value)resume();else clearRetry();}
  function setForeground(value){foreground=value;if(value)resume();else clearRetry();}
  function setEnabled(value){enabled=value;if(!value){clearRetry();if(state!=='showing')discard();}else resume();}
  function completeLevel(level,done){
    completions++;
    if(state==='ready'&&now()-loadedAt>=maxAge)expire();
    if(level%3!==0||completions<3||state!=='ready'||!ad||!foreground||!enabled){
      log('skipped',{level,state,completions});done();resume();return;
    }
    const id=generation;const current=ad;completions=0;state='showing';finish=done;clearExpiry();
    log('show requested',{level});
    opening=schedule(()=>{if(id===generation&&state==='showing')failed(new Error('Ad opening timed out'));},20000);
    try{Promise.resolve(current.show()).catch(error=>{if(id===generation&&state==='showing')failed(error);});}
    catch(error){if(id===generation)failed(error);}
  }
  return {setActive,setForeground,setEnabled,completeLevel,getState:()=>state};
}
