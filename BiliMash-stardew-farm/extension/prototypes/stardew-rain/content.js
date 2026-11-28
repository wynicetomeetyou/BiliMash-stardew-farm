/* Ordinary video-page adapter: original conservative clock, per-round rewards. */
(() => {
  'use strict';
  if (window.top !== window || globalThis.__biliMashRainPrototype) return;
  globalThis.__biliMashRainPrototype = true;
  const SCOPE = 'bilimash-rain-prototype', clock = BiliMashRainClock.create();
  let route = '', video = null, source = '', events = null, running = false, blocked = false;
  let current = null, timer = null, error = '', reason = '等待播放器';
  const sessions = new Set();
  let roundId=null, ledger={videos:{}}, syncId=0, progress=null;
  async function syncRound() {
    const request=++syncId;
    try {
      const result=await chrome.runtime.sendMessage({scope:SCOPE,action:'get'});
      if(request!==syncId)return;
      if(!result?.ok)throw Error(result?.error||'无法读取本局雨水');
      ledger=result.state;
      if(roundId!==ledger.roundId){
        roundId=ledger.roundId;sessions.clear();reset();
        // Keep the media identity and SPA old-source quarantine. A new round
        // replaces accounting only; it is not proof that a new BV has loaded.
        const info=routeInfo();
        current=roundId&&info?.key===route?makeSession(info.bvid):null;
      }
      error='';
    }catch(e){if(request===syncId)error=e.message;}
    paint();
  }
  function paint() {
    const info=routeInfo();
    if(!info){progress?.remove();progress=null;return;}
    const badge=document.querySelector('#bilicraft-root')?.shadowRoot?.querySelector('.badge');
    if(!badge)return;
    if(!progress){progress=document.createElement('p');progress.className='rain-watch-status';progress.style.cssText='margin:4px 0 0;max-width:230px;font-size:12px;line-height:1.5';badge.append(progress);}
    const text=error||'回农场点右上角「下雨」即可浇水，无需观看时长。';
    if(progress.textContent!==text)progress.textContent=text;
  }
  chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes['bilimash.rain.prototype.v1'])void syncRound();});
  function routeInfo() {
    const bvid = BiliMashRainClock.videoId(location.href);
    return bvid ? {bvid,key:bvid+':'+(new URL(location.href).searchParams.get('p') || '1')} : null;
  }
  function mainMedia() {
    const nodes = [...document.querySelectorAll('#bilibili-player video,.bpx-player-container video')].filter(n =>
      n instanceof HTMLMediaElement && n.isConnected && n.getBoundingClientRect().width > 0 && n.getBoundingClientRect().height > 0 && getComputedStyle(n).visibility!=='hidden' && getComputedStyle(n).display!=='none');
    return nodes.length === 1 ? nodes[0] : null;
  }
  function makeSession(bvid) {
    const s = {bvid,roundId,id:crypto.randomUUID(),seq:0,buffer:0,pending:null,sending:false,awarded:!!ledger.videos[bvid]?.reward};
    sessions.add(s); return s;
  }
  async function flush(s,force=false) {
    if (!s || s.roundId!==roundId || !roundId || s.sending || s.awarded || (!s.pending && s.buffer < (force?1:1000))) return;
    if (!s.pending) s.pending = {scope:SCOPE,action:'credit',roundId:s.roundId,bvid:s.bvid,session:s.id,seq:s.seq+1,elapsedMs:Math.min(1000,Math.floor(s.buffer))};
    const pending = s.pending; s.sending = true;
    try {
      const result = await chrome.runtime.sendMessage(pending);
      if(s.roundId!==roundId)return;
      if (!result?.ok) throw Error(result?.error || '保存失败');
      s.seq = pending.seq; s.buffer -= pending.elapsedMs; s.pending = null;
      s.awarded = !!result.state.videos[s.bvid]?.reward;
      error = '';
      if (s.awarded) { s.buffer = 0; sessions.delete(s); }
      else if (s!==current && s.buffer<1) sessions.delete(s);
    } catch (e) { if(s.roundId===roundId){error = e.message;if(e.message.includes('重新开局'))void syncRound();} }
    finally { s.sending = false; }
  }
  function reset() { clock.reset(); }
  function bind(next,routeChanged) {
    const old = video, oldSource = source;
    events?.abort(); events = null; reset(); video = next; source = next?.currentSrc || '';
    // Same element/source under a new route may still be the OLD video.
    blocked = !!(routeChanged && old && next===old && source===oldSource);
    running = !!next && !next.paused && !next.seeking && next.readyState>=3;
    if (!next) return;
    events = new AbortController();
    for (const type of ['playing','pause','waiting','seeking','seeked','ended','emptied','loadedmetadata','ratechange','error']) next.addEventListener(type,() => {
      reset();
      if (type==='emptied') blocked=true;
      if (type==='loadedmetadata') blocked=false;
      if (type==='playing' || type==='seeked' || type==='ratechange' || type==='loadedmetadata') running=!next.paused&&!next.seeking&&next.readyState>=3;
      else running=false;
      void flush(current,true);
    },{signal:events.signal});
  }
  function tick() {
    const info = routeInfo(), nextRoute = info?.key || '', nextVideo = info ? mainMedia() : null;
    const routeChanged = nextRoute !== route;
    if (routeChanged) {
      void flush(current,true); route = nextRoute; current = info && roundId ? makeSession(info.bvid) : null;
    }
    if (routeChanged || nextVideo !== video) bind(nextVideo,routeChanged);
    if (video && source !== video.currentSrc) { source=video.currentSrc;blocked=false;running=!video.paused;reset(); }
    if (!info) reason='非普通视频详情页，不计时';
    else if (!video) reason='未找到唯一的主 HTML5 播放器';
    else if (blocked) reason='等待新视频加载，旧播放器不计时';
    else if (current?.awarded) reason='此视频已获得一次下雨奖励';
    else if (video.seeking) reason='正在跳转进度，不计时';
    else if (video.paused || video.ended) reason='已暂停或结束，不计时';
    else if (!running || video.readyState<3) reason='正在缓冲，不计时';
    else reason='正在有效播放';
    if (video && current && !current.awarded) current.buffer += clock.sample({now:performance.now(),time:video.currentTime,rate:video.playbackRate,paused:video.paused,seeking:video.seeking,ended:video.ended,ready:video.readyState,playing:running&&!blocked,identity:route});
    if (info) for (const s of sessions) void flush(s,s!==current);
    paint();
  }
  function start() { if (!timer) { tick();timer=setInterval(tick,250); } }
  window.addEventListener('pagehide',() => {clearInterval(timer);timer=null;reset();for(const s of sessions)void flush(s,true);});
  window.addEventListener('pageshow',start);
  window.addEventListener('popstate',tick);
  window.navigation?.addEventListener('navigatesuccess',tick);
  chrome.runtime.onMessage.addListener((message,sender,respond) => {
    if (message?.scope !== SCOPE || message.action !== 'status') return;
    tick();respond({bvid:current?.bvid || null,reason,error,uncommittedMs:Math.floor(current?.buffer || 0),media:video?{paused:video.paused,seeking:video.seeking,time:video.currentTime,rate:video.playbackRate}:null});
  });
  void syncRound().then(start);
})();
