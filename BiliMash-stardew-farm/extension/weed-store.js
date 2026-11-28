/* Weed records are separate from crops and inventory, on their shared worker queue. */
(() => {
  'use strict';
  if (globalThis.BiliMashWeedStore) return;
  const KEY='bilimash.weeds.v1', SCOPE='bilimash-weeds-store', INVENTORY='bilicraft.v1';
  const BV=/^BV[0-9A-Za-z]{10}$/;
  const empty=()=>({version:1,revision:0,keywords:[],cleared:[]});
  const integer=value=>Number.isSafeInteger(value)&&value>=0;
  const normalized=value=>value.normalize('NFKC').trim().toLowerCase();
  function keys(value,names) {
    return value&&typeof value==='object'&&!Array.isArray(value)&&
      Object.keys(value).length===names.length&&names.every(key=>Object.hasOwn(value,key));
  }
  function keywords(values) {
    if(!Array.isArray(values)||values.some(value=>typeof value!=='string'||value.length>80)) {
      throw Error('关键词最多 50 条，每条最多 80 个字符');
    }
    const result=[...new Set(values.map(normalized).filter(Boolean))];
    if(result.length>50) throw Error('关键词最多 50 条，每条最多 80 个字符');
    if(result.some(value=>value.length>80)) throw Error('规范化后的关键词超过 80 个字符');
    return result;
  }
  function bvidFromURL(value) {
    if(typeof value!=='string') return null;
    try {
      const url=new URL(value);
      if(url.protocol!=='https:'||!['www.bilibili.com','bilibili.com'].includes(url.hostname)||url.port||url.username||url.password) return null;
      return /^\/video\/(BV[0-9A-Za-z]{10})\/?$/.exec(url.pathname)?.[1]||null;
    } catch { return null; }
  }
  function validate(state) {
    const optional=['marked','lastBatch','recommendations','cutOrder'].filter(key=>Object.hasOwn(state||{},key));
    if(!keys(state,['version','revision','keywords','cleared',...optional])||state.version!==1||!integer(state.revision)||
      !Array.isArray(state.cleared)||state.cleared.length>200) throw Error('除草存档无效，原始数据已保留');
    if(Object.hasOwn(state,'marked')&&(!Array.isArray(state.marked)||state.marked.length>200||state.marked.some(bv=>typeof bv!=='string'||!BV.test(bv))||new Set(state.marked).size!==state.marked.length))throw Error('视频标记无效，原始数据已保留');
    if(Object.hasOwn(state,'lastBatch')&&(!Array.isArray(state.lastBatch)||state.lastBatch.length>200||state.lastBatch.some(bv=>!state.marked?.includes(bv))||new Set(state.lastBatch).size!==state.lastBatch.length))throw Error('批量标记记录无效，原始数据已保留');
    const normalizedKeywords=keywords(state.keywords);
    if(JSON.stringify(normalizedKeywords)!==JSON.stringify(state.keywords)) throw Error('除草关键词存档无效，原始数据已保留');
    const seen=new Set();
    for(const video of state.cleared) {
      const data=BiliMashFarmStore.videoMetadata(video);
      if(!keys(video,Object.keys(data))||seen.has(data.bvid)) throw Error('已清理视频存档无效，原始数据已保留');
      seen.add(data.bvid);
    }
    if(Object.hasOwn(state,'recommendations')){
      const r=state.recommendations;
      if(!keys(r,['marked','cleared','lastBatch'])||!Array.isArray(r.marked)||!Array.isArray(r.cleared)||!Array.isArray(r.lastBatch)||r.marked.length+r.cleared.length>200)throw Error('推荐卡片除草存档无效');
      for(const list of [r.marked,r.cleared]){for(const card of list)BiliMashRecommendationRecords.validate(card);if(new Set(list.map(c=>c.key)).size!==list.length)throw Error('推荐卡片记录重复');}
      if(r.marked.some(c=>r.cleared.some(v=>v.key===c.key))||new Set(r.lastBatch).size!==r.lastBatch.length||r.lastBatch.some(key=>!r.marked.some(c=>c.key===key)))throw Error('推荐卡片批次无效');
    }
    if(Object.hasOwn(state,'cutOrder')&&(!Array.isArray(state.cutOrder)||new Set(state.cutOrder).size!==state.cutOrder.length||JSON.stringify([...state.cutOrder].sort())!==JSON.stringify([...state.cleared.map(c=>c.bvid),...(state.recommendations?.cleared||[]).map(c=>c.key)].sort())))throw Error('除草顺序记录无效');
    return state;
  }
  async function read() {
    const saved=(await chrome.storage.local.get(KEY))[KEY];
    return saved===undefined?empty():validate(structuredClone(saved));
  }
  function advance(state) {
    if(state.revision===Number.MAX_SAFE_INTEGER) throw Error('除草存档版本已达上限');
    state.revision++;
  }
  async function assertAvailable(bvid) {
    if(typeof bvid!=='string'||!BV.test(bvid)) return;
    const state=await read();
    if(state.cleared.some(video=>video.bvid===bvid)||state.recommendations?.cleared.some(c=>BiliMashRecommendationRecords.bvid(c.url)===bvid)) throw Error('这个视频已被除草清理，请先撤销');
  }
  async function prepareReset({preservePreferences=false}={}) {
    // Explicit restore repairs malformed saves without accepting unsafe revision arithmetic.
    const previous=(await chrome.storage.local.get(KEY))[KEY];
    const state={...empty(),revision:integer(previous?.revision)?previous.revision:0};
    if(preservePreferences&&previous?.keywords) {
      try { state.keywords=keywords(previous.keywords); } catch { /* Invalid settings cannot block a fresh round. */ }
    }
    advance(state);
    return {key:KEY,state};
  }
  async function act(message) {
    const state=await read();
    if(message.action==='get') return {ok:true,state:structuredClone(state)};
    if(!integer(message.revision)||message.revision!==state.revision) throw Error('除草状态已变化，请等待同步后重试');
    if(message.action==='setKeywords') {
      state.keywords=keywords(message.keywords);
    } else if(message.action==='mark') {
      const video=BiliMashFarmStore.videoMetadata(message.video);
      await assertUnowned(video.bvid);
      if(state.cleared.some(item=>item.bvid===video.bvid))throw Error('这个视频已被除草清理');
      if(state.marked?.includes(video.bvid))throw Error('这条视频已经标记为杂草');
      if((state.marked?.length||0)>=200)throw Error('本局标记已达200条，请先取消标记或清理');
      state.marked=[...(state.marked||[]),video.bvid];
    } else if(message.action==='markBatch'||message.action==='markAI') {
      const extras=message.action==='markAI'?message.targets:[];
      if(!Array.isArray(message.videos)||!Array.isArray(extras)||!message.videos.length&&!extras.length||message.videos.length+extras.length>200)throw Error('每次只能确认 1 至 200 条预览卡片');
      // Validate the entire request before changing state. Ownership is read inside
      // the same worker queue used by farming and native video collection.
      const videos=message.videos.map(video=>BiliMashFarmStore.videoMetadata(video));
      const targets=extras.map(c=>BiliMashRecommendationRecords.validate(c));
      if(new Set(targets.map(c=>c.key)).size!==targets.length)throw Error('预览卡片不能重复');
      if(new Set(videos.map(video=>video.bvid)).size!==videos.length)throw Error('预览视频不能重复');
      const protection=await protectedVideos(),marked=new Set(state.marked||[]),cleared=new Set(state.cleared.map(video=>video.bvid));
      const added=videos.map(video=>video.bvid).filter(bvid=>!marked.has(bvid)&&!cleared.has(bvid)&&!protection.fields.has(bvid)&&!protection.collected.has(bvid));
      const r=state.recommendations||{marked:[],cleared:[],lastBatch:[]};
      const extraAdded=targets.filter(c=>!r.marked.some(v=>v.key===c.key)&&!r.cleared.some(v=>v.key===c.key)&&!protection.targets.has(c.url)&&!protection.fields.has(BiliMashRecommendationRecords.bvid(c.url))&&!protection.collected.has(BiliMashRecommendationRecords.bvid(c.url)));
      if(!added.length&&!extraAdded.length)throw Error('预览中的视频已经变化、受保护或已被标记，请重新预览');
      if(marked.size+added.length>200)throw Error('本局标记最多 200 条，请先取消标记或清理');
      state.marked=[...marked,...added];state.lastBatch=added;
      if(extraAdded.length+r.marked.length+r.cleared.length>200)throw Error('推荐卡片记录最多 200 条，请先撤销或清理');
      if(state.recommendations||extraAdded.length)state.recommendations={...r,marked:[...r.marked,...extraAdded],lastBatch:extraAdded.map(c=>c.key)};
    } else if(message.action==='unmarkBatch') {
      if(!state.lastBatch?.length&&!state.recommendations?.lastBatch.length)throw Error('没有可撤销的批量标记');
      const batch=new Set(state.lastBatch);state.marked=(state.marked||[]).filter(bvid=>!batch.has(bvid));state.lastBatch=[];
      if(state.recommendations){const r=state.recommendations;r.marked=r.marked.filter(c=>!r.lastBatch.includes(c.key));r.lastBatch=[];}
    } else if(message.action==='clearTarget') {
      const target=BiliMashRecommendationRecords.validate(message.target),r=state.recommendations;
      if(!r?.marked.some(c=>c.key===target.key)||r.cleared.some(c=>c.key===target.key))throw Error('这张卡片没有待清理标记');
      await assertUnowned(BiliMashRecommendationRecords.bvid(target.url));
      if((await protectedVideos()).targets.has(target.url))throw Error('这张卡片已在背包或页面中，不能除草');
      state.cutOrder||=state.cleared.map(c=>c.bvid);state.cutOrder.push(target.key);
      r.marked=r.marked.filter(c=>c.key!==target.key);r.cleared.push(target);
    } else if(message.action==='undoTarget') {
      const r=state.recommendations;
      if(typeof message.key!=='string'||!r?.cleared.some(c=>c.key===message.key))throw Error('这张卡片已经恢复');
      r.cleared=r.cleared.filter(c=>c.key!==message.key);
    } else if(message.action==='unmarkTarget') {
      const r=state.recommendations;
      if(typeof message.key!=='string'||!r?.marked.some(c=>c.key===message.key))throw Error('这张卡片没有待清理标记');
      r.marked=r.marked.filter(c=>c.key!==message.key);
    } else if(message.action==='unmark') {
      if(typeof message.bvid!=='string'||!BV.test(message.bvid)||!state.marked?.includes(message.bvid))throw Error('这条视频没有待清理标记');
      state.marked=state.marked.filter(bv=>bv!==message.bvid);
    } else if(message.action==='clear') {
      const video=BiliMashFarmStore.videoMetadata(message.video);
      if(!state.marked?.includes(video.bvid)&&!state.keywords.some(keyword=>normalized(video.title).includes(keyword))) throw Error('视频标题未匹配当前关键词');
      if(state.cleared.some(item=>item.bvid===video.bvid)) throw Error('这个视频已被除草清理');
      if(state.cleared.length>=200) throw Error('已清理 200 个视频，请先撤销或恢复页面');
      await assertUnowned(video.bvid);
      state.cleared.push(video);
      if(state.cutOrder)state.cutOrder.push(video.bvid);
      if(state.marked)state.marked=state.marked.filter(bv=>bv!==video.bvid);
    } else if(message.action==='undo') {
      if(typeof message.bvid!=='string'||!BV.test(message.bvid)) throw Error('无效的视频标识');
      const index=state.cleared.findIndex(video=>video.bvid===message.bvid);
      if(index<0) throw Error('这个视频已经恢复');
      state.cleared.splice(index,1);
    } else throw Error('未知的除草操作');
    if(state.lastBatch)state.lastBatch=state.lastBatch.filter(bvid=>state.marked?.includes(bvid));
    if(state.recommendations){const r=state.recommendations;r.lastBatch=r.lastBatch.filter(key=>r.marked.some(c=>c.key===key));}
    if(state.cutOrder)state.cutOrder=state.cutOrder.filter(key=>state.cleared.some(c=>c.bvid===key)||state.recommendations?.cleared.some(c=>c.key===key));
    advance(state);
    await chrome.storage.local.set({[KEY]:state});
    return {ok:true,state:structuredClone(state)};
  }
  async function protectedVideos() {
    const fields=new Set(BiliMashFarmStore.fieldsOf(await BiliMashFarmStore.readState()).map(field=>field.bvid));
    const inventory=(await chrome.storage.local.get(INVENTORY))[INVENTORY];
    if(inventory!==undefined&&(!inventory||!Array.isArray(inventory.items)))throw Error('视频背包存档无效，已保留原视频');
    const collected=new Set(),targets=new Set();
    for(const item of inventory?.items||[])if(item){
      const fromURL=bvidFromURL(item.url),fromKey=typeof item.key==='string'&&item.key.startsWith('video:')?bvidFromURL(item.key.slice(6)):null;
      if(fromURL)collected.add(fromURL);if(fromKey)collected.add(fromKey);
      const targetURL=globalThis.BiliMashRecommendationRecords?.canonical(item.url);if(targetURL)targets.add(targetURL);
    }
    return {fields,collected,targets};
  }
  async function assertUnowned(bvid) {
    const protection=await protectedVideos();
    if(protection.fields.has(bvid))throw Error('当前农田不能除草，请先还原农田');
    if(protection.collected.has(bvid))throw Error('背包或页面中已有这个视频，不能除草');
  }
  const store=Object.freeze({assertAvailable,bvidFromURL,prepareReset});
  globalThis.BiliMashWeedStore=store;
  BiliMashFarmStore.registerWeeds(store);
  chrome.runtime.onMessage.addListener((message,sender,respond)=>{
    if(message?.scope!==SCOPE) return;
    BiliMashFarmStore.transact(()=>act(message)).then(respond,error=>respond({ok:false,error:error.message}));
    return true;
  });
})();
