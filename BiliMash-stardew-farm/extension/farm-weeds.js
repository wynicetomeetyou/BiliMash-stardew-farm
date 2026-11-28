/* Title rules and original-art weeds on existing homepage cards. */
(() => {
  'use strict';
  if(globalThis.BiliMashWeeds)return;
  function create({root,asset,presentation,cards,readCard,videoId,isHome,getField,getFields=()=>[getField()].filter(Boolean),getCollected,onHiddenChange,message,onSelectScythe,onStatusChange=()=>{},onReward=()=>{}}) {
    const bindings=new Map(),normalize=text=>text.normalize('NFKC').trim().toLowerCase();
    let state={version:1,revision:-1,keywords:[],cleared:[]},active=false,busy=false,session=0,selected=false;
    let localAI=null;
    let extra=null;try{extra=globalThis.BiliMashAITargets?.create();}catch(error){console.warn('Recommendation adapter unavailable:',error);}
    let controls=null,scythe=null,undo=null,fiber=null,editor=null,save=null,settings=null,unmark=null,batchUndo=null,markPrompt=null,markTarget=null;
    const sheet=document.createElement('style');
    sheet.textContent=`.farm-weeds{margin-top:4px}.farm-weed-tools{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.farm-weed-tools button{border:0;background:transparent;padding:6px}.farm-weed-tools .farm-scythe{position:relative;width:48px;height:48px;padding:8px;background:url('${asset('farm-slot.png')}') center/100% 100%;image-rendering:pixelated}.farm-scythe[aria-pressed=true]::after{content:'';position:absolute;inset:0;background:url('${asset('farm-slot-selected.png')}') center/100% 100%;pointer-events:none}.farm-scythe img,.farm-fiber img{width:32px;height:32px;object-fit:contain;image-rendering:pixelated}.farm-fiber{display:flex;align-items:center;gap:4px;white-space:nowrap}.farm-weed-undo{margin-left:auto}.farm-weed-settings{padding:4px 0}.farm-weed-settings label{display:block;font-size:12px}.farm-weed-settings textarea{display:block;box-sizing:border-box;width:100%;resize:vertical;min-height:52px;max-height:120px;background:#fff1d2;color:#4b2b17;font:13px/1.4 inherit;border:1px solid #9c763b;padding:6px}.farm-weed-settings p{font-size:12px;margin:3px 0}.farm-weed-save{background:transparent;border:1px solid #9c763b;padding:4px 10px}`;
    sheet.textContent+=`.farm-uploader-list{max-height:160px;overflow:auto;margin:6px 0;padding-left:22px;text-align:left;font-size:12px}.farm-uploader-list li{overflow-wrap:anywhere;margin:3px 0}.farm-uploader-offer p,.farm-uploader-prompt p{overflow-wrap:anywhere}.farm-weed-unmark-batch{margin:4px 0}`;
    root.append(sheet);
    const ready=Promise.all([
      ...['farm-weed.png','farm-scythe.png','farm-fiber.png'].map(name=>{const img=new Image();img.src=asset(name);return img.decode();})
    ]);
    async function read() {
      const result=await chrome.runtime.sendMessage({scope:'bilimash-weeds-store',action:'get'});
      if(!result?.ok)throw Error(result?.error||'除草记录读取失败');
      apply(result.state);
    }
    function apply(next) {
      if(!next||next.revision<=state.revision)return;
      closeMark();
      const old=state;state=next;
      presentation.clear();onHiddenChange(state.cleared);
      // Do not replace an unsaved draft on an unrelated clear/undo notification.
      if(editor&&JSON.stringify(old.keywords)!==JSON.stringify(state.keywords))editor.value=state.keywords.join('\n');
      reconcile();update();
    }
    async function change(action,data={}) {
      if(busy)return false;
      const started=session;busy=true;update();
      try {
        const result=await chrome.runtime.sendMessage({scope:'bilimash-weeds-store',action,revision:state.revision,...data});
        if(!result?.ok)throw Error(result?.error||'除草保存失败');
        apply(result.state);
        return active&&started===session&&result.state.revision===state.revision;
      } catch(error) {if(active&&started===session)message(error.message);return false;}
      finally{busy=false;update();}
    }
    const protectedCard=card=>card.bvid?
      getFields().some(field=>field.bvid===card.bvid)||getCollected().some(item=>videoId(item.url)===card.bvid||(typeof item.key==='string'&&item.key.startsWith('video:')&&videoId(item.key.slice(6))===card.bvid)):
      !!card.recommendation&&getCollected().some(item=>globalThis.BiliMashRecommendationRecords?.canonical(item.url)===card.url);
    const matches=card=>card.recommendation?state.recommendations?.marked.some(c=>c.key===card.key):state.marked?.includes(card.bvid)||state.keywords.some(word=>normalize(card.title).includes(word));
    function validIdentity(card) {
      if(card.recommendation){const current=extra?.read(card.node);return !!current&&current.key===card.key&&current.coverNode===card.coverNode;}
      if(!card.node.isConnected||card.coverNode.closest(cards)!==card.node||(card.node.dataset.bvid&&card.node.dataset.bvid!==card.bvid))return false;
      const ids=new Set([...card.node.querySelectorAll('a[href]')].map(a=>videoId(a.href)).filter(Boolean));
      return ids.size===1&&ids.has(card.bvid);
    }
    function uploaderOf(card) {
      // Only a real space link on this exact video card identifies an uploader.
      // Nicknames, cached metadata and another card's nested links are not proof.
      const ids=new Set();
      for(const anchor of card.node.querySelectorAll('a[href]')) {
        if(anchor.closest(cards)!==card.node)continue;
        try {
          const url=new URL(anchor.href);
          if(url.protocol!=='https:'||url.hostname!=='space.bilibili.com'||url.port||url.username||url.password)continue;
          const uid=/^\/([0-9]+)\/?$/.exec(url.pathname)?.[1];
          if(uid)ids.add(uid);
        } catch { /* Unusable links never identify an uploader. */ }
      }
      return ids.size===1?[...ids][0]:null;
    }
    function detach(node) {
      const binding=bindings.get(node);if(!binding)return;
      bindings.delete(node);binding.host.remove();
      const {cover,changedPosition,position,priority,hadStyle}=binding;
      if(changedPosition&&cover.style.getPropertyValue('position')==='relative'&&cover.style.getPropertyPriority('position')==='important'){
        if(position)cover.style.setProperty('position',position,priority);else cover.style.removeProperty('position');
        if(!hadStyle&&!cover.style.length)cover.removeAttribute('style');
      }
    }
    function attach(card) {
      const old=bindings.get(card.node);
      if(old?.key===card.key&&old.cover===card.coverNode&&old.host.parentNode===card.coverNode&&getComputedStyle(card.coverNode).position!=='static')return;
      detach(card.node);
      const cover=card.coverNode,changedPosition=getComputedStyle(cover).position==='static';
      const binding={cover,bvid:card.bvid,key:card.key,changedPosition,position:cover.style.getPropertyValue('position'),priority:cover.style.getPropertyPriority('position'),hadStyle:cover.hasAttribute('style')};
      if(changedPosition)cover.style.setProperty('position','relative','important');
      const host=document.createElement('span');host.setAttribute('data-bilimash-weed','');host.dataset.bvid=card.bvid;host.setAttribute('aria-hidden','true');
      host.style.cssText='all:initial!important;position:absolute!important;inset:0!important;display:block!important;pointer-events:none!important;z-index:11!important;overflow:hidden!important;';
      const shadow=host.attachShadow({mode:'open'}),style=document.createElement('style');
      style.textContent='.weeds{position:absolute;inset:0;display:flex;align-items:end;justify-content:center;gap:0;padding:4px;box-sizing:border-box;container-type:size}.weed{display:block;width:min(72px,27cqw,70cqh);height:auto;image-rendering:pixelated;pointer-events:none}.weed:nth-child(2){align-self:center}';
      const group=document.createElement('span');group.className='weeds';
      for(let i=0;i<3;i++){const img=document.createElement('img');img.className='weed';img.src=asset('farm-weed.png');img.alt='';img.draggable=false;group.append(img);}
      shadow.append(style,group);cover.append(host);bindings.set(card.node,{...binding,host});
    }
    function reconcile() {
      if(markTarget&&(!validIdentity(markTarget)||protectedCard(markTarget)))closeMark();
      if(!active||!isHome()){closeMark();for(const node of [...bindings.keys()])detach(node);extra?.destroy();return;}
      extra?.reconcile(state.recommendations?.cleared||[],protectedCard);
      const wanted=new Set(),cleared=new Set(state.cleared.map(item=>item.bvid));
      for(const node of document.querySelectorAll(cards)) {
        const card=readCard(node);
        if(!card||cleared.has(card.bvid)||protectedCard(card)||!matches(card))continue;
        wanted.add(node);attach(card);
      }
      for(const card of extra?.candidates()||[])if(!protectedCard(card)&&matches(card)){wanted.add(card.node);attach(card);}
      for(const node of [...bindings.keys()])if(!wanted.has(node))detach(node);
    }
    function update() {
      if(!controls)return;
      const count=state.cleared.length+(state.recommendations?.cleared.length||0),batchCount=(state.lastBatch?.length||0)+(state.recommendations?.lastBatch.length||0);
      scythe.disabled=busy;undo.disabled=busy||!count;save.disabled=busy;
      if(unmark)unmark.disabled=busy||(!state.marked?.length&&!state.recommendations?.marked.length);
      if(batchUndo){batchUndo.hidden=!batchCount;batchUndo.disabled=busy;batchUndo.textContent=`撤销上批标记（${batchCount} 条）`;}
      scythe.setAttribute('aria-pressed',String(selected));
      fiber.dataset.count=String(count);fiber.querySelector('span').textContent=`纤维 × ${count}`;
      onStatusChange();
    }
    function setSelected(value){selected=value;if(!value)closeMark();update();}
    function mount(panel) {
      session++;active=true;
      controls=document.createElement('div');controls.className='farm-weeds';
      const row=document.createElement('div');row.className='farm-weed-tools';
      scythe=document.createElement('button');scythe.type='button';scythe.className='farm-scythe';scythe.setAttribute('aria-label','镰刀');scythe.title='镰刀 · 点击不想看的视频，确认标记后再清理';
      scythe.dataset.farmTipTitle='镰刀';scythe.dataset.farmTipDetail='点击普通封面可将这条视频标为杂草，再点击清理得纤维。也支持关键词匹配，均可撤销。';scythe.dataset.farmTipIcon='farm-scythe.png';
      const blade=document.createElement('img');blade.src=asset('farm-scythe.png');blade.alt='';scythe.append(blade);scythe.onclick=()=>onSelectScythe(!selected);
      fiber=document.createElement('span');fiber.className='farm-fiber';const icon=document.createElement('img');icon.src=asset('farm-fiber.png');icon.alt='';fiber.append(icon,document.createElement('span'));
      const toggle=document.createElement('button');toggle.type='button';toggle.textContent='除草设置';toggle.setAttribute('aria-expanded','false');
      undo=document.createElement('button');undo.type='button';undo.className='farm-weed-undo';undo.textContent='撤销除草';
      undo.onclick=async()=>{const key=state.cutOrder?.at(-1)||state.cleared.at(-1)?.bvid;if(key&&await change(key.startsWith('recommendation:')?'undoTarget':'undo',key.startsWith('recommendation:')?{key}:{bvid:key}))message('已撤销最近一次除草，卡片恢复，纤维 −1。');};
      unmark=document.createElement('button');unmark.type='button';unmark.className='farm-weed-unmark';unmark.textContent='撤销标记';unmark.title='取消最近一条尚未清理的手动标记';unmark.onclick=async()=>{const bvid=state.marked?.at(-1);if(bvid&&await change('unmark',{bvid}))message('已撤销这条视频的手动标记。标题关键词匹配仍保留。');};
      const unmarkVideo=unmark.onclick;unmark.onclick=async()=>{const target=state.recommendations?.marked.at(-1);if(target){if(await change('unmarkTarget',{key:target.key}))message('已撤销这张推荐卡片的标记。');}else await unmarkVideo();};
      row.append(scythe,fiber,toggle,unmark,undo);
      settings=document.createElement('div');settings.className='farm-weed-settings';settings.hidden=true;
      const label=document.createElement('label');label.textContent='不想看的标题关键词';
      editor=document.createElement('textarea');editor.rows=2;editor.placeholder='例如：焦虑、逆袭、暴富';editor.setAttribute('aria-label','不想看的标题关键词');editor.value=state.keywords.join('\n');label.append(editor);
      const hint=document.createElement('p');hint.textContent='每行一个，标题包含任一关键词即显示杂草。';
      save=document.createElement('button');save.type='button';save.className='farm-weed-save';save.textContent='保存关键词';
      save.onclick=async()=>{if(await change('setKeywords',{keywords:editor.value.split(/\r?\n/)})){editor.value=state.keywords.join('\n');message(`已保存 ${state.keywords.length} 个关键词。选择镰刀，点击杂草封面清理。`);}};
      batchUndo=document.createElement('button');batchUndo.type='button';batchUndo.className='farm-weed-unmark-batch';batchUndo.title='撤销最近一次批量新增的待清理标记，已挥镰刀的仍用撤销除草恢复';
      batchUndo.onclick=async()=>{if(await change('unmarkBatch'))message('已撤销上批尚未清理的标记。已经清理的视频仍可逐条撤销除草，标题关键词匹配仍保留。');};
      toggle.onclick=()=>{settings.hidden=!settings.hidden;toggle.setAttribute('aria-expanded',String(!settings.hidden));if(!settings.hidden)panel.querySelector('.farm-help').open=false;};
      settings.append(label,hint,save,batchUndo);controls.append(row,settings);panel.insertBefore(controls,panel.querySelector('.farm-status'));update();reconcile();
      // Optional classifier: normal tools and storage readiness never depend on inference.
      try { localAI=globalThis.BiliMashLocalAI?.mount({settings,asset,
        snapshot:()=>({active,session,revision:state.revision,busy,home:isHome(),marked:[...(state.marked||[]),...(state.recommendations?.marked||[]).map(c=>c.key)],cleared:[...state.cleared.map(v=>v.bvid),...(state.recommendations?.cleared||[]).map(c=>c.key)]}),
        prepare:globalThis.BiliMashAITargets?.prepare,
        candidates:()=>[...(extra?.candidates()||[]),...[...document.querySelectorAll(cards)].map(node=>readCard(node,true)).filter(Boolean)],
        readCard:node=>extra?.read(node)||readCard(node,true),validIdentity,protectedCard,
        metadata:card=>card.recommendation?{recommendation:extra.metadata(card)}:metadata(card),
        commit:items=>{const videos=items.filter(c=>!c.recommendation),targets=items.filter(c=>c.recommendation).map(c=>c.recommendation);return change(targets.length?'markAI':'markBatch',targets.length?{videos,targets}:{videos});}
      }); } catch(error) { console.warn('Local AI unavailable:',error); }

    }
    async function cut(card) {
      if(busy||!active)return;
      if(card.recommendation){
        const current=extra?.read(card.node);if(!current||!validIdentity(card)||protectedCard(current)||!matches(current))return;
        const anchor=presentation.capture(card.coverNode,bindings.get(card.node)?.host.shadowRoot.querySelector('.weed'),null,()=>validIdentity(card));
        const rect=card.coverNode.getBoundingClientRect();
        if(await change('clearTarget',{target:extra.metadata(current)})){presentation.play('scythe',anchor);message('+1 纤维 · 已隐藏这张推荐卡片。');onReward({title:'+1 纤维',detail:'卡片已清理 · 可撤销',icon:'farm-fiber.png',rect});}return;
      }
      if(protectedCard(card)){message('这条视频正在种田或已收纳，镰刀不会清除它。');return;}
      if(!matches(card)){requestMark(card);return;}
      if(state.cleared.some(item=>item.bvid===card.bvid))return;
      const crop=bindings.get(card.node)?.host.shadowRoot.querySelector('.weed');
      const anchor=presentation.capture(card.coverNode,crop,null,()=>validIdentity(card));
      const rect=card.coverNode.getBoundingClientRect();
      const video=Object.fromEntries(['bvid','key','title','cover','url','originPage','locator','width','height'].map(key=>[key,card[key]]));
      if(await change('clear',{video})){
        presentation.play('scythe',anchor);
        message('+1 纤维 · 已在本地隐藏视频。可用「撤销除草」恢复。');
        onReward({title:'+1 纤维',detail:'视频已隐藏 · 可撤销除草',icon:'farm-fiber.png',rect});
      }
    }
    const metadata=card=>Object.fromEntries(['bvid','key','title','cover','url','originPage','locator','width','height'].map(key=>[key,card[key]]));
    function closeMark(){markPrompt?.remove();markPrompt=null;markTarget=null;}
    function requestMark(card){
      closeMark();markTarget=card;
      const panel=root.querySelector('.farm-panel');panel.querySelector('.farm-help')?.removeAttribute('open');panel.querySelector('.farm-more')?.removeAttribute('open');closeSettings();
      markPrompt=document.createElement('div');markPrompt.className='farm-mark-prompt farm-reselect-prompt';markPrompt.setAttribute('role','group');markPrompt.setAttribute('aria-label','标记视频为杂草');
      const p=document.createElement('p');p.textContent=`把「${card.title}」标为杂草？只标记这条视频，暂不隐藏。确认后再用镰刀点击一次，才会清理并获得纤维。`;
      const yes=document.createElement('button'),no=document.createElement('button');yes.type=no.type='button';yes.textContent='标记这条视频';no.textContent='取消标记';
      const started=session,revision=state.revision;
      yes.onclick=async()=>{const current=readCard(card.node);closeMark();if(!active||session!==started||state.revision!==revision||!selected||!isHome())return;if(!current||current.bvid!==card.bvid||current.coverNode!==card.coverNode||!validIdentity(card)){message('视频卡片已变化，请重新选择。');return;}if(await change('mark',{video:metadata(current)})){message('已标记这条视频。再次用镰刀点击杂草即可清理；更多玩法中可撤销标记。');offerUploader(current);}};
      no.onclick=()=>{closeMark();message('已取消，没有隐藏或标记视频。');};markPrompt.append(p,yes,no);panel.append(markPrompt);yes.focus();
    }
    function uploaderSourceValid(card,uid) {
      const current=readCard(card.node);
      return active&&selected&&isHome()&&current&&current.bvid===card.bvid&&current.coverNode===card.coverNode&&validIdentity(card)&&uploaderOf(current)===uid&&!protectedCard(current);
    }
    function offerUploader(card) {
      const uid=uploaderOf(card);if(!uid||!uploaderSourceValid(card,uid))return;
      closeMark();markTarget=card;
      const panel=root.querySelector('.farm-panel'),prompt=document.createElement('div');
      markPrompt=prompt;prompt.className='farm-uploader-offer farm-reselect-prompt';prompt.setAttribute('role','group');prompt.setAttribute('aria-label','按 UP 主标记杂草');
      const text=document.createElement('p');text.textContent=`已标记这条视频。可预览本页同一 UP 主（UID ${uid}）的其他视频，再决定是否一起标记。`;
      const preview=document.createElement('button'),done=document.createElement('button');preview.type=done.type='button';preview.className='farm-uploader-preview';preview.textContent='预览本页同 UP 视频';done.textContent='完成';
      preview.onclick=()=>{if(markPrompt!==prompt)return;if(!uploaderSourceValid(card,uid)){closeMark();message('来源卡片或 UP 主已变化，请重新选择。');return;}previewUploader(card,uid);};
      done.onclick=closeMark;prompt.append(text,preview,done);panel.append(prompt);
    }
    function previewUploader(source,uid) {
      closeMark();markTarget=source;
      const seen=new Set(),preview=[],limit=Math.max(0,200-(state.marked?.length||0));let omitted=0;
      for(const node of document.querySelectorAll(cards)) {
        const card=readCard(node);
        if(!card||seen.has(card.bvid)||!validIdentity(card)||uploaderOf(card)!==uid||protectedCard(card)||state.marked?.includes(card.bvid)||state.cleared.some(video=>video.bvid===card.bvid))continue;
        seen.add(card.bvid);if(preview.length<limit)preview.push(card);else omitted++;
      }
      const panel=root.querySelector('.farm-panel'),prompt=document.createElement('div');markPrompt=prompt;
      prompt.className='farm-uploader-prompt farm-reselect-prompt';prompt.setAttribute('role','group');prompt.setAttribute('aria-label','确认本页同 UP 视频标记');
      const text=document.createElement('p');text.textContent=`UID ${uid} · 本页 ${preview.length} 条待标记视频。农田、已收纳和已标记视频已跳过。确认只标记下列视频，之后仍逐条挥镰刀清理。${omitted?`本局标记上限为 200 条，另有 ${omitted} 条未加入。`:''}`;
      const list=document.createElement('ol');list.className='farm-uploader-list';
      for(const card of preview){const item=document.createElement('li');item.dataset.bvid=card.bvid;item.textContent=card.title;list.append(item);}
      const confirm=document.createElement('button'),cancel=document.createElement('button');confirm.type=cancel.type='button';confirm.className='farm-uploader-confirm';cancel.className='farm-uploader-cancel';confirm.textContent=`确认标记 ${preview.length} 条`;confirm.disabled=!preview.length;cancel.textContent='取消';
      const started=session,revision=state.revision;
      confirm.onclick=async()=>{
        if(markPrompt!==prompt||busy)return;
        if(session!==started||state.revision!==revision||!uploaderSourceValid(source,uid)){closeMark();message('来源卡片或状态已变化，请重新预览。');return;}
        // Re-read only the nodes shown above: recycled/removed cards and new
        // arrivals cannot silently expand a user's confirmed set of videos.
        const current=preview.map(card=>{
          const next=readCard(card.node);
          return next&&next.bvid===card.bvid&&next.coverNode===card.coverNode&&validIdentity(card)&&uploaderOf(next)===uid&&!protectedCard(next)&&!state.marked?.includes(next.bvid)&&!state.cleared.some(video=>video.bvid===next.bvid)?next:null;
        }).filter(Boolean);
        closeMark();if(!current.length){message('预览视频已变化或受保护，没有新增标记。');return;}
        if(await change('markBatch',{videos:current.map(metadata)}))message(`已标记本页 ${state.lastBatch.length} 条同 UP 视频。变化或受保护的视频已跳过；逐条用镰刀清理，每条 +1 纤维。除草设置中可撤销上批标记。`);
      };
      cancel.onclick=()=>{closeMark();message('已取消本次批量标记。');};prompt.append(text,list,confirm,cancel);panel.append(prompt);(preview.length?confirm:cancel).focus();
    }
    function exit(){try{localAI?.destroy();}catch(error){console.warn('Local AI cleanup:',error);}localAI=null;extra?.destroy();session++;active=false;selected=false;closeMark();for(const node of [...bindings.keys()])detach(node);scythe?.remove();controls?.remove();controls=scythe=undo=fiber=editor=save=settings=unmark=batchUndo=null;}
    // Extra cards bypass the BV-only farming input path, but use the same scythe.
    for(const type of ['pointerdown','mousedown','mouseup','click'])window.addEventListener(type,event=>{
      if(!active||!selected||!isHome()||event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||!(event.target instanceof Element)||event.composedPath().includes(root.host))return;
      const card=extra?.read(event.target.closest(extra.selectors));
      if(!card||!card.coverNode.contains(event.target)||!matches(card))return;
      event.preventDefault();event.stopImmediatePropagation();if(type==='click')void cut(card);
    },true);
    chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes['bilimash.weeds.v1'])void read().catch(error=>{if(active)message(error.message);});});
    function closeSettings(){if(settings){settings.hidden=true;controls.querySelector('[aria-expanded]')?.setAttribute('aria-expanded','false');}}
    return Object.freeze({ready,read,mount,exit,reconcile,cut,setSelected,matches,closeSettings});
  }
  globalThis.BiliMashWeeds=Object.freeze({create});
})();
