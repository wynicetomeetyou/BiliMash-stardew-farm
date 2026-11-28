(() => {
  'use strict';
  if (document.getElementById('bilicraft-root')) return;
  const host = document.createElement('div');
  host.id = 'bilicraft-root';
  host.style.cssText = 'all:initial!important;color:#233a35!important;font:14px/1.5 "Microsoft YaHei",system-ui,sans-serif!important;position:fixed!important;inset:0!important;z-index:2147483600!important;pointer-events:none!important;';
  document.documentElement.append(host);
  const shadow = host.attachShadow({mode: 'open'});
  const $ = query => shadow.querySelector(query);
  const asset = name => chrome.runtime.getURL(`assets/${name}`);
  shadow.innerHTML = `<style>
    :host{font:14px/1.5 "Microsoft YaHei",system-ui,sans-serif;color:#233a35;color-scheme:light}*{box-sizing:border-box}button,a{-webkit-tap-highlight-color:transparent}button{font:inherit;color:inherit;cursor:pointer}button:focus-visible,a:focus-visible{outline:3px solid #9c532c;outline-offset:3px}[hidden]{display:none!important}
    .world{position:fixed;inset:0;overflow:hidden;pointer-events:none}.world-card{position:absolute;width:256px;background:transparent;border:0;box-shadow:none;pointer-events:auto;color:#18191c}.world-card img{display:block;width:100%;height:auto;object-fit:cover}.world-card a,.world-card .visual{display:block;text-decoration:none;color:inherit}.world-card .caption{padding:7px 0;font-size:14px;line-height:20px;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.world-card[data-kind="avatar"] img{border-radius:50%;object-fit:cover}.world-card[data-kind="icon"] img{object-fit:contain}
    .badge{position:fixed;top:92px;right:24px;display:flex;align-items:center;gap:12px;pointer-events:auto;border:14px solid transparent;border-image:url('${asset('farm-panel.png')}') 20 fill stretch;image-rendering:pixelated}.badge b{font:bold 15px/1.2 system-ui,sans-serif;letter-spacing:.4px}.badge small{display:block;font-size:11px;margin-top:3px}.badge button{border:0;background:transparent;padding:5px 7px;font-size:12px;text-decoration:underline}.badge button:disabled{opacity:.5;cursor:default}
    .capture-panel{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);width:min(454px,calc(100vw - 32px));border:20px solid transparent;border-image:url('${asset('farm-panel.png')}') 20 fill stretch;pointer-events:auto}.capture-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}.capture-heading strong{font-size:15px}.capture-heading button{border:0;background:transparent;padding:4px;text-decoration:underline;font-size:12px}.capture-heading button[aria-pressed="true"]{font-weight:bold}.hotbar{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:3px}.slot{position:relative;aspect-ratio:1;min-width:0;display:grid;place-items:center;border:0;background:transparent url('${asset('farm-slot.png')}') center/100% 100%;image-rendering:pixelated;padding:10px 6px}.slot.active:after{content:'';position:absolute;inset:0;background:url('${asset('farm-slot-selected.png')}') center/100% 100%;pointer-events:none}.slot img{width:100%;height:34px;object-fit:cover;image-rendering:auto}.slot .num{position:absolute;top:3px;left:6px;font:11px monospace}.itemname{text-align:center;font-size:12px;margin-top:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .outline{position:fixed;pointer-events:none;border:2px solid #8c693c;background:#f2d6a110;overflow:hidden}.progress{position:absolute;bottom:0;height:5px;left:0;background:#5d8567;width:0}.ghost{position:fixed;width:256px;height:186px;border:2px dashed #8c693c;background:#f2d6a126;opacity:.8;pointer-events:none;overflow:hidden}.ghost img{width:100%;height:140px;object-fit:cover;opacity:.7}.ghost span{display:block;background:#f5dda9;font-size:11px;text-align:center;padding:7px}.toast{position:fixed;top:24px;left:50%;transform:translateX(-50%);padding:5px 8px;max-width:90vw;border:14px solid transparent;border-image:url('${asset('farm-panel.png')}') 20 fill stretch;font-size:13px;z-index:10}.drop{position:fixed;width:74px;height:46px;object-fit:cover;z-index:4;pointer-events:none}
    .floating-drop{position:absolute;width:68px;height:68px;padding:4px;background:transparent;border:0;pointer-events:auto;cursor:pointer;filter:drop-shadow(0 10px 5px #0005)}.floating-drop img{width:100%;height:100%;object-fit:contain;animation:float-item 2s ease-in-out infinite;image-rendering:auto}.floating-drop:after{content:'';position:absolute;bottom:-8px;left:15px;width:38px;height:7px;border-radius:50%;background:#0002}.floating-drop:hover{filter:drop-shadow(0 0 6px #cfab71)}
    @keyframes float-item{0%,100%{transform:translateY(0) rotate(-5deg)}50%{transform:translateY(-10px) rotate(5deg)}}@media(max-width:850px){.badge{right:12px;top:78px;gap:6px}.badge button{padding:4px}.slot img{height:28px}}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
  </style>
  <div class="world"></div>
  <div class="badge"><div><b>星露谷风种田</b><small class="mode-label">浏览中</small></div><button class="toggle" title="Alt + M">视频收纳</button><button class="saved-world" hidden></button></div>
  <section class="capture-panel" aria-label="视频收纳" hidden><div class="capture-heading"><strong>视频收纳</strong><button class="capture-empty" aria-label="空手 · 长按收纳" aria-pressed="true">空手 · 长按收纳</button></div><div class="hotbar"></div><div class="itemname">长按网页物品收入背包</div></section>
  <div class="outline" hidden><div class="progress"></div></div>
  <div class="ghost" hidden><img alt="放置预览"><span>左键放置 · Esc 退出</span></div><div class="toast" role="status" hidden></div>`;
  const worldNodes=new Map(),hidden=new Map(),liveOriginals=new Map(),visibleWorld=new Set();
  let state={items:[],sound:true,revision:-1},enabled=false,selected=0,target=null,capturing=null,pending=false,captureEpoch=0;
  let farm = null, farmPreviewId = null, weedRecords = [];
  let mouse={x:innerWidth/2,y:innerHeight/2},currentPage=pageKey(),toastTimer,suppressClickUntil=0;
  const bag=()=>state.items.filter(x=>!x.placement&&!x.drop);
  const chosen=()=>selected>=3?bag()[selected-3]:null;
  function pageKey(){const u=new URL(location.href),q=new URLSearchParams();for(const k of ['keyword','search_type','page','tid'])if(u.searchParams.has(k))q.set(k,u.searchParams.get(k));return u.origin+u.pathname+(q.size?'?'+q:'');}
  function canonical(href){try{const u=new URL(href,location.href),m=u.pathname.match(/^\/video\/(BV[a-zA-Z0-9]+|av\d+)/);return /(^|\.)bilibili\.com$/.test(u.hostname)&&m?`https://www.bilibili.com/video/${m[1]}/`:null;}catch{return null;}}
  function safeURL(href){try{const u=new URL(href,location.href);return ['https:','http:'].includes(u.protocol)?u.href:'';}catch{return '';}}
  async function send(action,data={}){try{const res=await chrome.runtime.sendMessage({scope:'bilicraft-store',action,...data});if(!res?.ok)throw Error(res?.error||'插件连接失败');applyState(res.state);return res.state;}catch(e){toast(e.message.includes('invalidated')?'插件已更新，请刷新页面':e.message);return null;}}
  function applyState(next){if(next.revision<=state.revision)return;if(next.lastAction==='reset'){captureEpoch++;if(capturing?.farmToken)heldCapture=true;stopCapture();selected=0;farmPreviewId=null;visibleWorld.clear();farm?.resetSession?.();}state=next;render();reconcile();}
  function toast(text){$('.toast').textContent=text;$('.toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('.toast').hidden=true,2400);}
  function sound(kind){if(state.sound)farm?.playSound?.(kind==='collect'?'harvest':'place');}
  function setMode(value){if(value)farm?.exit();enabled=value;void farm?.setCaptureTheme(enabled).then(error=>{if(enabled&&error)toast(error);});$('.badge').toggleAttribute('data-capturing',enabled);stopCapture();target=null;if(!value)suppressClickUntil=0;$('.outline').hidden=true;$('.capture-panel').hidden=!enabled;$('.toggle').textContent=enabled?'退出收纳':'视频收纳';$('.mode-label').textContent=enabled?'收纳中':'浏览中';render();}
  function setImage(img,src){if(src){if(img.getAttribute('src')!==src)img.src=src;}else img.removeAttribute('src');}
  function render(){
    const inventory=bag(),slots=$('.hotbar');slots.replaceChildren();
    for(let i=3;i<9;i++){
      const btn=document.createElement('button');btn.className='slot'+(selected===i?' active':'');btn.dataset.slot=i;btn.setAttribute('aria-pressed',String(selected===i));
      const item=inventory[i-3];btn.title=`${i+1} · `+(item?.title||'空背包');btn.setAttribute('aria-label',btn.title);
      if(item){const img=document.createElement('img');img.alt='';setImage(img,item.cover);btn.append(img);}
      const num=document.createElement('span');num.className='num';num.textContent=i+1;btn.append(num);btn.onclick=()=>select(i);slots.append(btn);
    }
    $('.capture-empty').setAttribute('aria-pressed',String(selected===0));
    $('.itemname').textContent=chosen()?.title||`长按网页物品收入背包 · ${inventory.length} / 6`;
    renderWorld();farm?.refreshInventory();moveGhost();
  }
  function select(index){selected=index;stopCapture();target=null;$('.outline').hidden=true;render();}
  function visualSize(item){return {w:Math.min(item?.width||256,Math.max(32,innerWidth-12)),h:item?.height||180};}
  function renderWorld(){
    // Old screen coordinates belong to an earlier recommendation layout. Keep
    // saved items intact, but only show them after an explicit page-session action.
    for(const id of visibleWorld)if(!state.items.some(item=>item.id===id&&(item.drop||item.placement)))visibleWorld.delete(id);
    const saved=state.items.filter(item=>(item.drop||item.placement)?.page===currentPage),folded=saved.some(item=>!visibleWorld.has(item.id));
    $('.saved-world').hidden=!saved.length;
    $('.saved-world').textContent=`${folded?'显示':'收起'}已放置视频（${saved.length}）`;
    $('.saved-world').setAttribute('aria-expanded',String(saved.length>0&&!folded));
    const wanted=new Set();
    for(const item of state.items){
      const p=item.drop||item.placement;if(p?.page!==currentPage||!visibleWorld.has(item.id))continue;
      const type=item.drop?'drop':'placed';wanted.add(item.id);
      let entry=worldNodes.get(item.id);
      if(entry&&entry.type!==type){entry.node.remove();worldNodes.delete(item.id);entry=null;}
      if(!entry){
        const node=document.createElement(type==='drop'?'button':'article');node.dataset.id=item.id;node.dataset.kind=item.kind;
        node.className=type==='drop'?'floating-drop':'world-card';
        const img=document.createElement('img');img.alt=item.title;setImage(img,item.cover);
        if(type==='drop'){
          node.setAttribute('aria-label','拾取 '+item.title);node.append(img);
          node.onclick=async e=>{e.preventDefault();e.stopPropagation();if(await send('pickup',{id:item.id}))sound('collect');};
        }else{
          const link=document.createElement(item.url?'a':'div');link.className='visual';if(item.url){link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';}
          link.append(img);
          if(['video','live','ad'].includes(item.kind)){const caption=document.createElement('div');caption.className='caption';caption.textContent=item.title;link.append(caption);}
          node.append(link);
        }
        $('.world').append(node);entry={node,type};worldNodes.set(item.id,entry);
      }
      if(type==='placed')entry.node.style.width=visualSize(item).w+'px';
    }
    for(const [id,entry] of worldNodes)if(!wanted.has(id)){entry.node.remove();worldNodes.delete(id);}
    positionWorld();
  }
  function positionWorld(){
    for(const item of state.items){const entry=worldNodes.get(item.id);if(!entry)continue;const p=item.drop||item.placement;if(!p)continue;const w=item.drop?68:visualSize(item).w;
      entry.node.style.left=Math.max(0,Math.min(p.x-(item.drop?34:0),document.documentElement.clientWidth-w))-scrollX+'px';entry.node.style.top=p.y-scrollY-(item.drop?34:0)+'px';}
  }
  function placementPoint(item=chosen(),cursor=mouse){const size=visualSize(item);return {x:Math.max(0,Math.min(innerWidth-size.w,cursor.x-size.w/2)),y:Math.max(0,Math.min(innerHeight-Math.min(size.h,innerHeight),cursor.y-Math.min(75,size.h/2)))};}
  async function placeInventory(id,cursor){
    if(pending)return false;
    const item=bag().find(item=>item.id===id);if(!item)return false;
    const p=placementPoint(item,cursor);pending=true;
    try{const result=await send('place',{id:item.id,placement:{page:currentPage,x:p.x+scrollX,y:p.y+scrollY}});if(result){visibleWorld.add(item.id);renderWorld();}return !!result;}
    finally{pending=false;}
  }
  function moveGhost(){const item=enabled?chosen():bag().find(item=>item.id===farmPreviewId),ghost=$('.ghost');ghost.hidden=!item;if(item){setImage(ghost.querySelector('img'),item.cover);const p=placementPoint(item);ghost.style.left=p.x+'px';ghost.style.top=p.y+'px';ghost.style.width=visualSize(item).w+'px';ghost.style.height=Math.min(item.height||180,innerHeight)+'px';ghost.querySelector('img').style.height='calc(100% - 28px)';}}

  const cardSelectors='.bili-video-card,.video-page-card-small,.video-card,.video-card-reco,.recommend-video-card,.video-item,.small-item,.bili-live-card,.live-card,.live-room-card,.bili-ad-card,.ad-card';
  const bannerSelectors='.recommended-swipe,.recommended-swipe-core,.bili-banner,.bili-header__banner,.banner-card,.carousel,.swiper-container';
  const avatarSelectors='.header-avatar-wrap,.header-avatar,.bili-avatar,.avatar,.avatar-container,[class*="avatar"]';
  function hash(text){let h=2166136261;for(const c of text){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0).toString(36);}
  function insideVisible(node,r,checkVisibility=true){const b=node.getBoundingClientRect(),cs=getComputedStyle(node);return b.width>0&&b.height>0&&b.right>r.left&&b.left<r.right&&b.bottom>r.top&&b.top<r.bottom&&cs.display!=='none'&&(!checkVisibility||cs.visibility!=='hidden');}
  function locator(node){const parts=[];for(let e=node;e&&e!==document.body&&parts.length<8;e=e.parentElement){if(e.id){parts.unshift('#'+CSS.escape(e.id));break;}let n=1;for(let s=e.previousElementSibling;s;s=s.previousElementSibling)if(s.tagName===e.tagName)n++;parts.unshift(e.tagName.toLowerCase()+`:nth-of-type(${n})`);}return parts.join(' > ');}
  function describe(element){
    if(!(element instanceof Element)||element.closest('#bilicraft-root')||element.closest('input,textarea,[contenteditable="true"],video'))return null;
    let node=element.closest(cardSelectors),kind='video';
    if(!node){node=element.closest(bannerSelectors);kind='banner';}
    if(!node){node=element.closest(avatarSelectors);kind='avatar';if(node&&node.getBoundingClientRect().width>180)node=null;}
    if(!node){node=element.closest('a,button,[role="button"]');kind='icon';if(node&&node.getBoundingClientRect().height>160&&node.querySelector('img'))kind='image';}
    if(!node){node=element.closest('img,svg,[class*="icon"]');kind=node?.matches('img')?'image':'icon';}
    if(!node||node===document.body||node===document.documentElement)return null;
    const r=node.getBoundingClientRect();if(r.width<8||r.height<8||r.width>Math.max(2000,innerWidth+5)||r.height>800)return null;
    const anchors=node.matches('a')?[node]:[...node.querySelectorAll('a[href]')];
    const a=anchors.find(a=>canonical(a.href))||anchors.find(a=>a.href)||node.closest('a[href]');
    const url=canonical(a?.href)||safeURL(a?.getAttribute('href')||'');
    if(kind==='video'&&!canonical(url))kind=url.includes('live.bilibili.com')?'live':'ad';
    const titleNode=node.querySelector('h3')||node.querySelector('.bili-video-card__info--tit,.video-name,.title,a[title]');
    const title=(titleNode?.getAttribute('title')||titleNode?.textContent||node.getAttribute('aria-label')||node.getAttribute('title')||a?.title||node.querySelector('img')?.alt||(kind==='avatar'?'用户头像':node.textContent)||({banner:'轮播横幅',icon:'页面图标'}[kind])||'网页物品').trim().slice(0,180);
    let img=node.matches('img')?node:[...node.querySelectorAll('img')].find(i=>insideVisible(i,r,false));
    if(kind==='banner'){const imgs=[...node.querySelectorAll('img')];img=imgs.find(i=>{const b=i.getBoundingClientRect();return b.width>80&&b.right>r.left&&b.left<r.right;})||img;}
    let cover=img?.currentSrc||img?.src||img?.dataset.src||'';
    if(!cover){const bg=getComputedStyle(node).backgroundImage,match=bg.match(/url\(["']?(.*?)["']?\)/);if(match)cover=safeURL(match[1]);}
    const loc=locator(node);
    const key=kind==='video'?'video:'+url:`${kind}:${currentPage}:${loc}:${kind==='banner'?'frame':hash(url+'|'+(kind==='icon'?title:cover))}`;
    return {node,key,kind,url:url===location.href&&!a?'':url,title:title||'网页物品',cover,originPage:currentPage,locator:loc,width:Math.round(r.width),height:Math.round(r.height)};
  }
  async function snapshot(d){
    if(d.cover)return d.cover;
    const bounds=d.node.getBoundingClientRect();
    const svg=d.node.matches('svg')?d.node:[...d.node.querySelectorAll('svg')].find(i=>insideVisible(i,bounds));
    const canvas=document.createElement('canvas');canvas.width=Math.max(32,Math.min(384,d.width));canvas.height=Math.max(32,Math.min(256,d.height));const ctx=canvas.getContext('2d');
    if(svg){
      try{
        const clone=svg.cloneNode(true);clone.setAttribute('xmlns','http://www.w3.org/2000/svg');clone.setAttribute('width',canvas.width);clone.setAttribute('height',canvas.height);
        const originals=[svg,...svg.querySelectorAll('*')],copies=[clone,...clone.querySelectorAll('*')];
        for(let i=0;i<copies.length;i++){for(const a of [...copies[i].attributes])if(/^on/i.test(a.name))copies[i].removeAttribute(a.name);const cs=getComputedStyle(originals[i]);for(const prop of ['fill','stroke','color','stroke-width','opacity'])copies[i].style.setProperty(prop,cs.getPropertyValue(prop));}
        for(const use of clone.querySelectorAll('use')){const ref=use.getAttribute('href')||use.getAttribute('xlink:href');const id=ref?.split('#')[1],source=id&&document.getElementById(id);if(source){const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.innerHTML=source.innerHTML;if(source.getAttribute('viewBox'))clone.setAttribute('viewBox',source.getAttribute('viewBox'));use.replaceWith(g);}else use.remove();}
        clone.querySelectorAll('script,foreignObject,image,animate,set').forEach(n=>n.remove());
        for(const e of clone.querySelectorAll('*'))for(const a of [...e.attributes])if(/^on/i.test(a.name)||['href','xlink:href'].includes(a.name))e.removeAttribute(a.name);
        const blob=new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml'}),uri=URL.createObjectURL(blob),image=new Image();
        try{await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=uri;});ctx.drawImage(image,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/png');}finally{URL.revokeObjectURL(uri);}
      }catch{/* Text/icon-font fallback. */}
    }
    const icon=[...d.node.querySelectorAll('[class*="icon"]')].find(i=>insideVisible(i,bounds))||d.node,cs=getComputedStyle(icon),before=getComputedStyle(icon,'::before');
    let text=before.content;if(!text||['none','normal','""'].includes(text))text=icon.textContent.trim()||d.title;
    text=text.replace(/^["']|["']$/g,'');ctx.fillStyle=cs.color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`${Math.min(36,canvas.height*.7)}px ${before.fontFamily||cs.fontFamily}`;ctx.fillText(text.slice(0,8),canvas.width/2,canvas.height/2,canvas.width);return canvas.toDataURL('image/png');
  }
  function reconcile(){
    const native=state.items.filter(x=>x.originPage===currentPage),weeds=location.origin==='https://www.bilibili.com'&&location.pathname==='/'?weedRecords:[];
    const items=[...native,...weeds],nativeKeys=new Set(native.map(x=>x.key)),weedKeys=new Set(weeds.map(x=>x.key));
    const owns=d=>d&&(nativeKeys.has(d.key)||(weedKeys.has(d.key)&&farm?.readWeedCard(d.node)?.key===d.key));
    for(const [node,saved] of hidden){const d=describe(node);if(!node.isConnected||!owns(d)){
      for(const [name,owned] of [['visibility','hidden'],['opacity','0']]){
        if(node.style.getPropertyValue(name)!==owned||node.style.getPropertyPriority(name)!=='important')continue;
        const property=saved[name];
        if(property.value)node.style.setProperty(name,property.value,property.priority);else node.style.removeProperty(name);
      }
      if(node.getAttribute('inert')===''){if(saved.inert===null)node.removeAttribute('inert');else node.setAttribute('inert',saved.inert);}
      hidden.delete(node);
    }}
    for(const item of items){if(item.locator){try{const node=document.querySelector(item.locator),d=node&&describe(node);if(d?.key===item.key&&owns(d))hideOriginal(d);}catch{}}}
    if(!items.length)return;
    for(const node of document.querySelectorAll('a[href*="/video/"]')){const d=describe(node);if(owns(d))hideOriginal(d);}
  }
  function hideOriginal(d){
    const node=d.node;
    if(!hidden.has(node)){
      const property=name=>({value:node.style.getPropertyValue(name),priority:node.style.getPropertyPriority(name)});
      hidden.set(node,{visibility:property('visibility'),opacity:property('opacity'),inert:node.getAttribute('inert')});
    }
    // Bilibili's stats may explicitly set visibility:visible. Opacity hides the
    // whole subtree; inert prevents its otherwise-visible links from taking input.
    for(const [name,value] of [['visibility','hidden'],['opacity','0']]){
      if(node.style.getPropertyValue(name)!==value||node.style.getPropertyPriority(name)!=='important')node.style.setProperty(name,value,'important');
    }
    if(!node.hasAttribute('inert'))node.setAttribute('inert','');
    liveOriginals.set(d.key,node);
  }
  function eventTarget(e){
    const path=e.composedPath();
    const card=path.find(n=>n instanceof Element&&n.classList.contains('world-card'));
    if(card){const item=state.items.find(x=>x.id===card.dataset.id);return item?{...item,node:card,placed:true}:null;}
    if(path.includes(host))return null;
    return describe(e.target);
  }
  function drawTarget(){const out=$('.outline');if((!enabled&&!capturing?.farmToken)||enabled&&!!chosen()||!target?.node?.isConnected){out.hidden=true;return;}const r=target.node.getBoundingClientRect();out.hidden=false;out.style.left=r.left+'px';out.style.top=r.top+'px';out.style.width=r.width+'px';out.style.height=r.height+'px';}
  function stopCapture(){if(capturing)cancelAnimationFrame(capturing.frame);capturing=null;$('.progress').style.width='0';}
  function sameCaptureTarget(d){
    if(!d.node.isConnected)return false;
    if(d.placed)return d.node.dataset.id===d.id&&state.items.some(item=>item.id===d.id&&item.key===d.key&&item.placement);
    const current=describe(d.node);return current?.node===d.node&&current.key===d.key;
  }
  function captureAllowed(d,farmToken,epoch){return epoch===captureEpoch&&sameCaptureTarget(d)&&(farmToken?farm?.captureToken(d)===farmToken:enabled);}
  function beginCapture(d,farmToken=null){
    stopCapture();if(pending)return;
    const epoch=captureEpoch;
    target=d;capturing={start:performance.now(),frame:0,node:d.node,farmToken};drawTarget();
    const tick=now=>{if(!capturing||!captureAllowed(d,farmToken,epoch)){if(capturing&&farmToken)heldCapture=true;stopCapture();drawTarget();return;}const ratio=Math.min(1,(now-capturing.start)/950);$('.progress').style.width=ratio*100+'%';if(ratio>=1){void finishCapture(d,farmToken,epoch);return;}capturing.frame=requestAnimationFrame(tick);};capturing.frame=requestAnimationFrame(tick);
  }
  function dropPoint(r){return {page:currentPage,x:r.left+r.width/2+scrollX,y:r.top+r.height/2+scrollY};}
  async function collectObject(d,r,farmToken,epoch){
    if(!d.placed)d.cover=await snapshot(d);
    if(!captureAllowed(d,farmToken,epoch)||d.originPage&&d.originPage!==currentPage&&!d.placed)return null;
    const item={};for(const k of ['key','kind','url','title','cover','originPage','locator','width','height'])item[k]=d[k];
    const result=await send(d.placed?'mine':'collect',d.placed?{id:d.id,drop:dropPoint(r)}:{item,drop:dropPoint(r)});
    if(result&&epoch===captureEpoch){if(!d.placed&&sameCaptureTarget(d))hideOriginal(d);const saved=result.items.find(i=>i.key===d.key);if(saved?.drop){visibleWorld.add(saved.id);renderWorld();}if(saved&&!saved.drop){flyItem(saved,r);sound('collect');}return result;}return null;
  }
  let heldCapture=false;
  async function finishCapture(d,farmToken,epoch){const r=d.node.getBoundingClientRect();heldCapture=true;stopCapture();pending=true;suppressClickUntil=performance.now()+600;try{await collectObject(d,r,farmToken,epoch);}finally{pending=false;target=null;$('.outline').hidden=true;}}
  function flyItem(item,r){const i=bag().findIndex(x=>x.id===item.id);if(i<0)return;const slot=shadow.querySelector(`.farm-panel [data-farm-slot="${i+3}"]`)||shadow.querySelector(`[data-slot="${i+3}"]`);if(!slot)return;const s=slot.getBoundingClientRect(),img=document.createElement('img');img.className='drop';setImage(img,item.cover);img.alt='';img.style.left=r.left+r.width/2-37+'px';img.style.top=r.top+r.height/2-23+'px';shadow.append(img);img.animate([{transform:'translate(0,0) scale(1.2)',opacity:1},{transform:`translate(${s.left+s.width/2-r.left-r.width/2}px,${s.top+s.height/2-r.top-r.height/2}px) scale(.35)`,opacity:.5}],{duration:600,easing:'ease-in'}).onfinish=()=>img.remove();}

  function editable(e){return e.composedPath().some(n=>n instanceof Element&&(n.matches('input,textarea,select')||n.isContentEditable));}
  function cancelEvent(e){e.preventDefault();e.stopImmediatePropagation();}
  function ownedUI(e){return e.composedPath().includes(host)&&!e.composedPath().some(n=>n instanceof Element&&n.classList.contains('world-card'));}
  // Register before farm's window guards: a short press still reaches its click
  // handler; a completed hold consumes the release click even after a long hold.
  window.addEventListener('pointerdown',e=>{heldCapture=false;if(enabled||e.button!==0||editable(e)||ownedUI(e)||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;const d=eventTarget(e),token=d&&farm?.captureToken(d);if(!token)return;mouse={x:e.clientX,y:e.clientY};beginCapture(d,token);cancelEvent(e);},true);
  window.addEventListener('click',e=>{if(heldCapture&&!ownedUI(e)){heldCapture=false;cancelEvent(e);}},true);
  document.addEventListener('pointermove',e=>{mouse={x:e.clientX,y:e.clientY};if(!enabled){if(capturing?.farmToken&&eventTarget(e)?.node!==capturing.node){stopCapture();drawTarget();}if(farmPreviewId)moveGhost();return;}moveGhost();const next=!chosen()?eventTarget(e):null;if(capturing&&next?.node!==capturing.node)stopCapture();target=next;drawTarget();},true);
  document.addEventListener('pointerdown',e=>{
    if(!enabled||![0,2].includes(e.button)||editable(e)||ownedUI(e))return;mouse={x:e.clientX,y:e.clientY};const d=eventTarget(e);
    if(e.button!==0)return;
    if(chosen()){
      cancelEvent(e);suppressClickUntil=performance.now()+600;
      void placeInventory(chosen().id,mouse).then(result=>{if(result){select(0);sound('place');}});return;
    }
    if(d){cancelEvent(e);suppressClickUntil=performance.now()+1500;beginCapture(d);}
  },true);
  document.addEventListener('pointerup',()=>{stopCapture();drawTarget();},true);document.addEventListener('pointercancel',()=>{stopCapture();drawTarget();},true);
  document.addEventListener('click',e=>{if(ownedUI(e))return;if((enabled&&(chosen()||eventTarget(e)))||performance.now()<suppressClickUntil)cancelEvent(e);},true);
  document.addEventListener('keydown',e=>{if(editable(e)||e.isComposing)return;if(e.altKey&&e.code==='KeyM'){cancelEvent(e);setMode(!enabled);return;}if(!enabled)return;if(e.code==='Escape'){cancelEvent(e);setMode(false);return;}if(e.ctrlKey||e.altKey||e.metaKey)return;if(/^Digit[4-9]$/.test(e.code)){cancelEvent(e);select(Number(e.code.slice(-1))-1);}if(e.code==='Digit1'){cancelEvent(e);select(0);}},true);
  window.addEventListener('blur',stopCapture);document.addEventListener('visibilitychange',()=>{if(document.hidden)stopCapture();});
  window.addEventListener('scroll',()=>{stopCapture();positionWorld();drawTarget();moveGhost();},{passive:true});window.addEventListener('resize',()=>{positionWorld();drawTarget();moveGhost();});
  document.addEventListener('fullscreenchange',()=>{host.style.setProperty('display',document.fullscreenElement?'none':'block','important');stopCapture();});
  $('.toggle').onclick=()=>setMode(!enabled);
  $('.saved-world').onclick=()=>{const items=state.items.filter(item=>(item.drop||item.placement)?.page===currentPage),show=items.some(item=>!visibleWorld.has(item.id));for(const item of items){if(show)visibleWorld.add(item.id);else visibleWorld.delete(item.id);}renderWorld();};
  $('.capture-empty').onclick=()=>select(0);
  chrome.runtime.onMessage.addListener((m,sender,respond)=>{if(m?.scope!=='bilicraft-ui')return;if(m.action==='toggle')setMode(!enabled);respond({enabled});});
  chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes['bilicraft.v1']?.newValue)applyState(changes['bilicraft.v1'].newValue);});
  let scheduled;const observer=new MutationObserver(()=>{clearTimeout(scheduled);scheduled=setTimeout(reconcile,180);});observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['href','src','data-bvid']});
  setInterval(()=>{if(currentPage===pageKey())return;currentPage=pageKey();visibleWorld.clear();stopCapture();target=null;$('.outline').hidden=true;reconcile();renderWorld();},750);
  // Only a homepage boot starts a round. Settings and ordinary video pages must
  // not erase the active game when the user opens a harvested video's link.
  const bootedAtHome=location.origin==='https://www.bilibili.com'&&location.pathname==='/';
  const roundReady=send(bootedAtHome?'newRound':'get');
  let enteredFarm=false;
  farm = globalThis.BiliMashFarm?.create({root:shadow,describe,asset,roundReady,onEnter:async()=>{
    const initial=await roundReady;
    if(!initial)throw Error('新一局初始化失败，请刷新首页重试');
    if(enteredFarm||!bootedAtHome){if(!await send('newRound'))throw Error('新一局初始化失败，请重试');}
    enteredFarm=true;setMode(false);
  },
    getInventory:bag,getCollected:()=>state.items,onWeedHiddenChange:records=>{weedRecords=records;reconcile();},placeInventory,getSound:()=>state.sound,acceptInventory:applyState,onInventorySelect:id=>{farmPreviewId=id;moveGhost();}});
  globalThis.BiliMashFarmTitle?.mount({root:shadow,asset});
  render();
})();
