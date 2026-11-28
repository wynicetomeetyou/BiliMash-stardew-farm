/* Presentation only: original localized title/menu art, existing entry handlers. */
(() => {
  'use strict';
  function mount({root,asset}) {
    const badge=root.querySelector('.badge'),entry=badge?.querySelector('.farm-entry');
    if(!entry)return;
    badge.classList.add('farm-title-shell');
    badge.firstElementChild.classList.add('farm-title-identity');
    const logo=document.createElement('img');logo.className='farm-title-logo';logo.alt='星露谷物语';logo.src=asset('farm-title-logo.png');logo.draggable=false;
    const label=document.createElement('span');label.className='farm-title-entry-label';label.textContent=entry.textContent;
    entry.replaceChildren(label);entry.setAttribute('aria-label','创建 · 进入农场');
    const error=document.createElement('p');error.className='farm-title-error';error.setAttribute('role','status');
    badge.prepend(logo);badge.append(error);
    // Existing hidden state is the authority; CSS does not start/reset a round.
    const idle='.farm-title-shell:has(.farm-entry:not([hidden])):not([data-capturing])';
    const styled=idle+'.farm-title-art-ready';
    const farming='.farm-title-shell.farm-title-art-ready:has(~ .farm-panel)';
    badge.setAttribute('aria-label','星露谷农场');
    const style=document.createElement('style');
    style.textContent=`
      .farm-title-logo,.farm-title-error{display:none}
      .farm-title-shell .toggle{display:none}
      ${styled}{display:flex;flex-direction:column;gap:4px;width:224px;border:0;padding:0;background:none;align-items:center}
      ${styled} .farm-title-logo{display:block;width:224px;height:auto;image-rendering:pixelated;pointer-events:none}
      ${styled} .farm-title-identity{display:none}
      ${styled} .farm-entry{position:relative;width:74px;height:58px;padding:0;border:0;background:url('${asset('farm-title-new.png')}') center/74px 58px no-repeat;image-rendering:pixelated;text-decoration:none}
      ${styled} .farm-entry:not(:disabled):is(:hover,:focus-visible){background-image:url('${asset('farm-title-new-hover.png')}')}
      ${styled} .farm-entry:not(:disabled):active{transform:translateY(1px)}
      ${styled} .farm-title-entry-label{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
      ${styled} .saved-world{grid-column:1/-1;margin:0;border:6px solid transparent;border-image:url('${asset('farm-panel.png')}') 20 fill stretch;text-decoration:none;font-size:12px}
      ${idle}.farm-title-art-error{flex-wrap:wrap;max-width:280px}
      ${idle}.farm-title-art-error .farm-title-error{display:block;flex-basis:100%;margin:0;font-size:11px;line-height:1.5}
      ${farming}{display:flex;flex-direction:column;align-items:center;gap:4px;width:213px;border:0;padding:0;background:none;top:78px}
      ${farming} .farm-title-logo{display:block;width:144px;height:auto;image-rendering:pixelated;pointer-events:none}
      ${farming} .farm-title-identity{display:none}
      @media(max-width:380px){.farm-title-shell{right:8px;max-width:calc(100vw - 16px)}}
    `;
    root.append(style);
    Promise.all([logo.decode(),...['farm-title-new.png','farm-title-new-hover.png'].map(name=>{const img=new Image();img.src=asset(name);return img.decode();})])
      .then(()=>badge.classList.add('farm-title-art-ready'))
      .catch(()=>{badge.classList.add('farm-title-art-error');error.textContent='原版标题素材加载失败，请重新加载扩展并刷新页面。';});
  }
  globalThis.BiliMashFarmTitle=Object.freeze({mount});
})();
