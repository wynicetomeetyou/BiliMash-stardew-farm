/* Per-round watching rewards, serialized with farming and inventory writes. */
(() => {
  'use strict';
  const KEY = 'bilimash.rain.prototype.v1', SCOPE = 'bilimash-rain-prototype', LIMIT = 30000;
  const empty = (roundId=null) => ({version:2,roundId,videos:{}});
  const integer = (n,min,max=Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n>=min && n<=max;
  async function read() {
    const saved = (await chrome.storage.local.get(KEY))[KEY];
    if (saved === undefined) return empty();
    if (saved?.version !== 2 || typeof saved.roundId!=='string' || !/^[a-zA-Z0-9-]{16,80}$/.test(saved.roundId) || !saved.videos || Array.isArray(saved.videos) || typeof saved.videos !== 'object') throw Error('雨水记录无效，请回首页开始新一局');
    for (const [bv,row] of Object.entries(saved.videos)) {
      if (!/^BV[0-9A-Za-z]{10}$/.test(bv) || !integer(row?.watchedMs,0,LIMIT) || !row.sessions || typeof row.sessions !== 'object' || Array.isArray(row.sessions) ||
          Object.entries(row.sessions).some(([id,seq]) => !/^[a-zA-Z0-9-]{16,80}$/.test(id) || !integer(seq,1)) ||
          (row.reward !== null && (row.watchedMs!==LIMIT || row.reward?.id!==`rain:${bv}` || row.reward?.kind!=='rain' || !['pending','spent'].includes(row.reward?.status) || !integer(row.reward?.awardedAt,0))) ||
          (row.watchedMs===LIMIT && !row.reward) || !row.owner || typeof row.owner.session!=='string' || !integer(row.owner.until,0)) throw Error('本局雨水记录无效，请回首页开始新一局');
    }
    return saved;
  }
  async function handle(message,sender) {
    if (sender.id !== chrome.runtime.id) throw Error('无效的扩展来源');
    const state = await read();
    if (message.action === 'get') return {ok:true,state};
    if (!state.roundId || message.roundId!==state.roundId) throw Error('农场已重新开局，请等待本局计时同步');
    if (message.action !== 'credit' || !Number.isInteger(sender.tab?.id) || sender.frameId !== 0 || !BiliMashRainClock.videoId(sender.url)) throw Error('仅接受普通视频详情页的播放计时');
    const {bvid,session,seq,elapsedMs} = message;
    if (!/^BV[0-9A-Za-z]{10}$/.test(bvid) || typeof session!=='string' || !/^[a-zA-Z0-9-]{16,80}$/.test(session) || !integer(seq,1) || !integer(elapsedMs,1,1000)) throw Error('无效的播放计时片段');
    let row = state.videos[bvid];
    if (!row) {
      if (Object.keys(state.videos).length >= 500) throw Error('本局观看记录已达500条上限；开始新一局会清空本局进度和雨水');
      row = state.videos[bvid] = {watchedMs:0,reward:null,sessions:{},owner:{session:'',until:0}};
    }
    const previous = row.sessions[session] || 0;
    if (row.reward || seq <= previous) return {ok:true,state};
    if (seq !== previous + 1) throw Error('播放片段顺序不连续');
    if (!previous && Object.keys(row.sessions).length>=256) throw Error('此视频本局计时会话已达上限，可观看另一条视频');
    row.sessions[session] = seq;
    const now = Date.now();
    // A short per-BV lease prevents two simultaneously playing tabs from
    // reaching 30 seconds in 15 seconds. Rejected overlap is never backfilled.
    if (row.owner.session === session || row.owner.tabId === sender.tab.id || now >= row.owner.until) {
      row.owner = {session,tabId:sender.tab.id,until:now+2500};
      row.watchedMs = Math.min(LIMIT,row.watchedMs+elapsedMs);
      if (row.watchedMs === LIMIT) row.reward = {id:`rain:${bvid}`,bvid,kind:'rain',status:'pending',awardedAt:now};
    }
    await chrome.storage.local.set({[KEY]:state});
    return {ok:true,state};
  }
  BiliMashFarmStore.registerRain({key:KEY,
    prepareReset:async()=>({key:KEY,state:empty(crypto.randomUUID())}),
    async consume(roundId,rewardId) {
      const state=await read();
      if(!state.roundId||roundId!==state.roundId)throw Error('农场已重新开局，旧雨水不能使用');
      const row=Object.values(state.videos).find(row=>row.reward?.id===rewardId);
      if(!row||row.reward.status!=='pending')throw Error('这份雨水已使用或尚未获得');
      row.reward.status='spent';return state;
    }
  });
  chrome.runtime.onMessage.addListener((message,sender,respond) => {
    if (message?.scope !== SCOPE) return;
    const job = BiliMashFarmStore.transact(() => handle(message,sender));
    job.then(respond,error => respond({ok:false,error:error.message}));
    return true;
  });
})();
