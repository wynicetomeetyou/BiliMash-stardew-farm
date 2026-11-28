/* Session-only labels for native videos, and an opt-in timing fishing game. */
(() => {
  'use strict';
  const safeVideo = item => {
    try {
      const url = new URL(item?.url);
      return url.protocol === 'https:' && url.hostname === 'www.bilibili.com' && !url.port && !url.username && !url.password && /^\/video\/BV[0-9A-Za-z]{10}\/?$/.test(url.pathname) ? url.origin + url.pathname.replace(/\/?$/, '/') : null;
    } catch { return null; }
  };
  const safeCover = value => {try {const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:null;}catch{return null;}};
  globalThis.BiliMashFarmActivities = Object.freeze({mount(parent,{asset,getItems,getCandidates,collect,getEpoch,message=()=>{}}) {
    const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};
    const button=(action,label,handler)=>{const el=node('button','',label);el.type='button';el.dataset.action=action;el.addEventListener('click',handler);return el;};
    const image=(file,cls)=>{const el=node('img',cls);el.src=asset(file);el.alt='';el.draggable=false;return el;};
    const section=(cls,title,file)=>{const el=node('details',cls);el.setAttribute('name','farm-activity-section');const summary=node('summary');summary.append(image(file),document.createTextNode(title));el.append(summary);return el;};
    const box=node('section','farm-activities'),chest=section('farm-chest','视频木箱','farm-expansion-chest.png'),fishing=section('farm-fishing','钓视频','farm-fishing-rod.png');
    const style=node('style');style.textContent=`
      .farm-activities{margin-top:8px;border-top:1px solid #7d9d77;padding-top:6px;font-size:12px}
      .farm-activities>details{border-bottom:1px solid #d3aa6b;padding:5px 0}.farm-activities summary{cursor:pointer;min-height:26px;line-height:26px}.farm-activities summary img{display:inline-block;width:22px;height:22px;object-fit:contain;image-rendering:pixelated;vertical-align:middle;margin-right:6px}
      .farm-activities button,.farm-activities input,.farm-activities select,.farm-chest-next{box-sizing:border-box;border:1px solid #7d9d77;color:inherit;background:#f5dba8;font:inherit;min-height:28px;padding:4px 6px}.farm-activities button,.farm-chest-next{cursor:pointer}.farm-activities button:disabled{opacity:.55;cursor:default}.farm-activities :focus-visible{outline:2px solid #68411e;outline-offset:2px}
      .farm-chest-controls,.farm-chest-add,.farm-fish-actions{display:flex;gap:5px;flex-wrap:wrap;margin:6px 0}.farm-chest-name{width:140px;flex:1;min-width:80px}.farm-chest-select,.farm-chest-item-select{width:100%;min-width:0}.farm-chest-add select{flex:1;width:140px}.farm-chest-rows{max-height:150px;overflow:auto}.farm-chest-row{display:flex;align-items:center;gap:5px;border-top:1px solid #d3aa6b;padding:4px 0}.farm-chest-row a{flex:1;min-width:0;overflow-wrap:anywhere;color:inherit}.farm-chest-row small{white-space:nowrap}.farm-chest-next{display:inline-block;margin:5px 0}
      .farm-fish-panel{border:7px solid transparent;border-image:url('${asset('farm-panel.png')}') 20 fill stretch;padding:6px;margin-top:5px;max-width:340px}.farm-fishing-status{min-height:38px;line-height:1.6}.farm-fish-game{display:flex;align-items:center;gap:14px}.farm-fish-game-controls{flex:1;min-width:0}.farm-fish-track{position:relative;flex:none;width:57px;height:225px;background:url('${asset('farm-fishing-track.png')}') center/100% 100%;image-rendering:pixelated}.farm-fish-target{position:absolute;left:25.5px;width:13.5px;top:53.1px;height:49.5px;display:flex;flex-direction:column}.farm-fish-target img{display:block;width:100%;image-rendering:pixelated}.farm-fish-target-cap{height:3px;flex:none}.farm-fish-target-middle{height:0;flex:1;min-height:0}.farm-fish-marker{position:absolute;left:32.25px;width:15px;height:15px;object-fit:contain;image-rendering:pixelated;transform:translate(-50%,-50%)}.farm-fish-meter{display:block;width:100%;height:14px;accent-color:#638444}.farm-fish-hold{touch-action:none;user-select:none;min-width:110px}.farm-fish-preview{display:flex;align-items:center;gap:8px;overflow-wrap:anywhere}.farm-fish-preview img{width:88px;height:50px;object-fit:cover}.farm-fish-preview span{min-width:0}.farm-fish-keys{font-size:11px;line-height:1.5}
      @media(prefers-reduced-motion:reduce){.farm-fish-marker{display:none}.farm-activities *{scroll-behavior:auto!important;transition:none!important;animation:none!important}}
    `;
    box.append(chest,fishing);parent.append(style,box);
    let active=true,epoch=getEpoch(),nextGroup=0,selected='',groups=[],groupSignature='',groupTimer=null,pending=false,generation=0,fishTimer=null;
    let fish={phase:'idle',candidate:null,epoch:null,started:0,heldAt:0};
    const groupsBody=node('div','farm-chest-body');chest.append(groupsBody);
    const fishPanel=node('div','farm-fish-panel');fishing.append(fishPanel);
    const inventory=()=>new Map((getItems()||[]).filter(item=>item?.kind==='video'&&item.id!=null&&safeVideo(item)).map(item=>[String(item.id),item]));
    const full=()=>(getItems()||[]).filter(item=>item&&!item.placement&&!item.drop).length>=6;
    const setStatus=text=>{const status=fishPanel.querySelector('.farm-fishing-status');if(status)status.textContent=text;};
    const stopTimer=()=>{clearTimeout(fishTimer);fishTimer=null;};
    const isVisible=()=>{if(document.hidden||!box.isConnected||!fishing.open)return false;for(let el=box;el;el=el.parentElement){if(el.hidden||(el.tagName==='DETAILS'&&!el.open))return false;}return true;};
    const currentCandidate=()=>{
      if(!fish.candidate||fish.epoch!==getEpoch())return null;
      const original=fish.candidate;
      return (getCandidates()||[]).find(item=>item&&item.key===original.key&&item.bvid===original.bvid&&safeVideo(item)===safeVideo(original)&&(!original.card||item.card===original.card))||null;
    };
    function cleanGroups() {
      const items=inventory();for(const group of groups){group.ids=group.ids.filter(id=>items.has(id));for(const id of group.opened)if(!group.ids.includes(id))group.opened.delete(id);}
      if(!groups.some(group=>group.id===selected))selected=groups[0]?.id||'';
      return items;
    }
    function videoLink(item,label,group,isNext=false) {
      const a=node('a',isNext?'farm-chest-next':'',label),url=safeVideo(item),id=String(item.id);a.href=url;a.target='_blank';a.rel='noopener noreferrer';
      if(isNext)a.dataset.action='group-next';
      const open=event=>{
        if(event.type==='auxclick'&&event.button!==1)return;
        const live=inventory().get(id);
        if(!active||getEpoch()!==epoch||!groups.includes(group)||!group.ids.includes(id)||!live||safeVideo(live)!==url){event.preventDefault();refresh();return;}
        group.opened.add(id);clearTimeout(groupTimer);groupTimer=setTimeout(()=>{groupTimer=null;if(active)renderGroups();},0);
      };
      a.addEventListener('click',open);a.addEventListener('auxclick',open);return a;
    }
    function renderGroups() {
      const items=cleanGroups(),group=groups.find(g=>g.id===selected),previous=groupsBody.querySelector('.farm-chest-item-select')?.value;
      const signature=JSON.stringify([selected,groups.map(g=>[g.id,g.name,g.ids,[...g.opened]]),[...items].map(([id,item])=>[id,item.title,safeVideo(item)])]);
      if(signature===groupSignature)return;groupSignature=signature;
      groupsBody.replaceChildren();
      const hint=node('p','','本局分组只整理已收纳的视频；恢复原视频后会移出分组。');groupsBody.append(hint);
      const select=node('select','farm-chest-select');select.setAttribute('aria-label','选择视频分组');
      for(const entry of groups){const option=node('option','',entry.name);option.value=entry.id;select.append(option);}select.value=selected;select.disabled=!groups.length;select.onchange=()=>{selected=select.value;renderGroups();};groupsBody.append(select);
      const controls=node('div','farm-chest-controls'),name=node('input','farm-chest-name');name.type='text';name.maxLength=24;name.placeholder='分组名称';name.setAttribute('aria-label','分组名称');name.value=group?.name||'';
      const readName=()=>{const value=name.value.trim();if(!value){message('请填写分组名称。');name.focus();return null;}return value.slice(0,24);};
      const create=()=>{const value=readName();if(!value)return;const id=String(++nextGroup);groups.push({id,name:value,ids:[],opened:new Set()});selected=id;renderGroups();};
      const rename=button('group-rename','改名',()=>{const value=readName();if(value&&group){group.name=value;renderGroups();}});rename.disabled=!group;
      const remove=button('group-delete','删除分组',()=>{if(!group)return;groups=groups.filter(g=>g!==group);selected=groups[0]?.id||'';renderGroups();});remove.disabled=!group;
      name.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();create();}});controls.append(name,button('group-create','新建',create),rename,remove);groupsBody.append(controls);
      const addRow=node('div','farm-chest-add'),choices=node('select','farm-chest-item-select');choices.setAttribute('aria-label','选择背包视频');
      for(const [id,item] of items){if(group?.ids.includes(id))continue;const option=node('option','',item.title||'原视频');option.value=id;choices.append(option);}if([...choices.options].some(o=>o.value===previous))choices.value=previous;
      const add=button('group-add','加入分组',()=>{const id=choices.value;if(group&&items.has(id)&&!group.ids.includes(id)){group.ids.push(id);renderGroups();}});add.disabled=!group||!choices.options.length;choices.disabled=!choices.options.length;addRow.append(choices,add);groupsBody.append(addRow);
      if(!group){groupsBody.append(node('p','','新建分组后，可加入任意已收纳的视频。'));return;}
      const next=group.ids.find(id=>!group.opened.has(id));
      if(next)groupsBody.append(videoLink(items.get(next),'打开下一条',group,true));
      else if(group.ids.length)groupsBody.append(button('group-restart','已打开全部 · 重新开始',()=>{group.opened.clear();renderGroups();}));
      const rows=node('div','farm-chest-rows');
      for(const id of group.ids){const item=items.get(id),row=node('div','farm-chest-row');row.dataset.id=id;row.append(videoLink(item,item.title||'打开原视频',group));if(group.opened.has(id))row.append(node('small','','已打开'));const remove=button('group-remove','移出',()=>{group.ids=group.ids.filter(value=>value!==id);group.opened.delete(id);renderGroups();});remove.setAttribute('aria-label',`移出分组：${item.title||'原视频'}`);row.append(remove);rows.append(row);}groupsBody.append(rows);
      if(!group.ids.length)groupsBody.append(node('p','','这个分组还没有视频。'));
    }
    function cancelFishing(text='已收竿。视频仍在原处。') {
      generation++;stopTimer();fish={phase:'idle',candidate:null,epoch:null,started:0,heldAt:0};if(active)renderFishing(text);
    }
    function miss(text) {
      stopTimer();fish.phase='missed';fish.candidate=null;renderFishing(text);
    }
    function drawMeter() {
      const amount=Math.min(100,Math.max(0,(performance.now()-fish.heldAt)/15)),meter=fishPanel.querySelector('.farm-fish-meter'),marker=fishPanel.querySelector('.farm-fish-marker');
      if(meter){meter.value=amount;meter.setAttribute('aria-valuetext',`${Math.round(amount)}%，绿色区域为 55% 至 80%`);}if(marker)marker.style.top=(141-amount*1.32)*1.5+'px';
    }
    function tick() {
      fishTimer=null;if(!active)return;
      if(!isVisible()||fish.epoch!==getEpoch()){cancelFishing();return;}
      if(!currentCandidate()){miss('这条视频已离开当前页面，请重新抛竿。');return;}
      const now=performance.now();
      if(fish.phase==='waiting'&&now-fish.started>=700){fish.phase='bite';renderFishing('咬钩了！按住接鱼，到绿色区域松开。');}
      if(fish.phase==='holding'){drawMeter();if(now-fish.heldAt>=1500){miss('松开晚了，视频已放生。可以再试一次。');return;}}
      else if(fish.phase==='bite'&&now-fish.started>=6500){miss('咬钩后没有接住，视频仍在原处。');return;}
      if(['waiting','bite','holding'].includes(fish.phase))fishTimer=setTimeout(tick,40);
    }
    function cast() {
      if(!active||pending||!isVisible())return;
      if(full()){setStatus('原背包六格已满，先放置或恢复一条视频。');return;}
      const candidate=(getCandidates()||[]).find(item=>item?.key&&/^BV[0-9A-Za-z]{10}$/.test(item.bvid)&&safeVideo(item)?.includes('/'+item.bvid+'/'));
      if(!candidate){setStatus('当前没有可钓的视频。请先让真实视频卡片出现在页面中。');return;}
      stopTimer();generation++;fish={phase:'waiting',candidate:{...candidate},epoch:getEpoch(),started:performance.now(),heldAt:0};renderFishing('已抛竿，等待咬钩……');fishTimer=setTimeout(tick,40);
    }
    function hold(event) {
      if(fish.phase!=='bite'||pending||!isVisible())return;
      if(event.type==='keydown'&&(![' ','Enter'].includes(event.key)||event.repeat))return;
      if(event.type==='pointerdown'&&event.button!==0)return;
      event.preventDefault();if(!currentCandidate()){miss('这条视频已变化，请重新抛竿。');return;}
      fish.phase='holding';fish.heldAt=performance.now();fishing.dataset.state='holding';event.currentTarget.setAttribute('aria-pressed','true');
      if(event.type==='pointerdown'&&event.pointerId!==undefined){try{event.currentTarget.setPointerCapture(event.pointerId);}catch{}}
      setStatus('保持按住，鱼到绿色区域时松开。');drawMeter();
    }
    function release(event) {
      if(fish.phase!=='holding')return;
      if(event.type==='keyup'&&![' ','Enter'].includes(event.key))return;
      event.preventDefault();if(!isVisible()||fish.epoch!==getEpoch()){cancelFishing();return;}
      if(!currentCandidate()){miss('这条视频已变化，请重新抛竿。');return;}
      const elapsed=performance.now()-fish.heldAt;stopTimer();
      if(elapsed<825||elapsed>1200){miss('没有在绿色区域松开，视频已放生。可以再试一次。');return;}
      fish.phase='caught';renderFishing('接住了！确认收纳会使用原背包的一格。');fishPanel.querySelector('[data-action="fish-collect"]')?.focus({preventScroll:true});
    }
    async function confirmCollect() {
      if(!active||pending||fish.phase!=='caught'||!isVisible())return;
      if(fish.epoch!==getEpoch()){cancelFishing('本局已变化，请重新抛竿。');return;}
      if(!currentCandidate()){miss('这条视频已变化，请重新抛竿。');return;}
      if(full()){setStatus('原背包六格已满。先腾出一格，再重试或放生。');return;}
      const token=++generation,candidate=fish.candidate,round=fish.epoch;
      pending=true;fish.phase='collecting';renderFishing('正在收纳，请稍候。');
      try {
        const result=await collect(candidate,round);
        if(result===false||result?.ok===false)throw Error(result?.error||'收纳未完成，请重试或放生。');
        if(active&&token===generation&&round===getEpoch()){cancelFishing('已收纳到原背包，可在视频木箱中分组。');renderGroups();}
      } catch(error) {
        if(active&&token===generation&&round===getEpoch()){
          if(currentCandidate()){fish.phase='caught';renderFishing(String(error?.message||'收纳失败，请重试或放生。').slice(0,180));}
          else miss('视频位置已变化，本次未继续收纳。请重新抛竿。');
        }
      } finally {pending=false;if(active){const castButton=fishPanel.querySelector('[data-action="fish-cast"]');if(castButton)castButton.disabled=false;const take=fishPanel.querySelector('[data-action="fish-collect"]');if(take)take.disabled=fish.phase!=='caught';}}
    }
    function renderFishing(text='从当前页面的真实视频中钓取，接住后可收纳或放生。') {
      fishing.dataset.state=fish.phase;fishPanel.replaceChildren();
      const status=node('p','farm-fishing-status',text);status.setAttribute('role','status');status.setAttribute('aria-live','polite');fishPanel.append(status);
      if(['waiting','bite','holding'].includes(fish.phase)) {
        const track=node('div','farm-fish-track'),target=node('span','farm-fish-target'),marker=image('farm-fish.png','farm-fish-marker');track.setAttribute('aria-hidden','true');marker.style.top='211.5px';target.append(image('farm-fishing-bar-top.png','farm-fish-target-cap'),image('farm-fishing-bar-middle.png','farm-fish-target-middle'),image('farm-fishing-bar-bottom.png','farm-fish-target-cap'));track.append(target,marker);
        const meter=node('progress','farm-fish-meter');meter.max=100;meter.value=0;meter.setAttribute('aria-label','接鱼力度，55% 至 80% 时松开');
        const holdButton=button('fish-hold',fish.phase==='waiting'?'等待咬钩':'按住接鱼',()=>{});holdButton.className='farm-fish-hold';holdButton.disabled=fish.phase==='waiting';holdButton.setAttribute('aria-pressed','false');holdButton.addEventListener('pointerdown',hold);holdButton.addEventListener('pointerup',release);holdButton.addEventListener('pointercancel',()=>cancelFishing());holdButton.addEventListener('keydown',hold);holdButton.addEventListener('keyup',release);holdButton.addEventListener('blur',()=>{if(fish.phase==='holding')cancelFishing();});
        const actions=node('div','farm-fish-actions'),game=node('div','farm-fish-game'),controls=node('div','farm-fish-game-controls');actions.append(holdButton,button('fish-cancel','收竿',()=>cancelFishing()));controls.append(node('p','farm-fish-keys','鼠标或触屏按住；键盘按住空格或 Enter。到绿色区域（55%–80%）松开。'),meter,actions);game.append(track,controls);fishPanel.append(game);
        if(fish.phase==='bite')holdButton.focus({preventScroll:true});
      } else if(['caught','collecting'].includes(fish.phase)) {
        const preview=node('div','farm-fish-preview'),cover=safeCover(fish.candidate.cover);if(cover){const img=node('img');img.src=cover;img.alt='';preview.append(img);}preview.append(node('span','',fish.candidate.title||'当前页面的原视频'));fishPanel.append(preview);
        const actions=node('div','farm-fish-actions'),take=button('fish-collect',fish.phase==='collecting'?'收纳中':'收纳到背包',confirmCollect),release=button('fish-release','放生',()=>cancelFishing('已放生，视频仍在原处。'));take.disabled=pending||fish.phase==='collecting';release.disabled=fish.phase==='collecting';actions.append(take,release);fishPanel.append(actions);
      } else {const castButton=button('fish-cast','抛竿',cast);castButton.disabled=pending;fishPanel.append(castButton);}
    }
    function reset() {
      if(!active)return;clearTimeout(groupTimer);groupTimer=null;groups=[];selected='';nextGroup=0;epoch=getEpoch();cancelFishing();renderGroups();
    }
    function refresh() {
      if(!active)return;if(epoch!==getEpoch()){reset();return;}renderGroups();
      if(fish.candidate&&fish.phase!=='collecting'&&!currentCandidate())miss('这条视频已变化，请重新抛竿。');
      if(!isVisible()&&fish.phase!=='idle')cancelFishing();
    }
    const visibility=()=>{if(document.hidden)cancelFishing();};document.addEventListener('visibilitychange',visibility);
    const closed=()=>{if(!isVisible()&&fish.phase!=='idle')cancelFishing();};
    const details=[];for(let el=fishing;el;el=el.parentElement)if(el.tagName==='DETAILS'){el.addEventListener('toggle',closed);details.push(el);}
    box.addEventListener('keydown',event=>{if(event.key==='Escape'&&fishing.open){event.preventDefault();cancelFishing();fishing.open=false;fishing.querySelector('summary').focus({preventScroll:true});}});
    renderGroups();renderFishing();
    return Object.freeze({refresh,reset,exit(){if(!active)return;active=false;generation++;stopTimer();clearTimeout(groupTimer);groups=[];fish.candidate=null;document.removeEventListener('visibilitychange',visibility);for(const el of details)el.removeEventListener('toggle',closed);box.remove();style.remove();}});
  }});
})();
