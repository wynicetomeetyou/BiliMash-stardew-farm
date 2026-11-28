/* Optional title classification UI; all game writes go through the existing weed store. */
(() => {
  'use strict';
  const SCOPE='bilimash-local-ai';
  const CHUNK=10;
  function mount({settings,asset,snapshot,prepare,candidates,readCard,validIdentity,protectedCard,metadata,commit}) {
    const box=document.createElement('section');box.className='farm-local-ai';box.setAttribute('aria-label','本地AI除草');
    const style=document.createElement('style');
    style.textContent='.farm-local-ai{margin-top:10px;padding-top:8px;border-top:1px solid #9c763b}.farm-local-ai h4{font-size:13px;margin:0 0 5px}.farm-local-ai label{font-size:12px}.farm-local-ai textarea{min-height:48px}.farm-local-ai-actions{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.farm-local-ai button{border:1px solid #9c763b;padding:5px 8px;color:inherit;background:#eed5a0;font:inherit;cursor:pointer}.farm-local-ai button:disabled{opacity:.55;cursor:default}.farm-local-ai-status{font-size:12px;line-height:1.5;overflow-wrap:anywhere}.farm-local-ai-results{max-height:100px;overflow:auto;padding-left:20px;font-size:12px;overflow-wrap:anywhere}.farm-local-ai textarea:focus-visible,.farm-local-ai button:focus-visible{outline:2px solid #5a6a30;outline-offset:2px}';
    style.textContent+='.farm-local-ai h4{display:flex;align-items:center;gap:6px}.farm-local-ai-icon{width:24px;height:24px;object-fit:contain;image-rendering:pixelated}.farm-local-ai-interpretation{color:#4b2b17;font-weight:600}';
    style.textContent+='.farm-local-ai-actions{align-items:center}.farm-local-ai-primary{display:flex;align-items:center;flex-wrap:wrap;gap:8px}.farm-local-ai-model{font-size:11px;color:#5c3e23;white-space:nowrap}.farm-local-ai-status:empty{display:none}';
    const title=document.createElement('h4'),icon=document.createElement('img');icon.className='farm-local-ai-icon';icon.src=asset('farm-weed.png');icon.alt='';icon.setAttribute('aria-hidden','true');title.append(icon,document.createTextNode('本地 AI 除草'));
    const label=document.createElement('label');label.textContent='今天不想看什么？';
    const input=document.createElement('textarea');input.rows=2;input.maxLength=300;input.placeholder='例如：只看学习相关的视频，或不看制造焦虑的视频';input.setAttribute('aria-label','今天不想看什么');label.append(input);
    const hint=document.createElement('p');hint.textContent='读取首页下方约 6 排及轮播、直播、番剧等已加载卡片，最多 120 条。';
    const interpretation=document.createElement('p');interpretation.className='farm-local-ai-interpretation';interpretation.hidden=true;
    const actions=document.createElement('div');actions.className='farm-local-ai-actions';
    const scan=document.createElement('button');scan.type='button';scan.textContent='识别本页杂草';
    const model=document.createElement('span');model.className='farm-local-ai-model';model.textContent='Spark-X2.6-4B';
    const primary=document.createElement('div');primary.className='farm-local-ai-primary';primary.append(scan,model);
    const cancel=document.createElement('button');cancel.type='button';cancel.className='farm-local-ai-cancel';cancel.textContent='取消识别';cancel.hidden=true;
    const status=document.createElement('p');status.className='farm-local-ai-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    const list=document.createElement('ol');list.className='farm-local-ai-results';list.hidden=true;
    actions.append(primary,cancel);box.append(style,title,label,hint,actions,interpretation,status,list);settings.append(box);
    let alive=true,pending=null,generation=0,timer=null;
    const send=data=>chrome.runtime.sendMessage({scope:SCOPE,...data});
    function idle(){clearInterval(timer);timer=null;pending=null;scan.disabled=false;input.disabled=false;cancel.hidden=true;cancel.disabled=false;}
    function stop(notify=true){const id=pending;generation++;idle();if(id)void send({action:'cancel',requestId:id}).catch(()=>{});if(notify)status.textContent='已取消，本次没有新增标记。';}
    cancel.onclick=()=>stop();
    scan.onclick=async()=>{
      if(!alive||pending)return;
      const instruction=input.value.trim(),before=snapshot();
      if(!instruction){status.textContent='先写一句你不想看的内容。';input.focus();return;}
      if(!before.active||!before.home||before.busy){status.textContent='请在首页进入农场，等待当前操作完成后重试。';return;}
      const token=++generation;pending=crypto.randomUUID();scan.disabled=true;input.disabled=true;cancel.hidden=false;list.replaceChildren();list.hidden=true;interpretation.hidden=true;
      const started=Date.now();let group=1,total=0;
      const progress=()=>{status.textContent=total?`本地模型正在辨认 ${total} 个标题 · 第 ${group} / ${Math.ceil(total/CHUNK)} 批 · ${Math.floor((Date.now()-started)/1000)} 秒，可随时取消。`:'正在读取下方推荐卡片，完成后恢复滚动位置。';};
      progress();timer=setInterval(progress,1000);
      try{
      if(prepare)await prepare(()=>!alive||token!==generation);
      if(!alive||token!==generation)return;
      const identity=card=>card.recommendation?card.key:card.bvid;
      const seen=new Set(),batch=[];
      for(const card of candidates()){
        const key=identity(card);
        if(seen.has(key)||!validIdentity(card)||protectedCard(card)||before.marked.includes(key)||before.cleared.includes(key))continue;
        seen.add(key);batch.push({card,title:card.title});if(batch.length===120)break;
      }
      if(!batch.length){status.textContent='本页没有可识别的新卡片。农田、背包和已标记内容已跳过。';return;}
      total=batch.length;progress();
      const ids=[];let uncertainCount=0,description='';
      for(let offset=0;offset<batch.length;offset+=CHUNK){
        if(!alive||token!==generation)return;
        group=offset/CHUNK+1;progress();pending=crypto.randomUUID();
        const chunk=batch.slice(offset,offset+CHUNK);
        const response=await send({action:'analyze',requestId:pending,instruction,titles:chunk.map((item,i)=>({id:i+1,title:(item.card.modelTitle||item.title).slice(0,180)}))});
        if(!alive||token!==generation)return;
        if(!response?.ok)throw Error(response?.error||'本地识别失败，本次未标记。');
        const selected=response.matches;
        if(!Array.isArray(selected)||new Set(selected).size!==selected.length||selected.some(id=>!Number.isInteger(id)||id<1||id>chunk.length))throw Error('模型结果无效，本次未标记。');
        ids.push(...selected.map(id=>id+offset));
        if(typeof response.interpretation==='string'&&response.interpretation.length<=360)description=response.interpretation;
        if(Number.isInteger(response.uncertain_count)&&response.uncertain_count>0)uncertainCount+=response.uncertain_count;
      }
        clearInterval(timer);
        interpretation.textContent='本次理解：'+description;interpretation.hidden=!description;
        const uncertain=uncertainCount?`另有 ${uncertainCount} 条标题信息不足，已跳过。`:'';
        const now=snapshot();
        if(!now.active||!now.home||now.session!==before.session||now.revision!==before.revision||now.busy){status.textContent='识别期间农场状态已变化，本次结果已丢弃。请重新识别。';return;}
        const matched=ids.map(id=>batch[id-1]).map(({card,title})=>{
          const current=readCard(card.node);
          return current&&identity(current)===identity(card)&&current.title===title&&current.modelTitle===card.modelTitle&&current.coverNode===card.coverNode&&validIdentity(current)&&!protectedCard(current)?current:null;
        }).filter(Boolean);
        if(!matched.length){status.textContent=`已识别 ${batch.length} 条卡片。`+(ids.length?'命中的卡片已变化，本次未标记。':'没有发现需要标记的标题，本次未标记。')+uncertain;return;}
        // The only mutation, after every transport/result/lifecycle check has passed.
        cancel.disabled=true;status.textContent='识别完成，正在保存杂草标记。';
        if(!await commit(matched.map(metadata))){status.textContent='未能保存本次标记。请等待当前操作完成后重试。';return;}
        if(!alive)return;
        const added=new Set(snapshot().marked.filter(id=>!before.marked.includes(id)));
        for(const card of matched.filter(card=>added.has(identity(card)))){const item=document.createElement('li');item.textContent=card.title;list.append(item);}
        list.hidden=!list.childElementCount;
        status.textContent=`已标记 ${list.childElementCount} 条卡片 · 共识别 ${batch.length} 条 · ${Math.floor((Date.now()-started)/1000)} 秒。${uncertain}选择镰刀，点击杂草清理。`;
      }catch(error){if(alive&&token===generation)status.textContent=String(error.message||'识别失败，本次未标记。');}
      finally{if(alive&&token===generation)idle();}
    };
    return Object.freeze({destroy(){alive=false;stop(false);box.remove();}});
  }
  globalThis.BiliMashLocalAI=Object.freeze({mount});
})();
