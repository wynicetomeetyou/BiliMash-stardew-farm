/* Compact original-art dock. Existing controls retain their handlers and state. */
(() => {
  'use strict';
  globalThis.BiliMashFarmDock=Object.freeze({mount(panel,{asset,guide}){
    const style=document.createElement('style');style.textContent=`
      .farm-panel{width:min(680px,calc(100vw - 24px));border-width:8px;bottom:10px}
      .farm-heading{gap:6px;align-items:center}.farm-heading>.farm-next{flex:1;min-width:0;margin:0;padding:0;border:0;max-height:none;overflow:hidden;font-size:12px;line-height:17px}
      .farm-next strong,.farm-next>span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:0}
      .farm-next>span{font-size:11px}.farm-coach,.farm-more>summary,.farm-help>summary{border:0;background:transparent;padding:4px;cursor:pointer;font:12px/1.4 inherit;white-space:nowrap;list-style:none}
      .farm-coach{font-weight:bold!important;text-decoration:underline;text-underline-offset:3px}.farm-help{margin:0}.farm-exit{padding:2px}.farm-exit img{width:20px;height:20px}
      .farm-dock-tools{display:flex;justify-content:center;align-items:center;gap:8px;margin-top:6px}.farm-tools{grid-template-columns:repeat(9,44px);gap:4px;margin:0}.farm-slot{height:44px}.farm-slot:nth-child(4){margin-left:0}.farm-slot img{width:26px;height:26px}.farm-number{font-size:10px;top:1px;left:4px}.farm-slot-label{font-size:10px;bottom:2px}
      .farm-dock-tools>.farm-scythe{position:relative;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;width:44px;height:44px;border:0;padding:2px;background:url('${asset('farm-slot.png')}') center/100% 100%;font-size:10px;line-height:12px;cursor:pointer}
      .farm-dock-tools>.farm-scythe img{width:28px;height:28px}.farm-dock-tools>.farm-sleep{flex:none;flex-direction:column;justify-content:center;width:58px;height:44px;gap:0;padding:0;font-size:11px}.farm-sleep img{width:25px;height:25px}
      .farm-more-body,.farm-help-body{position:absolute;left:0;right:0;bottom:calc(100% + 14px);box-sizing:border-box;border:10px solid transparent;border-image:url('${asset('farm-panel.png')}') 20 fill stretch;padding:8px;max-height:min(360px,calc(100dvh - 160px));overflow:auto;overscroll-behavior:contain;z-index:4}
      .farm-more-body>.saved-world{border:1px solid #b98b50;background:transparent;padding:4px 6px;margin:4px 0;font:12px/1.5 inherit;cursor:pointer}
      .farm-more-body h3{font-size:14px;margin:0 0 3px}.farm-more-body p{margin:4px 0;font-size:12px;line-height:1.6}.farm-more-body .farm-actions{justify-content:flex-start;gap:8px;padding:8px 0;border-block:1px solid #b98b50}.farm-more-body .farm-undo{margin-left:auto}
      .farm-more-body .farm-weeds{margin:8px 0}.farm-more-body .farm-weed-tools{gap:8px}.farm-more-body .farm-weed-tools button{border:1px solid #b98b50;padding:4px 6px}.farm-panel .farm-more-body .farm-weed-settings{position:static;border:0;padding:6px 0;max-height:none;overflow:visible}.farm-more-body .farm-music-toggle{border:1px solid #b98b50;margin-top:4px}
      .farm-panel .farm-help-body{max-height:min(360px,calc(100dvh - 160px))}.farm-panel .farm-reselect-prompt{max-height:calc(100dvh - 150px);z-index:5}
      .farm-panel>.farm-status{position:absolute;bottom:calc(100% + 12px);left:0;right:0;margin:0;min-height:0;max-height:80px;overflow:auto;border:7px solid transparent;border-image:url('${asset('farm-panel.png')}') 20 fill stretch;padding:3px 6px;pointer-events:none;opacity:0;z-index:3}
      .farm-panel>.farm-status.farm-toast-visible{opacity:1}.farm-panel:has(.farm-help[open])>.farm-status,.farm-panel:has(.farm-more[open])>.farm-status{opacity:0}
      @media(max-width:620px){.farm-panel{width:calc(100vw - 12px);border-width:6px}.farm-dock-tools{gap:4px;overflow-x:auto;justify-content:flex-start;padding-bottom:2px}.farm-tools{gap:2px}.farm-heading{gap:2px}.farm-next>span{display:none}.farm-more-body,.farm-help-body{max-height:calc(100dvh - 145px)}}
      .farm-panel{display:flex;align-items:center;width:max-content;max-width:calc(100vw - 20px);border-width:8px;padding:0}
      .farm-panel,.badge{z-index:2}
      .farm-heading{order:2;gap:4px;margin-left:8px}.farm-dock-tools{order:1;margin:0;gap:4px;padding:0}.farm-tools{flex:none}.farm-slot-label{display:none}.farm-slot img{transform:none}
      .farm-dock-tools>.farm-scythe>span{display:none}.farm-dock-tools>.farm-scythe img{width:30px;height:30px}
      .farm-panel .farm-icon-control{display:grid;place-items:center;width:36px;height:44px;margin:0;border:0;padding:4px;background:url('${asset('farm-slot.png')}') center/100% 100%;text-decoration:none;list-style:none;cursor:pointer}
      .farm-icon-control img{width:24px;height:24px;object-fit:contain;image-rendering:pixelated}.farm-help>.farm-icon-control img{width:26px;height:30px}
      .farm-help-body>.farm-next{margin:0 0 8px;padding:5px 0;max-height:none;overflow:visible;border-block:1px solid #b98b50;font-size:12px;line-height:1.5}
      .farm-help-body .farm-next strong,.farm-help-body .farm-next>span{display:block;white-space:normal;overflow:visible;text-overflow:clip}
      .farm-more-body .farm-summary{position:static;display:block;width:auto;border:0;margin:0 0 8px;padding:0;pointer-events:auto}.farm-more-body .farm-produce{display:none}
      .farm-day-box{top:154px;right:24px;width:213px;height:129px;display:block;padding:0;border:0;background:url('${asset('farm-ui-day-time-panel.png')}') center/100% 100%;pointer-events:auto}
      .farm-date{position:absolute;left:79px;top:8px;width:120px;height:36px;display:grid;place-items:center;background:none;font-size:20px}
      .farm-day-state{display:none}
      .farm-day-box button{position:absolute;top:80px;display:grid;place-items:center;width:52px;height:44px;border:0!important;padding:4px!important;background:none!important;font:12px/14px "Microsoft YaHei",system-ui,sans-serif!important;cursor:pointer}
      .farm-day-box .farm-rain-use{left:82px}.farm-day-box .farm-sleep{left:143px}
      .farm-day-box button img{width:30px;height:30px;object-fit:contain;image-rendering:pixelated}.farm-day-box .farm-rain-use img{width:36px;height:24px}
      .farm-tools{grid-template-columns:repeat(9,52px)}.farm-slot{height:52px}.farm-slot img{width:32px;height:32px}
      .farm-dock-tools>.farm-scythe{width:52px;height:52px}.farm-dock-tools>.farm-scythe img{width:36px;height:36px}
      .farm-panel .farm-icon-control{width:40px;height:52px}.farm-icon-control img{width:28px;height:28px}
      .farm-panel .farm-exit{background:none}.farm-panel .farm-exit img{width:24px;height:24px}
      .farm-day-box button:hover img,.farm-exit:hover img{filter:brightness(1.1)}
      .farm-more-body,.farm-panel .farm-help-body{right:auto;width:min(560px,calc(100vw - 270px))}
      @media(max-width:850px){.farm-day-box{right:12px}}
      @media(max-width:780px){.farm-panel{width:calc(100vw - 16px)}.farm-dock-tools{min-width:0;overflow-x:auto}.farm-heading{flex:none;margin-left:4px}}
      @media(max-width:600px){.farm-more-body,.farm-panel .farm-help-body{width:100%;max-height:max(100px,calc(100dvh - 380px))}}
      .farm-more-body>h3{position:sticky;top:-8px;z-index:2;display:flex;align-items:center;margin:-8px -8px 6px;background:#eed5a0;border-bottom:1px solid #b98b50}
      .farm-more-handle{display:block;flex:1;min-width:0;box-sizing:border-box;border:0;padding:8px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:grab;touch-action:none;user-select:none}
      .farm-more-handle:active{cursor:grabbing}.farm-more-handle:focus-visible{outline:2px solid #5a6a30;outline-offset:-3px}
      .farm-more-close{display:grid;place-items:center;border:0;padding:6px;background:none;cursor:pointer}.farm-more-close img{width:20px;height:20px;image-rendering:pixelated}
    `;panel.append(style);
    const heading=panel.querySelector('.farm-heading'),next=panel.querySelector('.farm-next'),help=panel.querySelector('.farm-help'),close=panel.querySelector('.farm-exit'),music=panel.querySelector('.farm-music-toggle'),actions=panel.querySelector('.farm-actions'),weeds=panel.querySelector('.farm-weeds'),scythe=panel.querySelector('.farm-scythe'),sleep=panel.querySelector('.farm-sleep');
    const coach=document.createElement('button');coach.type='button';coach.className='farm-coach';coach.textContent='带我操作';coach.title='选好下一步工具，并指出真实视频的位置';
    const more=document.createElement('details');more.className='farm-more';const summary=document.createElement('summary');summary.textContent='更多玩法';
    const body=document.createElement('div');body.className='farm-more-body';const h=document.createElement('h3');
    const handle=document.createElement('button');handle.type='button';handle.className='farm-more-handle';handle.textContent='农场菜单';handle.setAttribute('aria-label','拖动更多玩法面板');handle.title='拖动移动面板，也可用方向键移动';
    const dismiss=document.createElement('button');dismiss.type='button';dismiss.className='farm-more-close';dismiss.setAttribute('aria-label','收起更多玩法');dismiss.title='收起更多玩法';const dismissIcon=document.createElement('img');dismissIcon.src=asset('farm-ui-close.png');dismissIcon.alt='';dismiss.append(dismissIcon);dismiss.onclick=()=>{more.open=false;summary.focus();};
    h.append(handle,dismiss);body.append(h,actions,weeds,music);more.append(summary,body);
    // Move only the drawer. Viewport rectangles also work inside the translated dock.
    const moving=new AbortController(),options={signal:moving.signal};let offsetX=0,offsetY=0,drag=null;
    function place(left,top){
      const rect=body.getBoundingClientRect(),x=Math.max(8,Math.min(left,innerWidth-rect.width-8)),y=Math.max(8,Math.min(top,innerHeight-rect.height-8));
      offsetX+=x-rect.left;offsetY+=y-rect.top;body.style.transform=`translate(${offsetX}px,${offsetY}px)`;
    }
    function keepInView(){if(more.open){const rect=body.getBoundingClientRect();place(rect.left,rect.top);}}
    function endDrag(){if(drag&&handle.hasPointerCapture(drag.id))handle.releasePointerCapture(drag.id);drag=null;}
    handle.addEventListener('pointerdown',event=>{
      if(event.button!==0||event.isPrimary===false)return;
      event.preventDefault();const rect=body.getBoundingClientRect();drag={id:event.pointerId,x:event.clientX-rect.left,y:event.clientY-rect.top};handle.setPointerCapture(event.pointerId);
    },options);
    handle.addEventListener('pointermove',event=>{if(drag?.id===event.pointerId)place(event.clientX-drag.x,event.clientY-drag.y);},options);
    for(const type of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(type,endDrag,options);
    handle.addEventListener('keydown',event=>{
      const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
      if(!direction)return;event.preventDefault();event.stopPropagation();const rect=body.getBoundingClientRect(),step=event.shiftKey?40:10;place(rect.left+direction[0]*step,rect.top+direction[1]*step);
    },options);
    more.addEventListener('toggle',()=>{if(more.open)keepInView();else endDrag();},options);
    window.addEventListener('resize',keepInView,options);window.addEventListener('blur',endDrag,options);
    const sizeObserver=new ResizeObserver(keepInView);sizeObserver.observe(body);
    summary.onclick=()=>{if(!more.open)help.open=false;};help.querySelector('summary').addEventListener('click',()=>{if(!help.open)more.open=false;});
    coach.onclick=()=>{more.open=false;help.open=false;guide();};
    help.querySelector('.farm-help-body').firstElementChild.after(next);
    const decorate=(node,file,label,detail)=>{node.classList.add('farm-icon-control');node.setAttribute('aria-label',label);node.title=detail;node.dataset.farmTipTitle=label;node.dataset.farmTipDetail=detail;const img=document.createElement('img');img.src=asset(file);img.alt='';node.replaceChildren(img);};
    decorate(coach,'farm-ui-coach.png','带我操作','选好下一步工具，标出该点击的视频');decorate(help.querySelector('summary'),'farm-ui-help.png','玩法指引','查看当前步骤和完整玩法');decorate(summary,'farm-ui-options.png','更多玩法','视频、收成、撤销、除草设置与音乐');decorate(close,'farm-ui-close.png','退出农场','退出农场，恢复普通浏览');
    heading.replaceChildren(coach,help,more,close);
    const tools=document.createElement('div');tools.className='farm-dock-tools';const label=document.createElement('span');label.textContent='镰刀';label.setAttribute('aria-hidden','true');scythe.append(label);
    sleep.setAttribute('aria-label','睡觉进入下一天');sleep.title='睡觉进入下一天';const icon=sleep.querySelector('img');sleep.replaceChildren(icon);
    tools.append(panel.querySelector('.farm-tools'),scythe);heading.after(tools);
    const dayBox=panel.querySelector('.farm-day-box'),dayState=panel.querySelector('.farm-day-state');dayBox.setAttribute('aria-label','日期与天气');dayState.hidden=true;dayBox.insertBefore(actions.querySelector('.farm-rain-use'),dayState);dayBox.insertBefore(sleep,dayState);
    const status=panel.querySelector('.farm-status');let timer;const observer=new MutationObserver(()=>{clearTimeout(timer);status.classList.add('farm-toast-visible');timer=setTimeout(()=>status.classList.remove('farm-toast-visible'),4000);});observer.observe(status,{childList:true,subtree:true,characterData:true});
    // Keep the original placed-video control and its handler; return it on exit.
    let savedWorld=null,savedParent=null,savedNext=null;
    return {mountSummary(summary){
      if(summary)h.after(summary);
      savedWorld=panel.getRootNode().querySelector('.badge .saved-world');
      if(savedWorld){savedParent=savedWorld.parentNode;savedNext=savedWorld.nextSibling;body.append(savedWorld);}
    },exit(){
      endDrag();moving.abort();sizeObserver.disconnect();observer.disconnect();clearTimeout(timer);
      if(savedWorld&&savedParent?.isConnected)savedParent.insertBefore(savedWorld,savedNext?.parentNode===savedParent?savedNext:null);
      savedWorld=savedParent=savedNext=null;
    }};
  }});
})();
