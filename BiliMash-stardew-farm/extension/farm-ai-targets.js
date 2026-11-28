/* Optional AI targets beyond ordinary BV cards. Never changes carousel structure. */
(() => {
  'use strict';
  const R=globalThis.BiliMashRecommendationRecords;
  const selectors='.recommended-swipe .carousel-area,.floor-card,.bili-live-card,.live-card,.live-room-card,.bili-bangumi-card,.bangumi-card,.bili-ad-card,.ad-card,.bili-video-card';
  const text=n=>(n?.getAttribute('title')||n?.textContent||'').trim().replace(/\s+/g,' ').slice(0,180);
  function read(node){
    if(!node?.isConnected||!node.matches(selectors))return null;
    const carousel=node.matches('.carousel-area');
    const coverNode=node.querySelector(carousel?'.carousel-area-img':'.cover-container,.bili-video-card__image--wrap,.bili-video-card__image--link,.cover')||node.querySelector('a:has(img)');
    if(!coverNode)return null;
    const img=coverNode.querySelector('img'),link=coverNode.matches('a[href]')?coverNode:coverNode.querySelector('a[href]');
    const url=R.canonical(link?.href);if(!url||!img)return null;
    // Ordinary BV videos keep their original store and farming protections.
    if(node.matches('.bili-video-card')&&R.bvid(url)&&!node.querySelector('.bili-video-card__info--ad')&&!node.closest('[data-is-ad="true"],.bili-ad-card,.ad-card'))return null;
    const title=(carousel?img.alt:text(node.querySelector('h3,.title,.bili-video-card__info--tit'))||img.alt)?.trim().slice(0,180);
    if(!title)return null;
    const titleLink=node.querySelector('.title a[href],h3 a[href]');
    if(titleLink&&R.canonical(titleLink.href)!==url)return null;
    const badge=text(node.querySelector('.floor-title,.badge'));
    const kind=url.includes('live.bilibili.com')?'直播':url.includes('/bangumi/')?(badge||'番剧、影视正片'):badge;
    return {node,coverNode,key:R.identity(url,title),title,url,bvid:R.bvid(url),recommendation:true,
      modelTitle:(kind?`【${kind}】`:'')+title};
  }
  const metadata=card=>R.validate({key:card.key,title:card.title,url:card.url});
  function create(){
    const hidden=new Map();
    function restore(node){
      const saved=hidden.get(node);if(!saved)return;
      for(const [name,value] of [['visibility','hidden'],['opacity','0']])if(node.style.getPropertyValue(name)===value&&node.style.getPropertyPriority(name)==='important'){
        const old=saved[name];if(old.value)node.style.setProperty(name,old.value,old.priority);else node.style.removeProperty(name);
      }
      if(node.getAttribute('inert')===''){if(saved.inert===null)node.removeAttribute('inert');else node.setAttribute('inert',saved.inert);}
      if(!saved.hadStyle&&!node.style.length)node.removeAttribute('style');hidden.delete(node);
    }
    function hide(node){
      if(!hidden.has(node))hidden.set(node,{hadStyle:node.hasAttribute('style'),inert:node.getAttribute('inert'),...Object.fromEntries(['visibility','opacity'].map(name=>[name,{value:node.style.getPropertyValue(name),priority:node.style.getPropertyPriority(name)}]))});
      for(const [name,value] of [['visibility','hidden'],['opacity','0']])if(node.style.getPropertyValue(name)!==value||node.style.getPropertyPriority(name)!=='important')node.style.setProperty(name,value,'important');
      if(!node.hasAttribute('inert'))node.setAttribute('inert','');
    }
    function reconcile(cleared,protectedCard){
      const keys=new Set(cleared.map(c=>c.key)),wanted=new Set();
      for(const node of document.querySelectorAll(selectors)){
        const card=read(node);if(card&&keys.has(card.key)&&!protectedCard(card))wanted.add(node);
      }
      // The footer is shared by all slides: match its current link each time.
      for(const n of document.querySelectorAll('.recommended-swipe .carousel-footer-title')){
        const url=R.canonical(n.querySelector('a[href]')?.href);
        const current=n.closest('.carousel')?.querySelector('.vui_carousel__slide--current .carousel-area');
        const card=read(current);
        if(card&&card.url===url&&keys.has(card.key)&&!protectedCard(card))wanted.add(n);
      }
      for(const n of [...hidden.keys()])if(!wanted.has(n))restore(n);
      for(const n of wanted)hide(n);
    }
    return {read,metadata,selectors,candidates:()=>[...document.querySelectorAll(selectors)].map(read).filter(Boolean),reconcile,
      destroy(){for(const n of [...hidden.keys()])restore(n);}};
  }
  // Load a bounded number of lower rows, then restore the reader's scroll position.
  async function prepare(cancelled){
    const x=scrollX,y=scrollY,controller=new AbortController();let interrupted=false;
    for(const type of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(type,()=>{interrupted=true;},{capture:true,passive:true,signal:controller.signal});
    const top=document.querySelector('.recommended-swipe,.bili-video-card')?.getBoundingClientRect().top+scrollY||0;
    const bound=Math.max(top,y)+2400,step=Math.max(450,innerHeight*.7);
    const wait=()=>new Promise(r=>setTimeout(r,220));
    try{
      let p=Math.min(Math.max(top,y),Math.max(0,document.documentElement.scrollHeight-innerHeight));
      for(let attempt=0;attempt<8&&!cancelled()&&!interrupted;attempt++){
        window.scrollTo({left:x,top:p,behavior:'instant'});await wait();
        const next=Math.min(p+step,bound,Math.max(0,document.documentElement.scrollHeight-innerHeight));
        if(next<=p)break;p=next;
      }
    }finally{controller.abort();if(!interrupted)window.scrollTo({left:x,top:y,behavior:'instant'});}
  }
  globalThis.BiliMashAITargets=Object.freeze({create,prepare});
})();
