/* Single-card Farm Mode. Art is copied from the verified local 1.6.15 assets. */
(() => {
  'use strict';
  if (globalThis.BiliMashFarm) return;

  function create({ root, describe, asset, roundReady, onEnter, getInventory, getCollected, onWeedHiddenChange, placeInventory, onInventorySelect, acceptInventory, getSound }) {
    const presentation = globalThis.BiliMashFarmPresentation.create({root,asset,getSound});
    const music = globalThis.BiliMashFarmMusic.create({root,asset});
    const home = () => location.origin === 'https://www.bilibili.com' && location.pathname === '/';
    const cards = '.bili-video-card,.video-card,.video-card-reco,.recommend-video-card,.video-item,.small-item';
    const entry = document.createElement('button');
    entry.type = 'button';
    entry.className = 'farm-entry';
    entry.textContent = '进入农场';
    entry.disabled = true;
    root.querySelector('.badge').append(entry);
    const style = document.createElement('style');
    style.textContent = `
      .farm-panel { position:fixed; bottom:12px; left:0; right:0; margin:auto; box-sizing:border-box; width:min(740px,calc(100vw - 24px)); pointer-events:auto; color:#4b2b17; border:12px solid transparent; border-image:url('${asset('farm-panel.png')}') 20 fill stretch; font:13px/1.5 "Microsoft YaHei",system-ui,sans-serif; }
      .farm-heading,.farm-actions { display:flex; gap:12px; align-items:center; justify-content:space-between; }
      .farm-heading > strong { font-size:16px; white-space:nowrap; }
      .farm-panel button { color:inherit; font:inherit; }
      .farm-exit,.farm-undo,.farm-sleep,.farm-music-toggle { border:0; background:transparent; padding:3px 4px; cursor:pointer; }
      .farm-music-toggle { font-size:12px!important; }
      .farm-exit img { display:block; width:24px; height:24px; image-rendering:pixelated; }
      .farm-sleep { display:flex; gap:4px; align-items:center; font-weight:bold!important; }
      .farm-sleep img { width:24px; height:24px; image-rendering:pixelated; }
      .farm-day-box { position:fixed; top:164px; right:24px; width:213px; height:129px; background:url('${asset('farm-ui-day-time-panel.png')}') center/100% 100%; image-rendering:pixelated; pointer-events:none; }
      .farm-date { position:absolute; left:34%; top:6%; width:65%; height:28%; display:grid; place-items:center; font-weight:bold; font-size:18px; white-space:nowrap; }
      .farm-day-state { position:absolute; left:34%; top:67%; width:65%; height:28%; display:grid; place-items:center; font-size:15px; }
      .farm-actions { flex-wrap:wrap; gap:4px; }
      .farm-tools { display:grid; grid-template-columns:repeat(9,minmax(0,56px)); justify-content:center; gap:8px; margin:6px 0; }
      .farm-slot { position:relative; display:grid; place-items:center; min-width:0; height:56px; border:0; padding:0; background:transparent url('${asset('farm-slot.png')}') center/100% 100%; image-rendering:pixelated; }
      .farm-slot[aria-pressed="true"]::after { content:''; position:absolute; inset:0; background:url('${asset('farm-slot-selected.png')}') center/100% 100%; pointer-events:none; }
      .farm-slot img { width:30px; height:30px; object-fit:contain; image-rendering:pixelated; transform:translateY(-8%); }
      .farm-slot img.farm-video { height:54%; object-fit:cover; image-rendering:auto; }
      .farm-number { position:absolute; top:3px; left:6px; font:11px monospace; color:#4b2b17; }
      .farm-slot-label { position:absolute; bottom:2px; left:0; right:0; text-align:center; font-size:11px; line-height:1.2; }
      .farm-next { margin:4px 0 0; padding:4px 0; border-block:1px solid #b98b50; font-size:12px; max-height:54px; overflow:auto; }
      .farm-next strong { margin-right:8px; }
      .farm-help { margin-left:auto; font-size:12px; }
      .farm-help summary { cursor:pointer; padding:4px; list-style:none; white-space:nowrap; }
      .farm-help[open] summary { font-weight:bold; text-decoration:underline; text-underline-offset:4px; }
      .farm-help-body,.farm-panel .farm-weed-settings { position:absolute; left:0; right:0; bottom:calc(100% + 20px); box-sizing:border-box; z-index:2; border:12px solid transparent; border-image:url('${asset('farm-panel.png')}') 20 fill stretch; padding:6px 8px; max-height:min(320px,calc(100dvh - 320px)); overflow:auto; overscroll-behavior:contain; font:13px/1.6 "Microsoft YaHei",system-ui,sans-serif; }
      .farm-help p { margin:4px 0; }
      .farm-help ol { margin:4px 0; padding-left:24px; }
      .farm-help li { margin:3px 0; }
      .farm-panel button:disabled { opacity:.55; cursor:default; }
      .farm-status { margin:4px 0 0; min-height:20px; max-height:40px; overflow:auto; overflow-wrap:anywhere; font-size:12px; border-top:1px solid #b98b50; padding-top:3px; }
      .farm-undo { margin-left:auto; }
      .farm-reselect-prompt { position:absolute; left:0; right:0; bottom:calc(100% + 16px); z-index:3; border:12px solid transparent; border-image:url('${asset('farm-panel.png')}') 20 fill stretch; padding:6px 8px; max-height:calc(100dvh - 320px); overflow:auto; }
      .farm-reselect-prompt p { margin:4px 0 8px; overflow-wrap:anywhere; }
      .farm-reselect-prompt button { margin:0 12px 2px 0; padding:4px 8px; border:6px solid transparent; border-image:url('${asset('farm-panel.png')}') 20 fill stretch; background:transparent; }
      .farm-count { font-size:12px; }
      .farm-produce { display:flex; align-items:center; gap:5px; white-space:nowrap; }
      .farm-produce img,.farm-harvest-feedback img { width:24px; height:24px; image-rendering:pixelated; object-fit:contain; vertical-align:middle; }
      .farm-harvest-feedback img { margin-right:8px; }
      @media (max-width:900px),(max-height:760px) {
        .farm-day-box { top:152px; right:12px; width:142px; height:86px; }
        .farm-date { font-size:13px; } .farm-day-state { font-size:11px; }
      }
      @media (max-width:620px) {
        .farm-tools { gap:3px; }
        .farm-heading { gap:4px; }
        .farm-heading > strong { font-size:14px; }
        .farm-actions { font-size:12px; }
      }
    `;
    root.append(style);

    // The current round shares a background queue; a new entry never resumes history.
    // DOM references stay here; only successful harvest collects the video.
    let active = false, captureMode = false, selected = -1, selectedItemId = null, record = null, binding = null;
    let records=new Map();const bindings=new Map();let videoMenu=null,market=null,activities=null,catalog=null,selectedSeed='472';
    const cropInfo=(plot=record)=>catalog?.[plot?.crop?.seedId||selectedSeed];
    const growthTotal=(plot=record)=>cropInfo(plot)?.totalDays||4;
    const cropName=(plot=record)=>cropInfo(plot)?.name||'防风草';
    const produceTotal=()=>Object.values(farmState.produce||{}).reduce((a,b)=>a+b,0);
    const plots=()=>[farmState.field,...(farmState.extraFields||[])].filter(Boolean);
    function focusField(bvid){record=records.get(bvid)||records.values().next().value||null;binding=bindings.get(record?.bvid)||null;}
    let panel = null, status = null, toolbar = null, undo = null, count = null, date = null, sleep = null, produce = null, placing = false;
    let input = null, observer = null, scheduled = false, assetsReady = false, session = 0, roundEpoch = 0;
    let farmState = {revision:-1,day:1,field:null}, busy = false, cropData = null;
    let unavailable = '', reselectPrompt = null, entering = false, dock = null, guideTarget = null, guideStyle = null;
    const rain=globalThis.BiliMashFarmRain.create({root,asset,getState:()=>farmState,getSelectedField:()=>record,getSound,isBusy:()=>busy,change:changeFarm,message});
    const theme = globalThis.BiliMashFarmTheme.create({root,asset,
      getState:()=>({field:record,fields:plots(),daysToMature:growthTotal(),cropName:cropName(),produce:catalog?Object.values(catalog).map(c=>({name:c.name,icon:c.itemIcon,amount:farmState.produce?.[c.type]||0})):null,parsnip:farmState.produce?.parsnip||0,fiber:Number(root.querySelector('.farm-fiber')?.dataset.count)||0}),
      fieldTip:target=>{
        const card=readCard(target.closest(cards)),plot=records.get(card?.bvid);
        if(!plot||!card.coverNode.contains(target))return null;
        const crop=plot.crop,total=growthTotal(plot);
        return {node:card.coverNode,title:crop?cropName(plot):'已翻土的田地',icon:crop?cropInfo(plot).phases[crop.phase]:'farm-soil.png',detail:crop?`生长 ${crop.growthDays} / ${total} 天 · ${crop.mature?'已成熟，右键点击作物收获':plot.watered?'已浇水，睡觉后生长':'未浇水，请使用喷壶'}。`:'点击种子格选择作物，再点同一封面播种。'};
      }});
    const weeds = globalThis.BiliMashWeeds.create({root,asset,presentation,cards,readCard,videoId,isHome:home,
      onStatusChange:()=>{theme.refresh();updateGuide();},onReward:theme.reward,
      getField:()=>record,getFields:()=>plots(),getCollected,onHiddenChange:onWeedHiddenChange,message,onSelectScythe:value=>{
        panel?.querySelector('.farm-more')?.removeAttribute('open');
        selected=value?-2:-1;selectedItemId=null;onInventorySelect(null);weeds.setSelected(value);refreshInventory();
        clearGuide();presentation.playSound('select');message(value?'镰刀已选中。点击不想看的普通视频，确认标为杂草后再点击清理。':'已放下镰刀。');
      }});
    const cropImages = ['farm-parsnip-planted.png',...Array.from({length:4},(_,i)=>`farm-parsnip-phase${i+1}.png`)];
    const toolNames = ['锄头','防风草种子','喷壶'];
    const toolImages = ['farm-hoe.png','farm-parsnip-seeds.png','farm-watering-can.png'];
    const images = ['farm-ui-date-label.png','farm-ui-rain.png','farm-ui-options.png','farm-ui-coach.png','farm-ui-help.png','farm-ui-close.png','farm-ui-sleep.png','farm-soil.png','farm-soil-wet.png','farm-panel.png','farm-slot.png','farm-slot-selected.png','farm-parsnip.png',...cropImages,...toolImages];
    const artReady = Promise.all(images.map(name => {
      const image = new Image(); image.src = asset(name); return image.decode();
    }));
    const rulesReady = fetch(asset('farm-crops.json')).then(response => {
      if (!response.ok) throw Error('原版作物数据读取失败');
      return response.json();
    }).then(async data => {
      cropData = data['472'];
      if (!cropData || cropData.DaysInPhase?.length + 1 !== cropImages.length || !cropData.DaysInPhase.every(n=>Number.isSafeInteger(n)&&n>0)) throw Error('原版防风草阶段数据不匹配');
      const response=await fetch(asset('farm-catalog.json'));if(!response.ok)throw Error('作物目录读取失败');catalog=await response.json();
      for(const c of Object.values(catalog)){
        const rules=data[c.id];if(!rules||rules.DaysInPhase.length+1!==c.phases.length)throw Error('原版作物阶段不匹配：'+c.name);
        c.totalDays=rules.DaysInPhase.reduce((a,b)=>a+b,0);
      }
      await Promise.all(Object.values(catalog).flatMap(c=>[c.seedIcon,c.itemIcon,...c.phases]).map(name=>{const img=new Image();img.src=asset(name);return img.decode();}));
    });
    const resourcesReady = Promise.all([artReady,rulesReady,presentation.ready,weeds.ready,music.ready,theme.ready,rain.ready]);
    let loadAttempt = 0;
    async function loadFarm() {
      const attempt = ++loadAttempt;
      try {
        if(!await roundReady)throw Error('新一局初始化失败，请刷新首页重试');
        await resourcesReady;
        await Promise.all([readSave(),weeds.read()]);
        if (attempt !== loadAttempt) return;
        assetsReady = true;entry.disabled = false;entry.title = '开始新一局 · 不继续上一局进度';
      } catch(error) {
        if (attempt !== loadAttempt) return;
        entry.disabled = true;
        entry.title = '农场加载失败：' + error.message + '。存档问题可在扩展弹窗一键恢复；素材问题请重新加载扩展并刷新。';
        message(entry.title);
      }
    }
    void loadFarm();

    async function readSave() {
      const result = await chrome.runtime.sendMessage({scope:'bilimash-farm-store',action:'get'});
      if (!result?.ok) throw Error(result?.error || '无法读取农场存档');
      applyFarmState(result.state);
    }
    function applyFarmState(next) {
      if (!next || next.revision <= farmState.revision) return;
      clearGuide();
      const focused=record?.bvid,old=records;
      if (!next.field || next.day !== farmState.day) {presentation.clear();rain.clear();}
      farmState = next;
      records=new Map(plots().map(field=>[field.bvid,{...field,node:old.get(field.bvid)?.node||null,unavailable:old.get(field.bvid)?.unavailable||''}]));
      for(const [bvid,view] of bindings)if(!records.has(bvid))detach(view);
      focusField(focused);
      if(active)reconcile();
      if(!record)message('选择锄头，再点击一张视频封面。');
      updateControls();
      weeds.reconcile();
    }
    async function changeFarm(action,data={}) {
      if (busy) return false;
      busy = true; updateControls();
      try {
        const result = await chrome.runtime.sendMessage({scope:'bilimash-farm-store',action,day:farmState.day,revision:farmState.revision,...data});
        if (!result?.ok) throw Error(result?.error || '农场保存失败，请重试');
        applyFarmState(result.state);
        focusField(data.bvid||data.field?.bvid||record?.bvid);
        if (result.inventory) acceptInventory(result.inventory);
        // Another tab may have reset the farm while this reply was in flight.
        // Do not repaint a success message for a snapshot already superseded.
        if (result.state.revision !== farmState.revision) return false;
        if (!record || binding) message(record ? fieldMessage() : '选择锄头，再点击一张视频封面。');
        return true;
      } catch (error) {
        message(error.message.includes('invalidated') ? '插件已更新，请刷新页面后继续。' : error.message);
        return false;
      } finally { busy = false; updateControls(); }
    }
    chrome.storage.onChanged.addListener((changes,area) => {
      // A rejected initial data read must not make a successful popup reset
      // require a page reload. Keep resource failures distinct from save reads.
      if (area === 'local' && !assetsReady && (changes['bilimash.farm.v1'] || changes['bilimash.weeds.v1'])) {
        void loadFarm();return;
      }
      if (area === 'local' && changes['bilimash.farm.v1']) {
        // Read through validation rather than accepting arbitrary storage data.
        void readSave().catch(error => message('农场同步失败：' + error.message));
      }
    });

    function videoId(href) {
      try {
        const url = new URL(href, location.href);
        if (!['https:','http:'].includes(url.protocol) || !['www.bilibili.com','bilibili.com'].includes(url.hostname) || url.username || url.password) return null;
        return /^\/video\/(BV[0-9A-Za-z]{10})\/?$/.exec(url.pathname)?.[1] || null;
      } catch { return null; }
    }

    function readCard(node,includeHidden = false) {
      if (!(node instanceof HTMLElement) || !node.matches(cards) || !node.isConnected) return null;
      if (node.closest('.bili-ad-card,.ad-card,.bili-live-card,.live-card,[data-is-ad="true"]') || node.querySelector('.bili-video-card__info--ad')) return null;
      // Reuse BiliCraft's metadata extraction; narrow its broad mining targets to
      // unambiguous homepage BV videos with a distinct, visible cover container.
      let item=describe(node);
      // Below-fold content-visibility can suppress geometry before it is painted.
      // AI only needs existing title/link data; farming keeps the visible-cover gate.
      if(includeHidden&&(!item||!item.cover)){
        const a=[...node.querySelectorAll('a[href]')].find(a=>videoId(a.href)),img=node.querySelector('img');
        const id=videoId(a?.href),title=node.querySelector('h3,.bili-video-card__info--tit');
        const cover=img?.currentSrc||img?.src||img?.dataset.src;
        if(id&&title&&cover){const url=`https://www.bilibili.com/video/${id}/`;item={node,key:'video:'+url,kind:'video',url,title:(title.getAttribute('title')||title.textContent).trim().slice(0,180),cover,originPage:'https://www.bilibili.com/',locator:'',width:320,height:180};}
      }
      const bvid=videoId(item?.url);
      if (!item || item.node !== node || item.kind !== 'video' || !bvid) return null;
      // Hover previews may replace the picture with a video. Only an already
      // saved, identity-verified field can reuse its original cover metadata.
      const savedCover = records.get(bvid)?.cover || null;
      if (!item.cover && !savedCover) return null;
      const ids = new Set([...node.querySelectorAll('a[href]')].map(a => videoId(a.href)).filter(Boolean));
      if (ids.size !== 1 || !ids.has(bvid) || (node.dataset.bvid && node.dataset.bvid !== bvid)) return null;
      const coverNode = node.querySelector('.bili-video-card__image--wrap') || node.querySelector('.bili-video-card__image--link') ||
        [...node.querySelectorAll('a[href]')].find(a => videoId(a.href) === bvid && a.querySelector('img') && !a.querySelector('h3'));
      if (!coverNode || coverNode.querySelector('h3') || (!coverNode.querySelector('img') && !savedCover)) return null;
      const rect = coverNode.getBoundingClientRect();
      if (!includeHidden&&(rect.width <= 0 || rect.height <= 0 || !coverNode.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }))) return null;
      return { ...item, cover:item.cover || savedCover, bvid, coverNode };
    }

    function message(text) {
      if (!status) return;
      status.classList.remove('farm-harvest-feedback');
      if (status.textContent !== text || status.children.length) status.textContent = text;
    }
    function fishingCandidates(){
      if(!active||!home())return [];
      const saved=new Set(getCollected().map(i=>videoId(i.url)));
      return [...document.querySelectorAll(cards)].map(n=>readCard(n)).filter(c=>c&&!records.has(c.bvid)&&!saved.has(c.bvid)&&!weeds.matches(c)).map(c=>({...c,card:c.node}));
    }
    async function collectFish(candidate,epoch){
      if(!active||busy||epoch!==`${session}:${roundEpoch}`)throw Error('这一局已变化，请重新钓取');
      const card=fishingCandidates().find(c=>c.bvid===candidate.bvid&&c.key===candidate.key&&c.card===candidate.card);
      if(!card)throw Error('这张视频已变化或不在页面，请放生后重新钓取');
      if(getInventory().length>=6)throw Error('视频背包已满，请先放回一条视频');
      const field=Object.fromEntries(['bvid','key','title','cover','url','originPage','locator','width','height'].map(key=>[key,card[key]]));
      if(!await changeFarm('fish',{field,revision:farmState.revision}))throw Error('未能收纳，视频保留在页面；请重试');
      if(!active||epoch!==`${session}:${roundEpoch}`)throw Error('这一局已经结束');
      presentation.playSound('select');return true;
    }
    function resetSession(){roundEpoch++;activities?.reset();selectedSeed='472';toolNames[1]='防风草种子';toolImages[1]='farm-parsnip-seeds.png';market?.close();}
    function fieldMessage() {
      if (record.crop?.mature) return cropName()+'已成熟 · ' + record.title + '。右键点击作物徒手收获，视频将收入背包。';
      if (record.crop) return `${cropName()} · ${record.title} · 生长 ${record.crop.growthDays} / ${growthTotal()} 天 · ${record.watered ? '已浇水' : '未浇水'}`;
      return '已翻土 · ' + record.title + '。选择种子播种。';
    }
    // Derived from the existing save and inventory: no separate tutorial save
    // can get out of sync after reset, reload, or changes from another tab.
    function updateGuide() {
      if (!panel) return;
      let title, detail;
      if (selectedItemId) {
        title = '放回视频';
        detail = '左键点击页面空白处放置所选视频；再点「退出农场」或按 Esc，即可打开它的原链接。';
      } else if (selected === -2) {
        title = '镰刀除草（可选）';
        detail = '左键点不想看的视频封面，确认标记，再点击杂草清理得纤维。更多玩法可撤销标记/除草，也可在「除草设置」保存关键词。';
      } else if (record && !binding) {
        title = '等待原视频';
        detail = '本局原视频暂未找到。选「1 锄头」点击当前推荐封面可重新选地；有作物时会先确认。也可等待原视频，或「撤销锄地」清除旧田。';
      } else if (record?.crop?.mature) {
        title = getInventory().length >= 6 ? '背包已满，先腾出一格' : '第 5 步 · 收获';
        detail = getInventory().length >= 6
          ? '点击 4—9 格中已有的视频，再左键点页面空白处放回；然后右键点击成熟作物。作物会保留到收获成功。'
          : `右键点击封面中央的${cropName()}。无需选工具；得到作物，原视频收入 4—9 格背包。`;
      } else if (record?.crop) {
        title = record.watered ? '第 4 步 · 过夜' : '第 3 步 · 浇水';
        const progress = `${cropName()}已生长 ${record.crop.growthDays} / ${growthTotal()} 天。`;
        detail = record.watered
          ? `今天已浇水，点击「睡觉进入下一天」。${progress}每次过夜后要重新浇水；重复浇水不会加速。`
          : `选「3 喷壶」，左键点击同一块已播种的封面；或点右上角「下雨」。${progress}没浇水过夜不会生长。`;
      } else if (record) {
        title = '第 2 步 · 播种';
        detail = '点击「2 种子」挑选作物，再点刚翻土的同一张封面。每块田种一株，消耗一包种子。';
      } else if (getInventory().length && produceTotal()) {
        title = '第 6 步 · 放回视频';
        detail = '点击 4—9 格中有封面的背包格，再左键点页面空白处放回视频。退出农场后可以打开原链接；也可以选锄头开始下一块田。';
      } else if (produceTotal() && getCollected().some(item => item.placement?.page === location.origin + location.pathname)) {
        title = '视频已放回 · 打开视频或继续种田';
        detail = '按 Esc 或点右上角关闭按钮退出农场，再点击放回的视频打开原链接。想继续种田，可选「1 锄头」再点一张新的封面。';
      } else {
        title = '第 1 步 · 锄地';
        detail = '选「1 锄头」，左键点击一张真实视频的封面（不是标题），把它变成田地。可分别选择最多3张视频，种成3块田。';
      }
      const next = panel.querySelector('.farm-next');
      title = '下一步 · ' + title;
      if (next.querySelector('strong').textContent !== title) next.querySelector('strong').textContent = title;
      if (next.querySelector('span').textContent !== detail) next.querySelector('span').textContent = detail;
    }

    function createHelp() { return globalThis.BiliMashFarmHandbook.create({asset,onOpen:()=>weeds.closeSettings(),onCoach:guide}); }
    function clearGuide() {
      if(guideTarget?.node.getAttribute('data-bilimash-guide')==='stardew'){
        if(guideTarget.prior===null)guideTarget.node.removeAttribute('data-bilimash-guide');else guideTarget.node.setAttribute('data-bilimash-guide',guideTarget.prior);
      }
      guideTarget=null;
    }
    function guide() {
      if(!active||busy)return;
      clearGuide();weeds.closeSettings();
      if(selected!==-2&&!selectedItemId){const candidates=[...records.values()].filter(p=>bindings.has(p.bvid));const next=candidates.find(p=>p.crop?.mature)||candidates.find(p=>!p.crop)||candidates.find(p=>!p.watered);if(next)focusField(next.bvid);}
      if(selectedItemId){message('视频已选好。左键点页面空白处放回，再按 Esc 退出后打开原链接。');return;}
      if(selected!==-2&&((record?.crop?.mature&&getInventory().length>=6)||(!record&&getInventory().length&&produceTotal()))){
        selectSlot(3);toolbar.children[3].focus();message('已选中第一个背包视频。左键点击页面空白处放回；腾出格子后可收获，退出农场后可打开原链接。');return;
      }
      if(selected!==-2&&!record&&produceTotal()&&getCollected().some(item=>item.placement?.page===location.origin+location.pathname)){
        panel.querySelector('.farm-exit').focus();message('视频已放回。点击退出农场或按 Esc，然后点击放回的视频打开原链接。');return;
      }
      if(selected!==-2&&record?.crop&&record.watered&&!record.crop.mature){sleep.focus();message('今天已经浇水。点击已聚焦的睡觉按钮进入下一天；这一步不会自动执行。');return;}
      let card;
      if(selected===-2){card=[...document.querySelectorAll(cards)].map(n=>readCard(n)).find(c=>c&&!records.has(c.bvid)&&!getCollected().some(item=>videoId(item.url)===c.bvid));}
      else {
        if(record&&binding)card=readCard(binding.coverNode.closest(cards));
        else card=[...document.querySelectorAll(cards)].map(n=>readCard(n)).find(c=>c&&!weeds.matches(c)&&!getCollected().some(item=>videoId(item.url)===c.bvid));
        if(!record||!binding)selectSlot(0);else if(!record.crop)selectSlot(1);else if(!record.crop.mature)selectSlot(2);
      }
      if(!card){message('当前没有可操作的普通视频封面，请等待推荐加载或滚动到视频区域。');return;}
      guideTarget={node:card.coverNode,bvid:card.bvid,prior:card.coverNode.getAttribute('data-bilimash-guide')};card.coverNode.setAttribute('data-bilimash-guide','stardew');card.coverNode.scrollIntoView({block:'center',behavior:'instant'});
      message(selected===-2?'已标出一条可操作的视频：点击封面可标记，已长草则直接清理。':record?.crop?.mature?'已标出你的田地：右键点击封面中央的成熟作物收获。':'工具已选好：左键点击金色描边的视频封面，完成这一步。');
    }
    function refreshInventory() {
      presentation.syncSound();
      rain.syncSound();
      weeds.reconcile();
      if (!toolbar) return;
      const inventory = getInventory();
      if (selectedItemId) {
        const index = inventory.findIndex(item => item.id === selectedItemId);
        selected = index < 0 ? -1 : index + 3;
        if (index < 0) { selectedItemId = null; onInventorySelect(null); }
      }
      [...toolbar.children].forEach((button,index) => {
        const item = inventory[index-3], label = index < 3 ? toolNames[index] : `${index+1} · ${item?.title || '空背包'}`;
        button.setAttribute('aria-label',label); button.title = index < 3 ? `${index+1} · ${label}` : label;
        button.setAttribute('aria-pressed',String(index === selected));
        const img = button.querySelector('img'), src = index < 3 ? asset(toolImages[index]) : item?.cover;
        img.hidden = !src;
        if (src) { if (img.getAttribute('src') !== src) img.src = src; } else img.removeAttribute('src');
        button.querySelector('.farm-slot-label').textContent = index < 3 ? ['锄头','种子','喷壶'][index] : item ? '视频' : '空';
        const tips=['左键点击真实视频封面翻地。先翻地，才能播种。',`需要先用锄头翻地；点击选择五种作物。当前${catalog[selectedSeed].name}需浇水后过夜 ${catalog[selectedSeed].totalDays} 次成熟。`,'左键点击已播种的田地浇水。每天浇一次，睡觉后需要重新浇水。'];
        theme.label(button,index<3?toolNames[index]:item?item.title:'空视频背包',index<3?tips[index]:item?'选中后，左键点页面空白处放回视频；退出农场后可打开原链接。':'成熟后右键收获，关联视频会存进 4—9 格。',index<3?toolImages[index]:'');
      });
      theme.refresh();
      videoMenu?.refresh();
      market?.refresh();activities?.refresh();
      rain.refresh();
      updateGuide();
    }
    function selectSlot(index) {
      clearGuide();
      market?.close();
      panel?.querySelector('.farm-more')?.removeAttribute('open');
      closeReselect();
      weeds.setSelected(false);
      presentation.playSound('select');
      selected = index; selectedItemId = index >= 3 ? getInventory()[index-3]?.id || null : null;
      onInventorySelect(selectedItemId); refreshInventory();
      const hints = ['锄头：点击视频封面翻土。','种子：点击刚翻土的同一张封面。','喷壶：点击已播种田地；也可点右上角「下雨」。'];
      message(index < 0 ? '已放下物品，视频封面可正常打开。' : index < 3 ? hints[index] : selectedItemId ? '已选中背包视频，点击页面放置。' : '这一格背包是空的。');
    }
    function updateControls() {
      if (!panel) return;
      undo.disabled = busy || !record;
      sleep.disabled = busy;
      date.textContent = `第 ${farmState.day} 天`;
      panel.querySelector('.farm-day-state').textContent = record?.crop?.mature ? '可以收获' : record?.watered ? '已浇水' : record?.crop ? '未浇水' : record ? '已翻土' : '尚未种植';
      count.textContent = `已开垦 ${records.size} / 3`;
      videoMenu?.refresh();
      market?.refresh();activities?.refresh();
      const quantity = produceTotal();
      produce.dataset.count = String(quantity);
      produce.querySelector('span').textContent = `农产品 × ${quantity}`;
      theme.refresh();
      videoMenu?.refresh();
      rain.refresh();
      updateGuide();
    }

    function detach(view) {
      if (!view) return;
      const { host, coverNode, changedPosition, position, priority, hadStyle } = view;
      bindings.delete(view.bvid);if(binding===view)binding=null;
      host.remove();
      // Restore only the property we still own, keeping subsequent page edits.
      if (changedPosition && coverNode.style.getPropertyValue('position') === 'relative' && coverNode.style.getPropertyPriority('position') === 'important') {
        if (position) coverNode.style.setProperty('position', position, priority);
        else coverNode.style.removeProperty('position');
        if (!hadStyle && !coverNode.style.length) coverNode.removeAttribute('style');
      }
    }

    function attach(card,plot) {
      const view=bindings.get(plot.bvid);
      if (view?.coverNode === card.coverNode && view.host.parentNode === card.coverNode && getComputedStyle(card.coverNode).position !== 'static') return false;
      detach(view);
      const coverNode = card.coverNode, changedPosition = getComputedStyle(coverNode).position === 'static';
      const saved = { coverNode, changedPosition, position:coverNode.style.getPropertyValue('position'), priority:coverNode.style.getPropertyPriority('position'), hadStyle:coverNode.hasAttribute('style') };
      if (changedPosition) coverNode.style.setProperty('position','relative','important');
      const host = document.createElement('span');
      host.setAttribute('data-bilimash-farm-field','');
      host.dataset.bvid = plot.bvid;
      host.setAttribute('aria-hidden','true');
      host.style.cssText = 'all:initial!important;position:absolute!important;inset:0!important;display:block!important;pointer-events:none!important;z-index:10!important;overflow:hidden!important;';
      const shadow = host.attachShadow({mode:'open'}), sheet = document.createElement('style');
      // Reserve the full 16x32 crop frame inside the cover, including its
      // transparent margin. A mature plant must not lose its top to clipping.
      sheet.textContent = ':host{pointer-events:none} .field{position:absolute;inset:0;display:grid;place-items:end center;padding:4px;box-sizing:border-box;pointer-events:none;container-type:size} .plot{position:relative;width:min(128px,100cqw,50cqh);aspect-ratio:1} .soil{display:block;width:100%;height:100%;image-rendering:pixelated} .wet-soil{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;pointer-events:none} .crop{position:absolute;left:0;bottom:0;width:100%;height:200%;image-rendering:pixelated;pointer-events:none}';
      const field = document.createElement('span'), plotNode = document.createElement('span'), soil = document.createElement('img');
      field.className = 'field'; soil.className = 'soil'; soil.alt = ''; soil.src = asset('farm-soil.png'); soil.draggable = false;
      plotNode.className = 'plot'; plotNode.append(soil); field.append(plotNode); shadow.append(sheet,field); coverNode.append(host);
      bindings.set(plot.bvid,{...saved,host,bvid:plot.bvid});
      plot.node = card.node;
      renderCrop(plot);
      return true;
    }

    function renderCrop(plot=record) {
      const view=bindings.get(plot?.bvid);if(!view)return;
      const host = view.host;
      host.dataset.fieldState = plot.crop?.mature ? 'mature' : plot.crop ? 'planted' : 'tilled';
      host.dataset.watered = String(plot.watered);
      host.dataset.growthDays = String(plot.crop?.growthDays || 0);
      host.dataset.mature = String(plot.crop?.mature || false);
      const plotNode = host.shadowRoot.querySelector('.plot');
      let wet = plotNode.querySelector('.wet-soil');
      if (plot.watered && !wet) {
        wet = document.createElement('img'); wet.className = 'wet-soil'; wet.alt = ''; wet.draggable = false; wet.src = asset('farm-soil-wet.png');
        // The original wet tile is translucent, so retain the dry soil below it.
        plotNode.insertBefore(wet,plotNode.querySelector('.crop'));
      } else if (!plot.watered) wet?.remove();
      if (!plot.crop) {
        plotNode.querySelector('.crop')?.remove();
        delete host.dataset.seedId; delete host.dataset.cropPhase;
        return;
      }
      host.dataset.seedId = plot.crop.seedId; host.dataset.cropPhase = String(plot.crop.phase);
      if (!host.shadowRoot.querySelector('.crop')) {
        const crop = document.createElement('img'); crop.className = 'crop'; crop.alt = ''; crop.draggable = false;
        // Original 16x32 frame, origin (8,24). Bottom aligns with the 16x16 soil;
        // preserve transparent margins. Virtual tile (0,0) uses the even variant.
        plotNode.append(crop);
      }
      const crop = plotNode.querySelector('.crop'), src = asset(cropInfo(plot).phases[plot.crop.phase]);
      if (crop.getAttribute('src') !== src) crop.src = src;
    }

    function reconcile() {
      scheduled = false;
      if (!active) return;
      if (!home()) { exit(); return; }
      if(guideTarget&&readCard(guideTarget.node.closest(cards))?.bvid!==guideTarget.bvid)clearGuide();
      weeds.reconcile();
      for(const plot of records.values()) {
        let current=readCard(plot.node);
        if(current?.bvid!==plot.bvid){
          detach(bindings.get(plot.bvid));
          const matches=[...document.querySelectorAll(cards)].map(node=>readCard(node)).filter(card=>card?.bvid===plot.bvid);
          current=matches.length===1?matches[0]:null;
          if(!current){
            const reason=matches.length>1?'ambiguous':'missing';
            if(plot.unavailable!==reason&&record?.bvid===plot.bvid)message(matches.length>1?'该视频出现多个候选位置，暂不显示耕地。可撤销锄地。':'旧田地视频暂时不在页面上，进度已保留。可在菜单选择或撤销这块田。');
            plot.unavailable=reason;continue;
          }
        }
        plot.unavailable='';attach(current,plot);renderCrop(plot);
      }
      focusField(record?.bvid);updateGuide();videoMenu?.refresh();
    }

    function coverInput(event) {
      if (!active || !home() || event.composedPath().includes(root.host)) return null;
      const target = event.target;
      if (!(target instanceof Element) || target.isContentEditable || target.closest('button,input,textarea,select,[role="button"],.bili-watch-later--wrap')) return null;
      const card = readCard(target.closest(cards));
      return card?.coverNode.contains(target) ? card : null;
    }
    function guardCoverInput(event) {
      const card = coverInput(event);
      if (!card) return;
      const owned = records.has(card.bvid);
      const tool = selected >= 0 && selected <= 2;
      if (owned || tool || selectedItemId || selected === -2) {
        event.preventDefault(); event.stopImmediatePropagation();
      }
    }
    function clickCover(event) {
      if (!active || !home() || event.button !== 0 || event.composedPath().includes(root.host)) return;
      const target = event.target;
      if (!(target instanceof Element) || target.isContentEditable || target.closest('button,input,textarea,select,[role="button"],.bili-watch-later--wrap')) return;
      const card = coverInput(event), owned = card && records.has(card.bvid);
      if(owned&&!busy){focusField(card.bvid);updateControls();}
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        if (owned) { event.preventDefault(); event.stopImmediatePropagation(); }
        return;
      }
      if (selected === -1 || (selected >= 3 && !selectedItemId)) {
        if (owned) { event.preventDefault(); event.stopImmediatePropagation(); message('这张封面是当前田地。请选择种子或喷壶；打开视频请先退出农场。'); }
        return;
      }
      if (selected >= 3) {
        if (!selectedItemId) return;
        event.preventDefault(); event.stopImmediatePropagation();
        if (placing) return;
        const id = selectedItemId; placing = true;
        void placeInventory(id,{x:event.clientX,y:event.clientY}).then(success => {
          if (!active) return;
          if (success) { if (selectedItemId === id) selectSlot(-1); message('视频已放回页面，田地保持不变。'); }
          else message('视频未能放置，请检查背包后重试。');
        }).finally(() => { placing = false; });
        return;
      }
      if (!card) return;
      clearGuide();
      event.preventDefault(); event.stopImmediatePropagation();
      if (busy) return;
      if (selected === -2) { void weeds.cut(card); return; }
      if (selected === 2) {
        if (!record?.crop) { message('请先在田地上播种，再使用喷壶浇水。'); return; }
        if (record.bvid !== card.bvid) { message('请给已经播种的同一张视频田地浇水。'); return; }
        reconcile();
        if (binding?.coverNode !== card.coverNode) { message('请等待原视频田地恢复后再浇水。'); return; }
        if (record.watered) { message('这块田今天已经浇水，睡觉后才会结算生长。'); return; }
        const anchor = actionAnchor(card.coverNode);
        void presentChange('water',{bvid:record.bvid},'water',()=>anchor); return;
      }
      if (selected === 1) {
        if (!record?.tilled) { message('请先用锄头翻土，再播种。'); return; }
        if (record.bvid !== card.bvid) { message('请在已经翻土的同一张视频封面播种。'); return; }
        reconcile();
        if (binding?.coverNode !== card.coverNode) { message('请等待原视频田地恢复后再播种。'); return; }
        if (record.crop) { message('这块田已经种下'+cropName()+'，不能重复播种。'); return; }
        const anchor = actionAnchor(card.coverNode);
        market?.close();void presentChange('plant',{bvid:record.bvid,seedId:selectedSeed},'plant',()=>anchor); return;
      }
      if (records.has(card.bvid)) { reconcile(); message(fieldMessage()); return; }
      if(records.size>=3){
        reconcile();if(canReselect()){requestReselect(card);return;}
        message('已有3块田；请先收获，或在菜单选择一块后撤销锄地。');return;
      }
      void presentChange('till',{field:{bvid:card.bvid,key:card.key,title:card.title,cover:card.cover,url:card.url,
        originPage:card.originPage,locator:card.locator,width:card.width,height:card.height}},'hoe',()=>actionAnchor(card.coverNode));
    }

    function canReselect() {
      // Partial recycling is ambiguous, not absence. Even an unusable cover
      // still owns the old crop while an old BV link or identity marker remains.
      return record && !binding && ![...document.querySelectorAll(cards)].some(node=>
        node.dataset.bvid===record.bvid || [...node.querySelectorAll('a[href]')].some(a=>videoId(a.href)===record.bvid));
    }
    function closeReselect() { reselectPrompt?.remove(); reselectPrompt=null; }
    function requestReselect(card) {
      closeReselect();
      const snapshot={day:farmState.day,revision:farmState.revision,bvid:record.bvid},started=session;
      const commit=()=>{
        closeReselect();
        if(!active||session!==started)return;
        reconcile();
        const current=readCard(card.node);
        if(farmState.revision!==snapshot.revision||record?.bvid!==snapshot.bvid){message('旧田地状态已变化，已保留最新进度。请重新选择。');return;}
        if(!canReselect()){message('原视频已返回或位置仍有歧义，已保留旧田地。');return;}
        if(!current||current.bvid!==card.bvid||current.coverNode!==card.coverNode){message('推荐卡片已变化，请重新点击想开垦的封面。');return;}
        const field=Object.fromEntries(['bvid','key','title','cover','url','originPage','locator','width','height'].map(key=>[key,current[key]]));
        void presentChange('reselect',{...snapshot,field,discardCrop:!!record.crop},'hoe',()=>actionAnchor(current.coverNode));
      };
      if(!record.crop){commit();return;}
      root.querySelector('.farm-help')?.removeAttribute('open');weeds.closeSettings();
      reselectPrompt=document.createElement('div');reselectPrompt.className='farm-reselect-prompt';reselectPrompt.setAttribute('role','group');reselectPrompt.setAttribute('aria-label','重新选择田地');
      const description=document.createElement('p');description.textContent=`旧田地「${record.title}」暂未出现在首页。改种「${card.title}」会放弃旧${cropName()}（已生长 ${record.crop.growthDays} / ${growthTotal()} 天）；日期、收成和视频背包保留。`;
      const yes=document.createElement('button'),no=document.createElement('button');yes.type=no.type='button';yes.textContent='放弃旧作物并开新田';no.textContent='保留旧田地';yes.onclick=commit;no.onclick=()=>{closeReselect();message('已保留旧田地和作物，可等待原视频返回。');};
      reselectPrompt.append(description,yes,no);panel.append(reselectPrompt);
    }

    async function presentChange(action,data,effect,anchor) {
      const startedSession=session;
      if(await changeFarm(action,data) && active && session===startedSession)presentation.play(effect,anchor());
    }

    function actionAnchor(cover) {
      const card = cover.closest(cards), bvid = readCard(card)?.bvid, view=bindings.get(bvid);
      // The homepage can recycle the same element for another video mid-action.
      // Keep checking identity even after harvest has cleared the field record.
      const valid = () => {
        if (!card?.isConnected || cover.closest(cards) !== card || (card.dataset.bvid && card.dataset.bvid !== bvid)) return false;
        const ids = new Set([...card.querySelectorAll('a[href]')].map(a => videoId(a.href)).filter(Boolean));
        return ids.size === 1 && ids.has(bvid);
      };
      return presentation.capture(cover,view?.host.shadowRoot.querySelector('.soil'),view?.host.shadowRoot.querySelector('.crop'),valid);
    }

    function harvestCrop(event) {
      if (!active || !home() || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.composedPath().includes(root.host)) return;
      const target = event.target;
      if (!(target instanceof Element) || target.isContentEditable || target.closest('button,input,textarea,select,[role="button"],.bili-watch-later--wrap')) return;
      const card = readCard(target.closest(cards));
      if (!card || !records.get(card.bvid)?.crop?.mature || !card.coverNode.contains(target)) return;
      focusField(card.bvid);reconcile();
      if (binding?.coverNode !== card.coverNode) return;
      const crop = binding.host.shadowRoot.querySelector('.crop'), rect = crop?.getBoundingClientRect();
      if (!rect || event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) return;
      event.preventDefault(); event.stopImmediatePropagation();
      if (busy) return;
      // The worker validates this exact save revision and commits crop count and
      // native inventory together. Never hide the card before durable success.
      const anchor = actionAnchor(card.coverNode);
      const rewardRect = card.coverNode.getBoundingClientRect();
      const startedSession = session;
      const info=cropInfo(),before=farmState.produce?.[info.type]||0;
      void changeFarm('harvest',{bvid:record.bvid,revision:farmState.revision}).then(success => {
        if (!success || !active || !status || session !== startedSession) return;
        presentation.play('harvest',anchor);
        const amount=(farmState.produce?.[info.type]||0)-before;
        theme.reward({title:`+${amount} ${info.name}`,detail:'视频已收入背包',icon:info.itemIcon,rect:rewardRect});
        const icon = document.createElement('img'); icon.src = asset(info.itemIcon); icon.alt = info.name; icon.draggable = false;
        status.classList.add('farm-harvest-feedback');
        status.replaceChildren(icon,document.createTextNode(`+${amount} ${info.name} · 视频已收入背包。选择 4—9 格中的视频，点击页面放回。`));
      });
    }

    async function clearField() {
      closeReselect();
      presentation.clear();
      if (record && await changeFarm('clear',{bvid:record.bvid})) message('已撤销田地和播种，日期保留。选择锄头，再点击一张视频封面。');
    }

    async function enter() {
      if (active || entering || !home() || !assetsReady) return;
      entering=true;entry.disabled=true;
      const startingSession=session;
      try {
        await onEnter();
        await Promise.all([readSave(),weeds.read()]);
        if(startingSession!==session||!home())return;
      } catch(error) { entry.title=error.message;message(error.message);return; }
      finally { entering=false;entry.disabled=!assetsReady; }
      active = true; selected = -1; selectedItemId = null; unavailable=''; entry.hidden = true;
      session++; root.querySelector('.mode-label').textContent = '耕种中';
      presentation.playSound('enter');
      panel = document.createElement('section'); panel.className = 'farm-panel';
      panel.setAttribute('role','region'); panel.setAttribute('aria-label','BiliMash 农场');
      const heading = document.createElement('div'); heading.className = 'farm-heading';
      const title = document.createElement('strong'); title.textContent = 'BiliMash · 农场';
      const close = document.createElement('button'); close.className = 'farm-exit'; close.type = 'button'; close.setAttribute('aria-label','退出农场'); close.title = '退出农场';
      const closeIcon = document.createElement('img'); closeIcon.src = asset('farm-ui-close.png'); closeIcon.alt = ''; close.append(closeIcon); close.onclick = exit;
      heading.append(title,createHelp(),music.control(),close);
      toolbar = document.createElement('div'); toolbar.className = 'farm-tools';
      for (let i=0;i<9;i++) {
        const slot = document.createElement('button'); slot.className = 'farm-slot'; slot.type = 'button'; slot.dataset.farmSlot = String(i);
        const icon = document.createElement('img'); icon.alt = ''; icon.draggable = false; if (i >= 3) icon.className = 'farm-video';
        const number = document.createElement('span'); number.className = 'farm-number'; number.textContent = String(i+1); number.setAttribute('aria-hidden','true');
        const label = document.createElement('span'); label.className = 'farm-slot-label'; label.setAttribute('aria-hidden','true');
        slot.append(icon,number,label); slot.onclick = () => {selectSlot(i);if(i===1)market?.toggle();}; toolbar.append(slot);
      }
      count = document.createElement('span'); count.className = 'farm-count';
      produce = document.createElement('span'); produce.className = 'farm-produce';
      const produceIcon = document.createElement('img'); produceIcon.src = asset('farm-parsnip.png'); produceIcon.alt = ''; produceIcon.draggable = false;
      produce.append(produceIcon,document.createElement('span'));
      undo = document.createElement('button'); undo.type = 'button'; undo.className = 'farm-undo'; undo.textContent = '撤销锄地'; undo.onclick = clearField;
      date = document.createElement('span'); date.className = 'farm-date';
      const dayBox = document.createElement('div'); dayBox.className = 'farm-day-box'; dayBox.setAttribute('aria-label','农场日期');
      const dayState = document.createElement('span'); dayState.className = 'farm-day-state'; dayBox.append(date,dayState);
      sleep = document.createElement('button'); sleep.type = 'button'; sleep.className = 'farm-sleep'; sleep.textContent = '睡觉进入下一天';
      const sleepIcon = document.createElement('img'); sleepIcon.src = asset('farm-ui-sleep.png'); sleepIcon.alt = ''; sleep.prepend(sleepIcon);
      sleep.onclick = event => { if (event.detail <= 1) { presentation.clear();rain.clear();void changeFarm('sleep').then(ok=>{if(ok&&active){presentation.playSound('select');if(farmState.economy?.earned)message(`昨夜出货 +${farmState.economy.earned}g`);}}); } };
      sleep.onkeydown = event => { if (event.repeat && ['Enter',' '].includes(event.key)) event.preventDefault(); };
      const actions = document.createElement('div'); actions.className = 'farm-actions'; actions.append(count,produce,sleep,undo);
      status = document.createElement('p'); status.className = 'farm-status'; status.setAttribute('role','status');
      const next = document.createElement('div'); next.className = 'farm-next'; next.setAttribute('aria-label','下一步');
      next.append(document.createElement('strong'),document.createElement('span'));
      panel.append(heading,next,toolbar,actions,status,dayBox); root.append(panel); updateControls(); refreshInventory();
      weeds.mount(panel);
      rain.mount(actions);
      dock=globalThis.BiliMashFarmDock.mount(panel,{asset,guide});
      guideStyle=document.createElement('style');guideStyle.textContent='[data-bilimash-guide="stardew"]{outline:3px solid #ffce52!important;outline-offset:3px!important}';document.head.append(guideStyle);
      theme.label(sleep,'睡觉进入下一天','只有当天已浇水的作物会生长。日期推进后，田地需要重新浇水。','farm-ui-sleep.png');
      const themeError=theme.enter();
      dock.mountSummary(root.querySelector('.farm-summary'));
      videoMenu=globalThis.BiliMashFarmVideos.mount(panel.querySelector('.farm-more-body'),{asset,getCatalog:()=>catalog,getState:()=>farmState,getItems:getCollected,getSelected:()=>record?.bvid,select:bvid=>{focusField(bvid);updateControls();const node=bindings.get(bvid)?.coverNode;if(node)node.scrollIntoView({block:'center',behavior:'instant'});else message('这条视频暂时不在页面，田地进度保留。可撤销所选田地。');}});
      market=globalThis.BiliMashFarmMarket.mount(panel,{asset,catalog,getState:()=>farmState,getSeed:()=>selectedSeed,selectSeed:id=>{selectedSeed=id;toolNames[1]=catalog[id].seedName;toolImages[1]=catalog[id].seedIcon;selectSlot(1);},change:changeFarm,isBusy:()=>busy,message});
      activities=globalThis.BiliMashFarmActivities.mount(panel.querySelector('.farm-more-body'),{asset,getItems:getCollected,getCandidates:fishingCandidates,collect:collectFish,getEpoch:()=>`${session}:${roundEpoch}`,message});
      music.enter();
      message(themeError || (record ? fieldMessage() : '选择锄头，再点击一张视频封面。'));
      reconcile();
      input = new AbortController();
      // Catch cover gestures before page preview handlers. Exiting aborts all
      // guards; titles, controls and normal browsing retain their own behavior.
      window.addEventListener('click',clickCover,{capture:true,signal:input.signal});
      for (const type of ['pointerdown','mousedown','mouseup','dblclick','auxclick'])
        window.addEventListener(type,guardCoverInput,{capture:true,signal:input.signal});
      document.addEventListener('contextmenu',harvestCrop,{capture:true,signal:input.signal});
      window.addEventListener('resize',reconcile,{signal:input.signal});
      document.addEventListener('keydown',event => {
        if (event.isComposing || event.composedPath().some(n => n instanceof Element && (n.isContentEditable || n.matches('input,textarea,select')))) return;
        if (event.key === 'Escape') { event.preventDefault(); exit(); return; }
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (/^Digit[1-9]$/.test(event.code)) { event.preventDefault(); event.stopImmediatePropagation(); selectSlot(Number(event.code.slice(-1))-1); }
      },{signal:input.signal});
      observer = new MutationObserver(() => {
        if (!scheduled) { scheduled = true; queueMicrotask(reconcile); }
      });
      observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['href','src','class','style','data-bvid','title']});
    }

    function exit() {
      market?.exit();market=null;activities?.exit();activities=null;
      clearGuide();guideStyle?.remove();guideStyle=null;dock?.exit();dock=null;
      closeReselect();unavailable='';
      theme.exit();
      music.exit();
      presentation.clear();
      weeds.exit();
      rain.exit();
      session++; if(active)root.querySelector('.mode-label').textContent = '浏览中';
      active = false; selected = -1; selectedItemId = null; onInventorySelect(null);
      input?.abort(); input = null; observer?.disconnect(); observer = null;
      for(const view of bindings.values())detach(view);for(const plot of records.values())plot.node=null;videoMenu?.exit();videoMenu=null;panel?.remove();
      panel = status = toolbar = undo = count = date = sleep = produce = null;
      entry.hidden = !home();
    }
    async function setCaptureTheme(value) {
      captureMode=value;
      if(!value||!home()){if(!active)theme.exit();return '';}
      await theme.ready;
      // A pending asset load must not repaint after capture was exited or
      // switched to farming. Both modes reuse this single scenery instance.
      if(!captureMode||active||!home())return '';
      return theme.enter({sceneryOnly:true})||'';
    }
    function route() { if (!home()) exit(); else if(captureMode)void setCaptureTheme(true); entry.hidden = active || !home(); }
    entry.onclick = enter;
    window.navigation?.addEventListener('navigatesuccess',route);
    window.addEventListener('popstate',route);
    window.addEventListener('pagehide',exit);
    window.addEventListener('pageshow',route);
    route();
    // Token also invalidates an in-flight snapshot on exit/re-entry or tool
    // changes. Existing plots must use the maturity/harvest transaction.
    function captureToken(item){
      if(!active||!home()||busy||selectedItemId||item.kind!=='video')return null;
      const bvid=item.url?.match(/\/video\/(BV[a-zA-Z0-9]+)/)?.[1];
      return bvid&&!records.has(bvid)?`${session}:${selected}`:null;
    }
    return Object.freeze({ exit, setCaptureTheme, captureToken, resetSession, clearField, refreshInventory, playSound:presentation.playSound,readWeedCard:node=>readCard(node,true) });
  }
  globalThis.BiliMashFarm = Object.freeze({create});
})();
