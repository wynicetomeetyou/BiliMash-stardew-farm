/* Presentation only: original localized title/menu art, existing entry handlers. */
(() => {
  'use strict';
  function mount({root,asset}) {
    const badge=root.querySelector('.badge'),entry=badge?.querySelector('.farm-entry');
    if(!entry)return;
    badge.classList.add('farm-title-shell');
    badge.firstElementChild.classList.add('farm-title-identity');
    const logo=document.createElement('img');logo.className='farm-title-logo';logo.alt='';logo.src=asset('farm-title-logo.png');logo.draggable=false;
    const label=document.createElement('span');label.className='farm-title-entry-label';label.textContent=entry.textContent;
    entry.replaceChildren(label);entry.setAttribute('aria-label','进入农场');
    const error=document.createElement('p');error.className='farm-title-error';error.setAttribute('role','status');
    const name=document.createElement('strong');name.className='farm-title-name';name.textContent='星露谷风种田';
    badge.prepend(logo,name);badge.append(error);
    // Existing hidden state is the authority; CSS does not start/reset a round.
    const idle='.farm-title-shell:has(.farm-entry:not([hidden])):not([data-capturing])';
    const styled=idle+'.farm-title-art-ready';
    const farming='.farm-title-shell.farm-title-art-ready:has(~ .farm-panel)';
    badge.setAttribute('aria-label','星露谷风种田');
    const style=document.createElement('style');
    style.textContent=`
      .farm-title-logo,.farm-title-name,.farm-title-error{display:none}
      .farm-title-shell .toggle{display:none}
      ${styled}{display:flex;flex-direction:column;gap:8px;width:156px;padding:12px;box-sizing:border-box;border:2px solid #375748;border-radius:16px;background:#fff3d5;box-shadow:0 5px 0 #37574844;align-items:center}
      ${styled} .farm-title-logo{display:block;width:54px;height:auto;pointer-events:none}
      ${styled} .farm-title-name{display:block;color:#233a35;font:750 18px/1.2 system-ui,sans-serif;letter-spacing:.08em}
      ${styled} .farm-title-identity{display:none}
      ${styled} .farm-entry{position:relative;width:120px;height:42px;padding:0;border:0;color:#233a35;font-size:14px;font-weight:700;background:url('${asset('farm-title-new.png')}') center/120px 42px no-repeat;image-rendering:pixelated;text-decoration:none}
      ${styled} .farm-entry:not(:disabled):is(:hover,:focus-visible){background-image:url('${asset('farm-title-new-hover.png')}')}
      ${styled} .farm-entry:not(:disabled):active{transform:translateY(1px)}
      ${styled} .farm-title-entry-label{white-space:nowrap}
      ${styled} .saved-world{grid-column:1/-1;margin:0;border:6px solid transparent;border-image:url('${asset('farm-panel.png')}') 20 fill stretch;text-decoration:none;font-size:12px}
      ${idle}.farm-title-art-error{flex-wrap:wrap;max-width:280px}
      ${idle}.farm-title-art-error .farm-title-error{display:block;flex-basis:100%;margin:0;font-size:11px;line-height:1.5}
      ${farming}{display:flex;flex-direction:column;align-items:center;gap:4px;width:213px;border:0;padding:0;background:none;top:78px}
      ${farming} .farm-title-logo{display:block;width:54px;height:auto;pointer-events:none}
      ${farming} .farm-title-identity{display:none}
      @media(max-width:380px){.farm-title-shell{right:8px;max-width:calc(100vw - 16px)}}
    `;
    root.append(style);
    Promise.all([logo.decode(),...['farm-title-new.png','farm-title-new-hover.png'].map(name=>{const img=new Image();img.src=asset(name);return img.decode();})])
      .then(()=>badge.classList.add('farm-title-art-ready'))
      .catch(()=>{badge.classList.add('farm-title-art-error');error.textContent='标题素材加载失败，请重新加载扩展并刷新页面。';});
  }
  globalThis.BiliMashFarmTitle=Object.freeze({mount});
})();
