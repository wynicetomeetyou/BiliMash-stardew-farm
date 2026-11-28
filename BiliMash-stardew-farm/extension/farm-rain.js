/* Direct weather action and verified original TileSheets/rain frames. */
(() => {
  'use strict';
  function create({root,asset,getState,getSelectedField=()=>getState().field,getSound=()=>true,isBusy,change,message}) {
    let watch=null,use=null,effect=null,timer=null,endTimer=null,voice=null,active=false,session=0;
    const frames=Array.from({length:4},(_,i)=>asset(`farm-rain-${i}.png`));
    let artOK=false;
    const ready=Promise.all(frames.map(src=>{const i=new Image();i.src=src;return i.decode();})).then(()=>{artOK=true;}).catch(()=>{});
    const audibleVideo=()=>[...document.querySelectorAll('video')].some(v=>!v.paused&&!v.ended&&!v.muted&&v.volume>0);
    function stopSound(){const audio=voice;voice=null;if(audio){audio.pause();audio.remove();}}
    function syncSound(){if(!getSound()||audibleVideo())stopSound();}
    function playSound(){
      if(!getSound()||audibleVideo())return;
      const audio=document.createElement('audio');voice=audio;audio.className='farm-rain-audio';audio.hidden=true;audio.loop=true;audio.volume=.3;audio.src=asset('farm-sfx-rain.wav');root.append(audio);
      const failed=error=>{
        if(voice!==audio||error?.name==='AbortError')return;
        stopSound();message(error?.name==='NotAllowedError'?'雨已浇水，浏览器暂未允许播放雨声。请再点一次下雨。':'雨已浇水，但原版雨声音效加载或播放失败，请重新加载扩展。');
      };
      audio.onerror=failed;void audio.play().catch(failed);
    }
    function clear(){clearInterval(timer);timer=null;clearTimeout(endTimer);endTimer=null;stopSound();effect?.remove();effect=null;}
    function play(){
      clear();if(!active||document.hidden)return;
      playSound();endTimer=setTimeout(clear,4000);
      if(!artOK||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      effect=document.createElement('div');effect.className='farm-rain-effect';effect.setAttribute('aria-hidden','true');effect.style.cssText='position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:0';
      const drops=Array.from({length:40},()=>{const img=document.createElement('img');img.src=frames[0];img.style.cssText='position:absolute;width:48px;height:48px;image-rendering:pixelated;pointer-events:none';effect.append(img);const x=Math.random()*innerWidth,y=Math.random()*innerHeight;img.style.transform=`translate(${x}px,${y}px)`;return {img,x,y,frame:0};});root.append(effect);let ticks=0;
      timer=setInterval(()=>{
        if(++ticks>56||document.hidden){clear();return;}
        for(const d of drops){if(d.frame===0){d.x-=12;d.y+=24;if(Math.random()<.1)d.frame=1;if(d.y>innerHeight)d.y=-48;if(d.x<-48)d.x=innerWidth;}else {d.frame=(d.frame+1)%4;if(d.frame===0){d.x=Math.random()*innerWidth;d.y=Math.random()*innerHeight;}}
          d.img.src=frames[d.frame];d.img.style.transform=`translate(${d.x}px,${d.y}px)`;
        }
      },70);
    }
    function refresh(){
      if(!use)return;const field=getSelectedField();
      watch.disabled=!field;use.disabled=isBusy();
      use.title='立即下雨，自动浇湿已播种作物；无需观看视频。睡觉后才生长。';
    }
    function mount(actions){
      active=true;session++;watch=document.createElement('button');watch.type='button';watch.className='farm-watch-video';watch.textContent='观看田地视频';watch.title='新标签打开原视频；回到此标签继续种田';
      watch.onclick=()=>{const field=getSelectedField();if(field)window.open(field.url,'_blank','noopener,noreferrer');};
      use=document.createElement('button');use.type='button';use.className='farm-rain-use';use.setAttribute('aria-label','下雨');
      const icon=document.createElement('img');icon.src=asset('farm-ui-rain.png');icon.alt='';use.append(icon);
      for(const button of [watch,use])button.style.cssText='border:0;background:transparent;padding:3px 4px;cursor:pointer;font-size:12px';
      use.onclick=async()=>{const farm=getState(),started=session;if(use.disabled)return;if(await change('rain-now',{bvid:farm.field?.bvid||null,revision:farm.revision})&&active&&session===started){play();message(([getState().field,...(getState().extraFields||[])].some(f=>f?.crop&&!f.crop.mature)?'下雨了 · 所有生长中的田地已浇水，睡觉后生长。':'下雨了 · 当前没有需要浇水的作物。')+(!artOK?' 原版雨滴素材加载失败，雨效未播放。':''));}};
      actions.append(watch,use);refresh();
    }
    document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
    for(const event of ['play','playing','volumechange'])document.addEventListener(event,e=>{if(e.target instanceof HTMLVideoElement)syncSound();},true);
    window.addEventListener('pagehide',clear);
    return {ready,mount,refresh,clear,syncSound,exit(){active=false;session++;clear();watch=use=null;}};
  }
  globalThis.BiliMashFarmRain=Object.freeze({create});
})();
