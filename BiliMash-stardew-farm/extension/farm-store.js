/* Farm and native inventory transactions share one worker queue. */
(() => {
  'use strict';
  if (globalThis.BiliMashFarmStore) return;

  const KEY = 'bilimash.farm.v1', SCOPE = 'bilimash-farm-store';
  const metadata = ['bvid','key','title','cover','url','originPage','locator','width','height'];
  const BV = /^BV[0-9A-Za-z]{10}$/;
  const empty = () => ({version:1,revision:0,day:1,field:null,produce:{parsnip:0}});
  let queue = Promise.resolve(), rulesPromise, inventoryStore, weedStore, rainStore;

  function enqueue(work) {
    const job = queue.then(work);
    queue = job.catch(() => {});
    return job;
  }

  function rules() {
    if (!rulesPromise) rulesPromise = (async () => {
      const response = await fetch(chrome.runtime.getURL('assets/farm-crops.json'));
      if (!response.ok) throw Error('原版作物数据加载失败');
      const data = await response.json();
      const catalogResponse=await fetch(chrome.runtime.getURL('assets/farm-catalog.json'));
      if(!catalogResponse.ok)throw Error('原版种子目录加载失败');
      const catalog=await catalogResponse.json(),bySeed=Object.create(null),byType=Object.create(null);
      for(const [id,entry]of Object.entries(catalog)){
      const crop=data[id];
      if (!Array.isArray(crop?.DaysInPhase) || !crop.DaysInPhase.length ||
          !crop.DaysInPhase.every(days => Number.isSafeInteger(days) && days > 0) ||
          typeof crop.NeedsWatering !== 'boolean') throw Error('原版作物数据无效');
      const phaseDays = [...crop.DaysInPhase], totalDays = phaseDays.reduce((sum, days) => sum + days, 0);
      if (!Number.isSafeInteger(totalDays)) throw Error('原版作物生长天数无效');
      if(entry.id!==id||!/^\d+$/.test(id)||!text(entry.type,32,true)||!/^\w+$/.test(entry.type)||Object.hasOwn(byType,entry.type)||
        !integer(entry.seedPrice,1)||!integer(entry.sellPrice,0)||!integer(crop.HarvestMinStack,1,100)||!integer(crop.HarvestMaxStack,crop.HarvestMinStack,100)||
        !Number.isFinite(crop.ExtraHarvestChance)||crop.ExtraHarvestChance<0||crop.ExtraHarvestChance>=1||crop.RegrowDays!==-1||crop.HarvestMethod!==0)throw Error('原版作物目录无效');
      const rules={...entry,phaseDays,totalDays,needsWatering:crop.NeedsWatering,min:crop.HarvestMinStack,max:crop.HarvestMaxStack,extraChance:crop.ExtraHarvestChance};
      bySeed[id]=rules;byType[entry.type]=rules;
      }
      if(!bySeed['472'])throw Error('缺少防风草数据');
      return {bySeed,byType};
    })();
    return rulesPromise;
  }

  function integer(value, min, max = Number.MAX_SAFE_INTEGER) {
    return Number.isSafeInteger(value) && value >= min && value <= max;
  }

  function text(value, max, required = false) {
    return typeof value === 'string' && value.length <= max && (!required || value.length > 0);
  }

  function webURL(value) {
    try {
      const url = new URL(value);
      return ['http:','https:'].includes(url.protocol) && !url.username && !url.password ? url : null;
    } catch { return null; }
  }

  function fieldMetadata(value) {
    const video = webURL(value?.url), home = webURL(value?.originPage);
    if (!value || typeof value.bvid !== 'string' || !BV.test(value.bvid) || !video || video.protocol !== 'https:' ||
        !['www.bilibili.com','bilibili.com'].includes(video.hostname) || video.port ||
        !new RegExp('^/video/' + value.bvid + '/?$').test(video.pathname) ||
        value.key !== 'video:' + value.url || !home || home.origin !== 'https://www.bilibili.com' || home.pathname !== '/' ||
        !text(value.url,4096,true) || !text(value.key,1800,true) || !text(value.title,180) ||
        !text(value.originPage,2048,true) || !text(value.locator,1600) || !text(value.cover,500000,true) ||
        !(webURL(value.cover) || /^data:image\/png;base64,[a-zA-Z0-9+/=]+$/.test(value.cover)) ||
        !integer(value.width,1,100000) || !integer(value.height,1,100000)) throw Error('无法识别首页的 BV 视频农田');
    return Object.fromEntries(metadata.map(key => [key,value[key]]));
  }

  function phaseAt(growthDays, config) {
    let phase = 0, boundary = 0;
    for (const days of config.phaseDays) {
      boundary += days;
      if (growthDays < boundary) break;
      phase++;
    }
    return phase;
  }

  function validKeys(value, keys) {
    return value && typeof value === 'object' && !Array.isArray(value) &&
      Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value,key));
  }

  const fieldsOf = state => [state.field,...(state.extraFields || [])].filter(Boolean);
  const startingEconomy = config => ({gold:500,seeds:Object.fromEntries(Object.keys(config.bySeed).map(id=>[id,3])),shipping:{},earned:0,bundle:[],decoration:false});
  const economyOf = (state,config) => state.economy || (state.economy=startingEconomy(config));
  function stock(value,allowed){return value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([id,n])=>Object.hasOwn(allowed,id)&&integer(n,0));}
  function safeAdd(a,b){const n=a+b;if(!integer(n,0))throw Error('数量或金额已达上限');return n;}
  function removeField(state,bvid) {
    const remaining=fieldsOf(state).filter(field=>field.bvid!==bvid);
    state.field=remaining.shift()||null;
    if(remaining.length)state.extraFields=remaining;else delete state.extraFields;
  }
  function validate(state, config) {
    const optional=['extraFields','harvested','economy'].filter(key=>Object.hasOwn(state||{},key));
    const legacy=validKeys(state,['version','revision','day','field',...optional]);
    if ((!legacy && !validKeys(state,['version','revision','day','field','produce',...optional])) || state.version !== 1 ||
        !integer(state.revision,0) || !integer(state.day,1)) throw Error('农场存档无效，原始数据已保留');
    if (legacy) state.produce = {parsnip:0};
    if (!stock(state.produce,config.byType)||!Object.hasOwn(state.produce,'parsnip')) throw Error('农产品存档无效，原始数据已保留');
    if(state.economy){const e=state.economy;
      if(!validKeys(e,['gold','seeds','shipping','earned','bundle','decoration'])||!integer(e.gold,0)||!integer(e.earned,0)||!stock(e.seeds,config.bySeed)||!stock(e.shipping,config.byType)||
        !Array.isArray(e.bundle)||e.bundle.some(type=>!Object.hasOwn(config.byType,type))||new Set(e.bundle).size!==e.bundle.length||
        e.decoration!==(e.bundle.length===Object.keys(config.byType).length))throw Error('本局经济存档无效，原始数据已保留');
    }else if(Object.hasOwn(state,'economy'))throw Error('本局经济存档无效，原始数据已保留');
    if(Object.hasOwn(state,'extraFields')&&(!Array.isArray(state.extraFields)||state.extraFields.length>2||state.extraFields.some(field=>!field||typeof field!=='object')||(!state.field&&state.extraFields.length)))throw Error('多地块存档无效，原始数据已保留');
    if(Object.hasOwn(state,'harvested')&&(!Array.isArray(state.harvested)||state.harvested.length>200||state.harvested.some(id=>!text(id,120,true))||new Set(state.harvested).size!==state.harvested.length))throw Error('收获清单无效，原始数据已保留');
    const seen=new Set();
    for(const field of fieldsOf(state)) {
      if (!validKeys(field,[...metadata,'tilled','watered','crop'])) throw Error('农田存档无效，原始数据已保留');
      fieldMetadata(field);
      if(seen.has(field.bvid))throw Error('农田BV重复，原始数据已保留');seen.add(field.bvid);
      if (field.tilled !== true || typeof field.watered !== 'boolean' || (field.crop === null && field.watered)) throw Error('农田状态无效，原始数据已保留');
      if (field.crop !== null) {
        const crop = field.crop, rule=config.bySeed[crop.seedId];
        if (!validKeys(crop,['seedId','type','phase','growthDays','variant','mature']) ||
            !rule || crop.type !== rule.type || crop.variant !== 'even' ||
            !integer(crop.growthDays,0,rule.totalDays) || crop.growthDays >= state.day ||
            !integer(crop.phase,0,rule.phaseDays.length) || crop.phase !== phaseAt(crop.growthDays,rule) ||
            crop.mature !== (crop.growthDays === rule.totalDays)) throw Error('作物存档无效，原始数据已保留');
      }
    }
    // Null is the only valid empty primary field; do not accept undefined/falsy saves.
    if(state.field!==null&&!state.field)throw Error('农田存档无效，原始数据已保留');
    return state;
  }

  async function read(config) {
    const saved = (await chrome.storage.local.get(KEY))[KEY];
    return saved === undefined ? empty() : validate(structuredClone(saved),config);
  }

  function nextRevision(state) {
    if (state.revision === Number.MAX_SAFE_INTEGER) throw Error('农场存档版本已达上限');
    state.revision++;
  }

  function currentField(state, bvid) {
    const field=fieldsOf(state).find(field=>field.bvid===bvid);
    if (typeof bvid !== 'string' || !BV.test(bvid) || !field) throw Error('请操作当前已翻土的视频');
    return field;
  }

  async function act(message) {
    const config = await rules(), state = await read(config), action = message.action;
    if (action === 'get') return {ok:true,state:structuredClone(state)};
    if (!integer(message.day,1) || message.day !== state.day) throw Error('农场日期已变化，请等待同步后重试');
    if(message.revision!==undefined&&message.revision!==state.revision)throw Error('农场状态已变化，请等待同步后重试');
    let changed = false, inventory, rain;
    if (action === 'till') {
      const data = fieldMetadata(message.field);
      await weedStore?.assertAvailable(data.bvid);
      if(!fieldsOf(state).some(field=>field.bvid===data.bvid)){
        if(fieldsOf(state).length>=3)throw Error('已有3块田，请先收获或撤销一块');
        const field={...data,tilled:true,watered:false,crop:null};
        if(!state.field)state.field=field;else (state.extraFields||=[]).push(field);changed=true;
      }
    } else if (action === 'reselect') {
      // A single atomic replacement: a stale tab cannot clear a newer crop.
      if (!integer(message.revision,0) || message.revision !== state.revision) throw Error('农场状态已变化，请重新选择田地');
      const previous = currentField(state,message.bvid), data = fieldMetadata(message.field);
      if (previous.bvid === data.bvid) throw Error('请选择另一张真实视频封面');
      if (previous.crop && message.discardCrop !== true) throw Error('请先确认是否放弃旧田地的作物');
      await weedStore?.assertAvailable(data.bvid);
      if(fieldsOf(state).some(field=>field.bvid===data.bvid))throw Error('这张视频已经是农田');
      const replacement={...data,tilled:true,watered:false,crop:null};
      if(state.field===previous)state.field=replacement;else state.extraFields[state.extraFields.indexOf(previous)]=replacement;changed=true;
    } else if (action === 'plant') {
      const field = currentField(state,message.bvid);
      const id=message.seedId===undefined?'472':message.seedId,rule=typeof id==='string'&&config.bySeed[id];
      if(!rule)throw Error('请选择已有的原版种子');
      if (!field.crop) {
        const economy=economyOf(state,config);
        if(!(economy.seeds[id]>0))throw Error('种子用完了，请在农场菜单购买');
        economy.seeds[id]--;
        field.crop = {seedId:id,type:rule.type,phase:0,growthDays:0,variant:'even',mature:false};
        changed = true;
      }
    } else if (action === 'water') {
      const field = currentField(state,message.bvid);
      if (!field.crop) throw Error('请先在这块农田播种');
      if (!field.watered) { field.watered = true; changed = true; }
    } else if (action === 'rain-now') {
      if(message.revision!==state.revision)throw Error('农场状态已变化，请等待同步后再下雨');
      const field=state.field;
      if(field)currentField(state,message.bvid);
      // Weather can be previewed on an empty farm. Only a dry, growing crop
      // needs a durable change; rain never advances time or grants produce.
      for(const plot of fieldsOf(state))if(plot.crop&&!plot.crop.mature&&!plot.watered){plot.watered=true;changed=true;}
    } else if (action === 'rain') {
      if(message.revision!==state.revision)throw Error('农场状态已变化，请等待同步后再降雨');
      const field=currentField(state,message.bvid);
      if(!field.crop)throw Error('先播种，再使用雨水');
      if(field.crop.mature)throw Error('作物已成熟，雨水留给下一株');
      if(field.watered)throw Error('今天已经浇过水，雨水不会扣除');
      if(!rainStore)throw Error('观看奖励尚未就绪');
      rain=await rainStore.consume(message.roundId,message.rewardId);
      field.watered=true;changed=true;
    } else if (action === 'sleep') {
      if (state.day === Number.MAX_SAFE_INTEGER) throw Error('农场日期已达上限');
      for(const field of fieldsOf(state)) {
        const rule=field.crop&&config.bySeed[field.crop.seedId];
        if (field.crop && !field.crop.mature && (field.watered || !rule.needsWatering)) {
          field.crop.growthDays = Math.min(rule.totalDays,field.crop.growthDays + 1);
          field.crop.phase = phaseAt(field.crop.growthDays,rule);
          field.crop.mature = field.crop.growthDays === rule.totalDays;
        }
        field.watered = false;
      }
      if(state.economy){const e=state.economy;let earned=0;for(const [type,n]of Object.entries(e.shipping)){earned=safeAdd(earned,n*config.byType[type].sellPrice);e.shipping[type]=0;}e.gold=safeAdd(e.gold,earned);e.earned=earned;}
      state.day++;
      changed = true;
    } else if (action === 'harvest') {
      if (!integer(message.revision,0) || message.revision !== state.revision) throw Error('农场状态已变化，请等待同步后重试');
      const field = currentField(state,message.bvid);
      if (!field.crop?.mature) throw Error('作物还未成熟');
      const rule=config.bySeed[field.crop.seedId];
      let amount=rule.min+Math.floor(Math.random()*(rule.max-rule.min+1));
      // Native ExtraHarvestChance rolls again for every extra item (potato).
      while(rule.extraChance>0&&Math.random()<Math.min(.9,rule.extraChance))amount=safeAdd(amount,1);
      const total=safeAdd(state.produce[rule.type]||0,amount);
      if (!inventoryStore) throw Error('原版背包尚未就绪');
      // The native collector validates and normalizes the exact planted video's metadata.
      // It prepares a fresh state without writing; both records commit below together.
      inventory = await inventoryStore.collect({...fieldMetadata(field),kind:'video'});
      const item=inventory.items.find(item=>item.key===field.key);
      if(!item)throw Error('视频收获未完成，请重试');
      (state.harvested||=[]).push(item.id);
      state.produce[rule.type]=total;
      removeField(state,field.bvid);
      changed = true;
    } else if (action === 'fish') {
      if(message.revision!==state.revision)throw Error('农场状态已变化，请重新钓取');
      const data=fieldMetadata(message.field);
      if(fieldsOf(state).some(f=>f.bvid===data.bvid))throw Error('正在耕种的视频不能钓取');
      await weedStore?.assertAvailable(data.bvid);
      if(!inventoryStore)throw Error('视频背包尚未就绪');
      inventory=await inventoryStore.collect({...data,kind:'video'});changed=true;
    } else if (['buy','ship','unship','bundle'].includes(action)) {
      if(message.revision!==state.revision)throw Error('农场状态已变化，请重试');
      const e=economyOf(state,config);
      if(action==='buy'){
        const rule=typeof message.seedId==='string'&&config.bySeed[message.seedId];
        if(!rule||!integer(message.quantity,1,99))throw Error('种子或数量无效');
        const price=rule.seedPrice*message.quantity;if(!integer(price,1)||price>e.gold)throw Error('金币不足');
        e.seeds[rule.id]=safeAdd(e.seeds[rule.id]||0,message.quantity);e.gold-=price;
      }else{
        const type=message.type;if(typeof type!=='string'||!Object.hasOwn(config.byType,type))throw Error('农产品无效');
        if(action==='bundle'){
          if(e.bundle.includes(type))throw Error('这份作物已经提交');
          if(!(state.produce[type]>0))throw Error('需要先收获一份这种作物');
          state.produce[type]--;e.bundle.push(type);e.decoration=e.bundle.length===Object.keys(config.byType).length;
        }else{
          const n=message.quantity;if(!integer(n,1,999))throw Error('数量无效');
          const source=action==='ship'?state.produce:e.shipping,target=action==='ship'?e.shipping:state.produce;
          if((source[type]||0)<n)throw Error('可用数量不足');
          target[type]=safeAdd(target[type]||0,n);source[type]-=n;
        }
      }
      changed=true;
    } else if (action === 'clear') {
      if (typeof message.bvid !== 'string' || !BV.test(message.bvid)) throw Error('无效的视频标识');
      if (state.field) { currentField(state,message.bvid); removeField(state,message.bvid); changed = true; }
    } else throw Error('未知的农场操作');
    if (changed) {
      nextRevision(state);
      await chrome.storage.local.set({[KEY]:state,...(inventory ? {[inventoryStore.key]:inventory} : {}),...(rain ? {[rainStore.key]:rain} : {})});
    }
    return {ok:true,state:structuredClone(state),...(inventory ? {inventory:structuredClone(inventory)} : {})};
  }

  async function reset(extraValues = {}, options = {}) {
    // This helper only runs inside a transaction, including a native restore.
    // Explicit restore must also work when farm data or its rules are broken.
    const previous = (await chrome.storage.local.get(KEY))[KEY];
    const state = {...empty(),revision:integer(previous?.revision,0) ? previous.revision : 0};
    nextRevision(state);
    const weeds = await weedStore?.prepareReset(options);
    const rain = await rainStore?.prepareReset();
    await chrome.storage.local.set({...extraValues,[KEY]:state,...(weeds ? {[weeds.key]:weeds.state} : {}),...(rain ? {[rain.key]:rain.state} : {})});
    return structuredClone(state);
  }

  globalThis.BiliMashFarmStore = Object.freeze({
    transact(work) {
      // Passing the transaction-local reset avoids nesting jobs on this queue.
      return enqueue(() => work(reset));
    },
    registerInventory(store) { inventoryStore = store; },
    registerWeeds(store) { weedStore = store; },
    registerRain(store) { rainStore = store; },
    videoMetadata:fieldMetadata, fieldsOf,
    async readState() { return read(await rules()); },
    reset(extraValues = {}) {
      const extra = structuredClone(extraValues);
      return enqueue(() => reset(extra));
    }
  });

  chrome.runtime.onMessage.addListener((message,sender,respond) => {
    if (message?.scope !== SCOPE) return;
    enqueue(() => act(message)).then(respond,error => respond({ok:false,error:error.message}));
    return true;
  });
})();
