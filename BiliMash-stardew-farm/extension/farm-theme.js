/* Spring scenery and original UI over the live page. No game-state writes. */
(() => {
  'use strict';
  if (globalThis.BiliMashFarmTheme) return;
  function create({root,asset,getState,fieldTip}) {
    const attribute='data-bilimash-spring',scope=`html[${attribute}="1"]`;
    const video=':is(.bili-video-card,.video-card,.video-card-reco,.recommend-video-card,.video-item,.small-item):has(a[href*="/video/BV"])';
    let active=false,previous=null,pageStyle=null,scenery=null,summary=null,tip=null,tipOwner=null,notice=null,timer=null,input=null,loadError='';
    let headerFrame=null,headerObserver=null;
    const texture=name=>`url("${asset(name)}")`;
    const ready=Promise.all(['farm-theme-panorama.png','farm-theme-trees.png','farm-theme-grass.png','farm-theme-sky.png','farm-theme-cloud.png','farm-theme-bird.png','farm-theme-tree.png'].map(async name=>{const img=new Image();img.src=asset(name);await img.decode();})).catch(()=>{loadError='春日背景素材加载失败；请重新加载扩展并刷新页面。';});
    const style=document.createElement('style');
    style.textContent=`
      .farm-scenery{position:fixed;inset:0;pointer-events:none;z-index:-1;image-rendering:pixelated}
      .farm-scenery img{position:absolute;object-fit:contain;image-rendering:pixelated;pointer-events:none}
      .farm-scenery .tree-left{left:0;bottom:0;width:72px;height:144px}.farm-scenery .tree-right{right:0;bottom:0;width:72px;height:144px}
      .farm-scenery .fence-left{left:0;bottom:180px;width:72px;height:48px}
      .farm-summary,.farm-tooltip,.farm-reward{position:fixed;box-sizing:border-box;border:12px solid transparent;border-image:${texture('farm-panel.png')} 20 fill stretch;color:#4b2b17;font:13px/1.5 "Microsoft YaHei",system-ui,sans-serif;pointer-events:none}
      .farm-summary{right:24px;top:300px;width:213px;padding:2px 4px}
      .farm-summary strong{display:block;font-size:13px;margin-bottom:4px}
      .farm-summary p{margin:0;display:flex;align-items:center;gap:6px}
      .farm-summary img{width:24px;height:24px;image-rendering:pixelated;object-fit:contain}
      .farm-summary .farm-summary-state{font-size:12px;margin:3px 0 5px}
      .farm-tooltip{z-index:30;width:290px;max-width:calc(100vw - 16px);padding:4px 8px;overflow-wrap:anywhere}
      .farm-tooltip strong{display:block;font-size:14px;margin-bottom:4px}.farm-tooltip p{margin:0;font-size:12px}
      .farm-tooltip img,.farm-reward img{width:32px;height:32px;float:left;margin-right:8px;object-fit:contain;image-rendering:pixelated}
      .farm-reward{z-index:25;width:230px;padding:4px 8px;animation:farm-reward-in .2s ease-out}.farm-reward strong{display:block}.farm-reward span{font-size:12px}
      .farm-slot:not([aria-pressed="true"]):is(:hover,:focus-visible)::after{content:'';position:absolute;inset:0;background:${texture('farm-slot-selected.png')} center/100% 100%;opacity:.55;pointer-events:none}
      .farm-slot img.farm-video{width:40px;height:28px}.farm-slot:nth-child(4){margin-left:4px}
      .farm-handbook-title{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;font-size:15px}
      .farm-handbook-close{border:0;background:transparent;padding:2px;cursor:pointer}.farm-handbook-close img{display:block;width:24px;height:24px;image-rendering:pixelated}
      .farm-handbook-tabs{display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap}
      .farm-handbook-tabs button{border:6px solid transparent;border-image:${texture('farm-panel.png')} 20 fill stretch;padding:2px 8px;font:inherit;cursor:pointer}
      .farm-handbook-tabs button[aria-selected="true"]{border-image-source:${texture('farm-slot-selected.png')};border-image-slice:8;color:#6d270e;font-weight:bold}
      .farm-handbook-page{outline:none}.farm-handbook-page h4{margin:0 0 4px}.farm-handbook-page p{margin:4px 0}
      @keyframes farm-reward-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
      @media(prefers-reduced-motion:reduce){.farm-reward{animation:none}}
      @media(max-width:900px),(max-height:760px){.farm-summary{display:none}.farm-scenery .tree-left,.farm-scenery .tree-right{width:48px;height:96px}}
    `;
    style.textContent+=`
/* Shared with the page and farm shadow root; :host-context(html[data-bilimash-spring="1"]) gates both on theme entry. */
:host-context(html[data-bilimash-spring="1"]),:host-context(html[data-bilimash-spring="1"]) * {
  cursor:${texture('farm-cursor-default.png')} 0 0,default!important;
}
:host-context(html[data-bilimash-spring="1"]) :is(a[href],button,summary,select,label[for],[role="button"],.channel-link__more,input[type="button"],input[type="submit"],input[type="checkbox"],input[type="radio"]),
:host-context(html[data-bilimash-spring="1"]) :is(a[href],button,summary,label[for],[role="button"],.channel-link__more) * {
  cursor:${texture('farm-cursor-hand.png')} 0 0,pointer!important;
}
:host-context(html[data-bilimash-spring="1"]) :is(input:not([type]),input[type="text"],input[type="search"],input[type="url"],input[type="email"],input[type="password"],input[type="number"],input[type="tel"],textarea,[contenteditable]:not([contenteditable="false"])),
:host-context(html[data-bilimash-spring="1"]) [contenteditable]:not([contenteditable="false"]) * {
  cursor:text!important;
}
:host-context(html[data-bilimash-spring="1"]) :is(button:disabled,input:disabled,select:disabled,textarea:disabled,[aria-disabled="true"]),
:host-context(html[data-bilimash-spring="1"]) :is(button:disabled,input:disabled,select:disabled,textarea:disabled,[aria-disabled="true"]) * {
  cursor:${texture('farm-cursor-default.png')} 0 0,default!important;
}

/* Header art follows the banner; the fixed tool dock keeps its own position. */
:host-context(html[data-bilimash-spring="1"]) :is(.badge.farm-title-shell:has(~ .farm-panel),.farm-day-box) {
  translate:0 var(--farm-header-offset,0px);
  clip-path:inset(var(--farm-header-top-clip,0px) 0 var(--farm-header-bottom-clip,0px) 0);
}
:host-context(html[data-bilimash-spring="1"]) [data-farm-header-hidden] {
  visibility:hidden;
  pointer-events:none;
}
:host-context(html[data-bilimash-spring="1"]) .farm-day-box {
  top:78px!important;
  right:258px!important;
}
@media(max-width:900px),(max-height:760px) {
  :host-context(html[data-bilimash-spring="1"]) .farm-day-box {
    top:72px!important;
    transform:scale(.6);
    transform-origin:top right;
  }
}
@media(max-width:520px) {
  :host-context(html[data-bilimash-spring="1"]) .badge.farm-title-shell.farm-title-art-ready:has(~ .farm-panel) {
    width:144px;
  }
  :host-context(html[data-bilimash-spring="1"]) .farm-day-box {
    left:12px!important;
    right:auto!important;
    transform-origin:top left;
  }
}
`;
    root.append(style);
    function css() {return `
      ${scope},${scope} body{background:#79a744 ${texture('farm-theme-grass.png')} repeat!important;background-size:64px 64px!important;color-scheme:light!important;image-rendering:pixelated}
      ${scope} #app,${scope} :is(.bili-feed4,.bili-feed4-layout,.recommended-container_floor-aside,.recommended-container_floor,.recommended-container,.container.is-version8){background-color:transparent!important;background-image:none!important}
      ${scope} .feed2{background:#79a744 ${texture('farm-theme-grass.png')} repeat!important;background-size:64px 64px!important}
      ${scope} .bili-header__banner{min-height:220px!important;background-image:${texture('farm-theme-trees.png')},${texture('farm-theme-panorama.png')}!important;background-position:center bottom,center 67%!important;background-size:256px 64px,cover!important;background-repeat:repeat-x,no-repeat!important;image-rendering:pixelated}
      ${scope} .bili-header__banner :is(.animated-banner,.animated-banner__layer,.banner-img){visibility:hidden!important}
      ${scope} .bili-header__bar{isolation:isolate;box-sizing:border-box!important;border:0!important;border-image:none!important;background:#9acdf8 ${texture('farm-theme-sky.png')} center/100% 100%!important;box-shadow:none!important}
      ${scope} .bili-header__bar::before,${scope} .bili-header__bar::after{content:'';position:absolute;pointer-events:none;z-index:-1;image-rendering:pixelated}
      ${scope} .bili-header__bar::before{left:0;top:4px;width:123px;height:55px;background:${texture('farm-theme-cloud.png')} center/100% 100%;animation:bilimash-cloud 95s linear infinite;opacity:.8}
      ${scope} .bili-header__bar::after{left:0;top:8px;width:52px;height:42px;background:${texture('farm-theme-bird.png')} 0 0/208px 42px;animation:bilimash-bird-flight 38s linear infinite,bilimash-bird-flap .6s step-end infinite}
      @keyframes bilimash-cloud{from{transform:translateX(-140px)}to{transform:translateX(100vw)}}
      @keyframes bilimash-bird-flight{from{transform:translateX(100vw)}to{transform:translateX(-60px)}}
      @keyframes bilimash-bird-flap{0%,100%{background-position-x:0}16.667%,83.333%{background-position-x:-52px}33.333%,66.667%{background-position-x:-104px}50%{background-position-x:-156px}}
      @media(prefers-reduced-motion:reduce){${scope} .bili-header__bar::before,${scope} .bili-header__bar::after{animation:none;left:30%}${scope} .bili-header__bar::after{left:70%}}
      ${scope} .bili-header,${scope} .bili-header__channel{border:0!important;border-image:none!important;background:transparent!important;box-shadow:none!important}
      ${scope} .header-channel{background:#79a744 ${texture('farm-theme-grass.png')} repeat!important;background-size:64px 64px!important;box-shadow:none!important}
      ${scope} .bili-header__bar :is(.left-entry__title,.right-entry__outside,.right-entry__outside .right-entry-text,.default-entry,.mini-header__title,.left-entry__item-trigger,.right-entry__item-trigger,.trigger-icon,.trigger-text,.loc-entry,.loc-mc-box__text){color:#4b2b17!important;text-shadow:none!important}
      ${scope} .bili-header__bar :is(.nav-search-content,.nav-search-input){background:#f6e4b9!important;color:#4b2b17!important}
      ${scope} .bili-header__channel :is(.channel-link,.channel-link__right,.channel-link__left,.channel-link__item){background:transparent!important;color:#173811!important;border-color:transparent!important;box-shadow:none!important}
      ${scope} .header-channel :is(.channel-item,.channel-entry-more__link){background:transparent!important;color:#173811!important;border-color:transparent!important;box-shadow:none!important}
      ${scope} ${video}{box-sizing:border-box!important;border:6px solid transparent!important;border-image:${texture('farm-panel.png')} 20 fill stretch!important;background:#e5b975!important;padding:4px!important}
      ${scope} ${video} :is(.bili-video-card__wrap,.bili-video-card__info--right,.bili-video-card__info--bottom){background:transparent!important}
      ${scope} ${video} :is(h3,.bili-video-card__info--tit,.bili-video-card__info--tit a){color:#4b2b17!important;text-shadow:none!important}
      ${scope} ${video} :is(.bili-video-card__info--owner,.bili-video-card__info--author,.bili-video-card__info--date){color:#7c5934!important}
      ${scope} :is(.bili-grid .feed-card,.recommended-swipe){background:transparent!important}
      ${scope} .bili-header__channel a:focus-visible,${scope} ${video} a:focus-visible{outline:2px solid #78431d;outline-offset:2px}
      @media(max-width:900px),(max-height:760px){${scope} .bili-header__banner{min-height:155px!important}}
    `;}
    function label(node,title,detail,icon='') {node.dataset.farmTipTitle=title;node.dataset.farmTipDetail=detail;node.dataset.farmTipIcon=icon;}
    function hideTip(){tip?.remove();tip=null;tipOwner=null;}
    const headerPanels=()=>[root.querySelector('.badge'),root.querySelector('.farm-day-box')].filter(Boolean);
    function resetHeader(){
      for(const node of headerPanels()){
        for(const name of ['--farm-header-offset','--farm-header-top-clip','--farm-header-bottom-clip'])node.style.removeProperty(name);
        node.removeAttribute('data-farm-header-hidden');
      }
    }
    function positionHeader(){
      headerFrame=null;if(!active)return;
      const banner=document.querySelector('.bili-header__banner');
      if(!banner){resetHeader();return;}
      const area=banner.getBoundingClientRect(),bar=document.querySelector('.bili-header__bar'),barRect=bar?.getBoundingClientRect();
      const navigationBottom=barRect&&['fixed','sticky'].includes(getComputedStyle(bar).position)?Math.max(0,barRect.bottom):0;
      const panels=headerPanels();
      const set=(node,name,value)=>{if(node.style.getPropertyValue(name)!==value)node.style.setProperty(name,value);};
      for(const node of panels)set(node,'--farm-header-offset',`${area.top}px`);
      for(const node of panels){
        const rect=node.getBoundingClientRect(),height=node.offsetHeight,scale=height?rect.height/height:1;
        if(!height||!scale)continue;
        // Clip in local pixels, including the compact weather panel's existing scale.
        const top=Math.max(0,(navigationBottom-rect.top)/scale),bottom=Math.max(0,(rect.bottom-area.bottom)/scale);
        set(node,'--farm-header-top-clip',`${Math.min(height,top)}px`);
        set(node,'--farm-header-bottom-clip',`${Math.min(height,bottom)}px`);
        node.toggleAttribute('data-farm-header-hidden',area.height<=0||top+bottom>=height-.5);
      }
    }
    function scheduleHeader(){if(active&&headerFrame===null)headerFrame=requestAnimationFrame(positionHeader);}
    function position(node,rect){const b=node.getBoundingClientRect();node.style.left=Math.max(8,Math.min(innerWidth-b.width-8,rect.left+(rect.width-b.width)/2))+'px';let y=rect.top-b.height-10;if(y<8)y=rect.bottom+10;node.style.top=Math.max(8,Math.min(innerHeight-b.height-8,y))+'px';}
    function hover(event){
      if(!active)return;
      const owner=event.composedPath().find(n=>n instanceof Element&&n.getRootNode()===root&&n.dataset.farmTipTitle);
      let info=owner?{title:owner.dataset.farmTipTitle,detail:owner.dataset.farmTipDetail,icon:owner.dataset.farmTipIcon}:null,target=owner;
      if(!info&&event.target instanceof Element){const result=fieldTip(event.target);if(result){info=result;target=result.node;}}
      if(!info||!target){hideTip();return;}if(target===tipOwner)return;hideTip();tipOwner=target;
      tip=document.createElement('div');tip.className='farm-tooltip';tip.setAttribute('role','tooltip');
      if(info.icon){const img=document.createElement('img');img.src=asset(info.icon);img.alt='';tip.append(img);}
      const title=document.createElement('strong'),detail=document.createElement('p');title.textContent=info.title;detail.textContent=info.detail;tip.append(title,detail);root.append(tip);position(tip,target.getBoundingClientRect());
    }
    function refresh(){
      if(!summary)return;const state=getState(),crop=state.field?.crop,total=state.daysToMature;
      // Bag changes need fresh text even when the farm summary is unchanged.
      if(tipOwner){const owner=tipOwner;hideTip();if(owner.isConnected)hover({composedPath:()=>[owner],target:owner});}
      const progress=crop?`${state.cropName||'防风草'} · ${crop.growthDays} / ${total} 天`:state.field?'田地已翻土':'尚未种植';
      const phase=crop?.mature?'已成熟，可以收获':state.field?.watered?'已浇水':crop?'未浇水':state.field?'可以播种':'选择锄头开始';
      const harvest=state.produce?.filter(c=>c.amount>0)||[{name:'防风草',icon:'farm-parsnip.png',amount:state.parsnip}];
      const text=JSON.stringify([progress,phase,harvest,state.fiber]);if(summary.dataset.signature===text)return;summary.dataset.signature=text;
      summary.replaceChildren();const title=document.createElement('strong');title.textContent=progress;const condition=document.createElement('p');condition.className='farm-summary-state';condition.textContent=phase;summary.append(title,condition);
      for(const {name,icon,amount}of [...harvest,{name:'纤维',icon:'farm-fiber.png',amount:state.fiber}]){const row=document.createElement('p'),img=document.createElement('img');img.src=asset(icon);img.alt='';row.append(img,document.createTextNode(`${name} × ${amount}`));summary.append(row);}
    }
    function reward({title,detail,icon,rect}){
      if(!active)return;hideTip();clearTimeout(timer);notice?.remove();notice=document.createElement('div');notice.className='farm-reward';notice.setAttribute('role','status');const img=document.createElement('img'),strong=document.createElement('strong'),text=document.createElement('span');img.src=asset(icon);img.alt='';strong.textContent=title;text.textContent=detail;notice.append(img,strong,text);root.append(notice);position(notice,rect);timer=setTimeout(()=>{notice?.remove();notice=null;},2400);
    }
    function enter({sceneryOnly=false}={}){
      if(active)return;if(loadError)return loadError;active=true;previous=document.documentElement.getAttribute(attribute);document.documentElement.setAttribute(attribute,'1');
      pageStyle=document.createElement('style');pageStyle.setAttribute('data-bilimash-theme-style','');pageStyle.textContent=css()+`
/* Readable category surfaces follow the theme's entry/exit lifecycle. */
${scope} :is(.bili-header__channel,.header-channel) :is(.channel-link,.channel-link__right,.channel-link__left,.channel-link__item,.channel-item,.channel-entry-more__link,.left-fixed-channel,.channel-icons__item .icon-title) {
  box-sizing:border-box!important;
  background:#f9e6bd!important;
  border:2px solid #8c4a24!important;
  border-radius:3px!important;
  box-shadow:inset 0 0 0 1px #fff3d1,0 2px 0 #572e16!important;
  color:#4b2b17!important;
  font-weight:600!important;
  letter-spacing:normal!important;
  text-shadow:none!important;
}
${scope} :is(.bili-header__channel,.header-channel) :is(.channel-link,.channel-link__right,.channel-link__left,.channel-link__item,.channel-item,.channel-entry-more__link) :is(span,svg) {
  color:inherit!important;
}
${scope} :is(.bili-header__channel,.header-channel) :is(.channel-link,.channel-link__right,.channel-link__left,.channel-link__item,.channel-item,.channel-entry-more__link,.left-fixed-channel,.channel-icons__item .icon-title):is(:hover,:focus-visible) {
  background:#fff2ce!important;
  border-color:#526c2a!important;
  color:#35200f!important;
}
${scope} :is(.bili-header__channel,.header-channel) :is(.channel-link,.channel-link__right,.channel-link__left,.channel-link__item,.channel-item,.channel-entry-more__link):focus-visible {
  outline:2px solid #35531d!important;
  outline-offset:2px!important;
}
${scope} .bili-header__channel .channel-icons__item .icon-title {
  padding:0 3px!important;
  line-height:18px!important;
}

/* Promotion cards use a paper notice surface, separate from crop/video wood frames. */
${scope} :is(.bili-ad-card,.ad-card,.bili-video-card[data-is-ad="true"],.bili-video-card:has(.bili-video-card__info--ad,a[href*="//cm.bilibili.com/"])) {
  box-sizing:border-box!important;
  border:2px solid #90704a!important;
  border-image:none!important;
  border-radius:3px!important;
  padding:4px!important;
  background:#f5e5bf!important;
  box-shadow:inset 0 0 0 1px #fff1d2,0 3px 0 #513c26!important;
}
${scope} :is(.bili-ad-card,.ad-card,.bili-video-card[data-is-ad="true"],.bili-video-card:has(.bili-video-card__info--ad,a[href*="//cm.bilibili.com/"])) .bili-video-card__wrap,
${scope} :is(.bili-ad-card,.ad-card,.bili-video-card[data-is-ad="true"],.bili-video-card:has(.bili-video-card__info--ad,a[href*="//cm.bilibili.com/"])) :is(.bili-video-card__info--right,.bili-video-card__info--bottom) {
  background:transparent!important;
}
${scope} :is(.bili-ad-card,.ad-card,.bili-video-card[data-is-ad="true"],.bili-video-card:has(.bili-video-card__info--ad,a[href*="//cm.bilibili.com/"])) .bili-video-card__info {
  margin-top:0!important;
  padding:8px 6px 4px!important;
  border-top:1px solid #c1a069!important;
  background:#f5e5bf!important;
}
${scope} :is(.bili-ad-card,.ad-card,.bili-video-card[data-is-ad="true"],.bili-video-card:has(.bili-video-card__info--ad,a[href*="//cm.bilibili.com/"])) :is(h3,.bili-video-card__info--tit,.bili-video-card__info--tit a) {
  color:#483522!important;
  text-shadow:none!important;
}
${scope} :is(.bili-ad-card,.ad-card,.bili-video-card[data-is-ad="true"],.bili-video-card:has(.bili-video-card__info--ad,a[href*="//cm.bilibili.com/"])) :is(.bili-video-card__info--owner,.bili-video-card__info--author,.bili-video-card__info--date) {
  color:#6b5638!important;
  text-shadow:none!important;
}
${scope} :is(.bili-ad-card,.ad-card,.bili-video-card[data-is-ad="true"],.bili-video-card:has(.bili-video-card__info--ad,a[href*="//cm.bilibili.com/"])) .bili-video-card__stats--text {
  border:1px solid #8e6c3e!important;
  border-radius:2px!important;
  padding:1px 4px!important;
  color:#583b20!important;
  background:#fff0d0!important;
}
${scope} :is(.bili-ad-card,.ad-card,.bili-video-card[data-is-ad="true"],.bili-video-card:has(.bili-video-card__info--ad,a[href*="//cm.bilibili.com/"])) a:focus-visible {
  outline:2px solid #526c2a!important;
  outline-offset:2px!important;
}

/* Frame the visible carousel body; its invisible sizing shim stays untouched. */
${scope} .recommended-swipe .recommended-swipe-body {
  border-radius:3px!important;
  background:#30472e!important;
  box-shadow:0 0 0 2px #f2d399,0 0 0 5px #71451f,0 5px 0 5px #352b1b!important;
}
${scope} .recommended-swipe .carousel-footer-mask {
  top:auto!important;
  bottom:0!important;
  height:96px!important;
  background:linear-gradient(0deg,#30472e 0px,#30472e 76px,rgba(48,71,46,0) 96px)!important;
  mask-image:none!important;
  pointer-events:none!important;
}
${scope} .recommended-swipe .carousel-footer-title,
${scope} .recommended-swipe .carousel-footer-title :is(a,span) {
  color:#ffedc7!important;
  font-weight:600!important;
  text-shadow:0 1px 0 #1f2e1d!important;
}
${scope} .recommended-swipe .carousel-arrows button {
  box-sizing:border-box!important;
  border:1px solid #9c6a36!important;
  border-radius:3px!important;
  background:#f5dfb1!important;
  color:#4b2b17!important;
}
${scope} .recommended-swipe .carousel-arrows button:hover {
  background:#fff1cf!important;
}
${scope} .recommended-swipe :is(.carousel-arrows button,.carousel-footer-title a):focus-visible {
  outline:2px solid #ffde8c!important;
  outline-offset:3px!important;
}
${scope} .recommended-swipe .carousel-dots-dot {
  border-radius:1px!important;
  background:#b2be9c!important;
  box-shadow:0 0 0 1px #172c20!important;
}
${scope} .recommended-swipe .carousel-dots-dot.is-active,
${scope} .recommended-swipe .carousel-dots-dot :is(.before,.after) {
  background:#f5cf75!important;
}

/* Shared with the page and farm shadow root; ${scope} gates both on theme entry. */
${scope},${scope} * {
  cursor:${texture('farm-cursor-default.png')} 0 0,default!important;
}
${scope} :is(a[href],button,summary,select,label[for],[role="button"],.channel-link__more,input[type="button"],input[type="submit"],input[type="checkbox"],input[type="radio"]),
${scope} :is(a[href],button,summary,label[for],[role="button"],.channel-link__more) * {
  cursor:${texture('farm-cursor-hand.png')} 0 0,pointer!important;
}
${scope} :is(input:not([type]),input[type="text"],input[type="search"],input[type="url"],input[type="email"],input[type="password"],input[type="number"],input[type="tel"],textarea,[contenteditable]:not([contenteditable="false"])),
${scope} [contenteditable]:not([contenteditable="false"]) * {
  cursor:text!important;
}
${scope} :is(button:disabled,input:disabled,select:disabled,textarea:disabled,[aria-disabled="true"]),
${scope} :is(button:disabled,input:disabled,select:disabled,textarea:disabled,[aria-disabled="true"]) * {
  cursor:${texture('farm-cursor-default.png')} 0 0,default!important;
}
`;document.head.append(pageStyle);
      scenery=document.createElement('div');scenery.className='farm-scenery';scenery.setAttribute('aria-hidden','true');
      for(const className of ['tree-left','tree-right']){const img=document.createElement('img');img.className=className;img.src=asset('farm-theme-tree.png');img.alt='';img.draggable=false;scenery.append(img);}root.append(scenery);
      if(sceneryOnly)return '';
      summary=document.createElement('aside');summary.className='farm-summary';summary.setAttribute('aria-label','农场收成与生长');root.append(summary);refresh();
      input=new AbortController();const options={capture:true,signal:input.signal};
      positionHeader();
      window.addEventListener('scroll',scheduleHeader,{passive:true,signal:input.signal});
      window.addEventListener('resize',scheduleHeader,{signal:input.signal});
      if(globalThis.ResizeObserver){
        headerObserver=new ResizeObserver(scheduleHeader);
        for(const node of [...headerPanels(),document.querySelector('.bili-header__banner'),document.querySelector('.bili-header__bar')].filter(Boolean))headerObserver.observe(node);
      }
      // Transfers between shadow children are retargeted away from document.
      for(const surface of [document,root]){
        for(const name of ['pointerover','focusin'])surface.addEventListener(name,hover,options);
        surface.addEventListener('pointerout',e=>{if(tipOwner&&(!e.relatedTarget||!tipOwner.contains(e.relatedTarget)))hideTip();},options);
        surface.addEventListener('focusout',hideTip,options);surface.addEventListener('pointerdown',hideTip,options);surface.addEventListener('scroll',hideTip,options);
      }
      window.addEventListener('resize',()=>{hideTip();clearTimeout(timer);notice?.remove();notice=null;},options);
      return '';
    }
    function exit(){if(!active&&!pageStyle)return;active=false;input?.abort();input=null;headerObserver?.disconnect();headerObserver=null;if(headerFrame!==null)cancelAnimationFrame(headerFrame);headerFrame=null;resetHeader();hideTip();clearTimeout(timer);notice?.remove();notice=null;scenery?.remove();scenery=null;summary?.remove();summary=null;pageStyle?.remove();pageStyle=null;if(document.documentElement.getAttribute(attribute)==='1'){if(previous===null)document.documentElement.removeAttribute(attribute);else document.documentElement.setAttribute(attribute,previous);}previous=null;}
    return Object.freeze({ready,enter,exit,refresh,reward,label});
  }
  globalThis.BiliMashFarmTheme=Object.freeze({create});
})();
