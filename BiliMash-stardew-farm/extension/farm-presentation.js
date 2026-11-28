/* Original 1.6.15 bitmap frames and decoded game audio. No generated game art. */
(() => {
  'use strict';
  if (globalThis.BiliMashFarmPresentation) return;
  function create({root,asset,getSound = () => true}) {
    const images = new Map(), voices = new Set(), timers = new Set();
    let manifest, animation = null;
    const cues = {hoe:['hoeHit'],plant:['dirtyHit-1','dirtyHit-2'],water:['wateringCan-1','wateringCan-2','wateringCan-3'],harvest:['harvest'],coin:['coin'],select:['smallSelect'],place:['smallSelect'],enter:['bigSelect'],exit:['bigDeSelect']};
    const url = name => asset(name.replace(/^assets\//,''));
    const sheet = document.createElement('style');
    sheet.textContent = '.farm-action{position:fixed;pointer-events:none;overflow:hidden;z-index:20}.farm-action img{position:absolute;max-width:none;image-rendering:pixelated;pointer-events:none}.farm-audio{display:none}';
    root.append(sheet);
    const loadManifest = name => fetch(asset(name)).then(r => {
      if (!r.ok) throw Error('原版动作清单读取失败');
      return r.json();
    });
    const ready = Promise.all([loadManifest('farm-action-manifest.json'),loadManifest('farm-weed-action.json')]).then(async ([data,weeds]) => {
      manifest = data;
      Object.assign(data.actions,weeds.actions);Object.assign(data.events,weeds.events);
      Object.assign(data.anchors.farmer,weeds.anchors.farmer);Object.assign(cues,weeds.sounds);
      const paths = [...new Set(Object.values(data.actions).flatMap(groups=>groups.flatMap(group=>group.frames.map(frame=>frame.png))))];
      await Promise.all(paths.map(async path => {
        const img = new Image(); img.src = url(path); await img.decode(); images.set(path,img);
      }));
      await Promise.all([...new Set(Object.values(cues).flat())].map(async cue => {
        const response = await fetch(asset(`farm-sfx-${cue}.wav`));
        const data = new Uint8Array(await response.arrayBuffer());
        if (!response.ok || String.fromCharCode(...data.slice(0,4)) !== 'RIFF') throw Error(`原版音效缺失：${cue}`);
      }));
    });
    function later(fn,ms) {
      const timer = setTimeout(()=>{timers.delete(timer);fn();},ms); timers.add(timer);
    }
    function playSound(name) {
      if (!getSound() || document.hidden || !cues[name]) return;
      const variants = cues[name], cue = variants[Math.floor(Math.random()*variants.length)];
      if (voices.size >= 8) { const first=voices.values().next().value; first.pause(); first.remove(); voices.delete(first); }
      const audio = document.createElement('audio'); audio.className='farm-audio'; audio.dataset.farmSound=cue;
      audio.src=asset(`farm-sfx-${cue}.wav`); audio.volume=.65;
      const finish=()=>{voices.delete(audio);audio.remove();};
      audio.onended=finish;audio.onerror=finish;voices.add(audio);root.append(audio);
      void audio.play().catch(finish);
    }
    function stopAnimation() {
      if (!animation) return;
      cancelAnimationFrame(animation.raf); animation.node.remove();
      if (animation.crop) {animation.crop.style.removeProperty('transform');animation.crop.style.removeProperty('transform-origin');}
      animation=null;
    }
    function clear() {
      stopAnimation();silence();
    }
    function silence() {
      for(const timer of timers)clearTimeout(timer);timers.clear();
      for(const audio of voices){audio.pause();audio.remove();}voices.clear();
    }
    function syncSound() {if(!getSound())silence();}
    const tintFilters=new Map();
    function tintFilter(rgba) {
      if(!rgba)return '';
      const key=rgba.join('-');if(tintFilters.has(key))return tintFilters.get(key);
      // SpriteBatch's original color multiply, applied to unchanged atlas pixels.
      // This filter has no drawn shapes, generated particles, or substitute art.
      const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),defs=document.createElementNS(ns,'defs');
      svg.setAttribute('width','0');svg.setAttribute('height','0');svg.style.position='absolute';svg.setAttribute('aria-hidden','true');
      const filter=document.createElementNS(ns,'filter'),matrix=document.createElementNS(ns,'feColorMatrix'),id='bilimash-tint-'+key;
      filter.id=id;filter.setAttribute('color-interpolation-filters','sRGB');matrix.setAttribute('type','matrix');
      matrix.setAttribute('values',`${rgba[0]/255} 0 0 0 0 0 ${rgba[1]/255} 0 0 0 0 0 ${rgba[2]/255} 0 0 0 0 0 ${rgba[3]/255} 0`);
      filter.append(matrix);defs.append(filter);svg.append(defs);root.append(svg);
      const value=`url("#${id}")`;tintFilters.set(key,value);return value;
    }
    // Capture relative geometry before collection hides the original card. The
    // surviving card node, not its list index, remains the animation anchor.
    function capture(cover,soil,crop,valid = () => true) {
      const c=cover.getBoundingClientRect(),t=soil?.getBoundingClientRect();
      if(!c.width||!c.height)return null;
      const size=t?.width||Math.min(128,c.width-8,(c.height-8)/2);
      return {cover,crop,valid,x:((t?.left??(c.left+(c.width-size)/2))-c.left)/c.width,
        y:((t?.top??(c.bottom-4-size))-c.top)/c.height,size:size/c.width};
    }
    function bounds(action) {
      const a=manifest.anchors.farmer[action],b={left:0,top:0,right:64,bottom:64};
      if(!a)return b;
      for(const group of manifest.actions[action]) if(group.space==='farmer') for(const f of group.frames) {
        const img=images.get(f.png),cos=Math.cos(f.rotationRad),sin=Math.sin(f.rotationRad);
        for(const [x,y] of [[0,0],[img.naturalWidth,0],[0,img.naturalHeight],[img.naturalWidth,img.naturalHeight]]) {
          const dx=(x-f.origin[0])*f.scale,dy=(y-f.origin[1])*f.scale;
          const px=a[0]+f.position[0]+dx*cos-dy*sin,py=a[1]+f.position[1]+dx*sin+dy*cos;
          b.left=Math.min(b.left,px);b.top=Math.min(b.top,py);b.right=Math.max(b.right,px);b.bottom=Math.max(b.bottom,py);
        }
      }
      return b;
    }
    function play(action,anchor) {
      clear();
      if(!manifest||!anchor?.cover.isConnected||!anchor.valid()||document.hidden)return;
      const event=manifest.events[action];if(!event)return;
      later(()=>playSound(action),event.commitMs);
      if(action==='scythe')later(()=>playSound('weedCut'),event.commitMs);
      if(action==='harvest')later(()=>playSound('coin'),event.coinDelayMs);
      if(!manifest.actions[action].length||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      const node=document.createElement('span');node.className='farm-action';node.dataset.action=action;node.setAttribute('aria-hidden','true');root.append(node);
      const layers=manifest.actions[action].map(group=>{
        const img=document.createElement('img');img.alt='';img.draggable=false;img.dataset.layer=group.id;img.hidden=true;node.append(img);
        img.style.filter=tintFilter(group.tintRgba);
        const random=range=>range?range[0]+Math.floor(Math.random()*(range[1]-range[0])):0;
        return {group,img,flip:group.flipHorizontal||(group.randomHorizontalFlip&&Math.random()<.5)?-1:1,
          offset:[random(group.randomPositionRange?.x),random(group.randomPositionRange?.y)]};
      });
      const start=performance.now(),limit=bounds(action),shake=manifest.cropShake;
      let tick=0,rotation=0,maxShake=shake.initialMaxShakeRad,left=false;
      const current={node,raf:0,crop:action==='water'?anchor.crop:null};animation=current;
      function draw(now) {
        if(animation!==current)return;
        if(!anchor.cover.isConnected||!anchor.valid()||document.hidden){clear();return;}
        const elapsed=now-start,c=anchor.cover.getBoundingClientRect();
        if(!c.width||!c.height||elapsed>=event.effectEndMs){stopAnimation();return;}
        Object.assign(node.style,{left:c.left+'px',top:c.top+'px',width:c.width+'px',height:c.height+'px'});
        const size=anchor.size*c.width,tx=anchor.x*c.width,ty=anchor.y*c.height,cx=tx+size/2,cy=ty+size/2;
        // Fit the complete original tool pose inside this real cover. This one
        // uniform scale is a webpage adaptation; pose offsets/timings are intact.
        const toolScale=Math.max(0,Math.min(size/64,(cx-2)/(32-limit.left),(c.width-cx-2)/(limit.right-32),(cy-2)/(32-limit.top),(c.height-cy-2)/(limit.bottom-32)));
        for(const {group,img,flip,offset} of layers) {
          let age=elapsed-group.startMs,f;
          for(const frame of group.frames){if(age<0)break;if(age<frame.durationMs){f=frame;break;}age-=frame.durationMs;}
          img.hidden=!f;if(!f)continue;
          const source=images.get(f.png),farmer=group.space==='farmer',s=farmer?toolScale:size/64,a=farmer?manifest.anchors.farmer[action]:[0,0];
          const ticks=Math.floor(age*manifest.referenceTickRate/1000),scale=Math.max(0,f.scale+(f.scaleChangePerTick||0)*ticks)*s;
          const ox=f.origin[0]*scale,oy=f.origin[1]*scale;
          if(img.getAttribute('src')!==source.src)img.src=source.src;
          Object.assign(img.style,{left:((farmer?cx-32*s:tx)+(a[0]+f.position[0]+offset[0])*s-ox)+'px',top:((farmer?cy-32*s:ty)+(a[1]+f.position[1]+offset[1])*s-oy)+'px',
            width:source.naturalWidth*scale+'px',height:source.naturalHeight*scale+'px',transformOrigin:`${ox}px ${oy}px`,
            transform:`rotate(${f.rotationRad}rad)${flip<0?' translateX('+source.naturalWidth*scale+'px) scaleX(-1)':''}`,
            opacity:String(Math.max(0,(f.alpha??1)-(f.alphaFadePerTick||0)*ticks))});
        }
        if(current.crop?.isConnected&&elapsed>=shake.startMsForWater) {
          const target=Math.floor((elapsed-shake.startMsForWater)*shake.referenceTickRate/1000);
          while(tick<target){
            if(maxShake>0){if(left){rotation-=shake.shakeRateRadPerTick;if(Math.abs(rotation)>=maxShake)left=false;}else{rotation+=shake.shakeRateRadPerTick;if(rotation>=maxShake){left=true;rotation-=shake.shakeRateRadPerTick;}}maxShake=Math.max(0,maxShake-shake.maxShakeDecayRadPerTick);}
            else{rotation/=shake.tailRotationDivisorPerTick;if(rotation<=shake.tailStopThresholdRad)rotation=0;}
            tick++;
          }
          current.crop.style.transformOrigin='50% 75%';current.crop.style.transform=`rotate(${rotation}rad)`;
        }
        current.raf=requestAnimationFrame(draw);
      }
      draw(start);
    }
    document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
    return Object.freeze({ready,play,capture,playSound,clear,syncSound});
  }
  globalThis.BiliMashFarmPresentation=Object.freeze({create});
})();
