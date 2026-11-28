/* Farm menu views of the existing plots and native video inventory. */
(() => {
  'use strict';
  globalThis.BiliMashFarmVideos=Object.freeze({mount(parent,{asset,getState,getItems,getSelected,select,getCatalog=()=>({})}){
    const box=document.createElement('section');box.className='farm-videos';
    const style=document.createElement('style');style.textContent=`
      .farm-videos{border-top:1px solid #b98b50;padding-top:8px;margin-top:8px}
      .farm-videos h3{display:flex;gap:6px;align-items:center}.farm-videos h3 img{width:20px;height:20px;image-rendering:pixelated}
      .farm-plot-list{display:grid;gap:4px;margin:6px 0 10px}.farm-plot-choice{display:flex;align-items:center;justify-content:space-between;gap:8px;border:1px solid #b98b50;background:transparent;padding:5px 7px;color:inherit;text-align:left;font:12px/1.5 inherit;cursor:pointer}
      .farm-plot-choice[aria-pressed="true"]{border-color:#78431d;background:#f5d699}.farm-plot-choice span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.farm-plot-choice small{flex:none}
      .farm-watchlist-next{display:inline-block;margin:4px 0 6px;padding:4px 8px;border:1px solid #b98b50;color:inherit;font-size:12px}.farm-watchlist-next[aria-disabled="true"]{opacity:.6;text-decoration:none}
      .farm-watchlist-rows{display:grid;gap:5px;max-height:180px;overflow:auto}.farm-watchlist-row{display:flex;align-items:center;gap:8px;padding:4px 0;border-top:1px solid #d3aa6b}
      .farm-watchlist-row img{width:64px;height:36px;object-fit:cover}.farm-watchlist-row a{color:inherit;font-size:12px;overflow-wrap:anywhere;flex:1;min-width:0}.farm-watchlist-opened{font-size:11px;white-space:nowrap}
    `;parent.append(style,box);
    const opened=new Set();let signature='',timer=null,active=true;
    const safeVideo=item=>{try{const u=new URL(item?.url);return u.protocol==='https:'&&u.hostname==='www.bilibili.com'&&!u.port&&!u.username&&!u.password&&/^\/video\/BV[0-9A-Za-z]{10}\/?$/.test(u.pathname);}catch{return false;}};
    const remember=id=>{opened.add(id);clearTimeout(timer);timer=setTimeout(refresh,0);};
    function link(item,label){const a=document.createElement('a');a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=label;a.addEventListener('click',()=>remember(item.id));a.addEventListener('auxclick',event=>{if(event.button===1)remember(item.id);});return a;}
    function refresh(){
      if(!active)return;
      const state=getState(),fields=[state.field,...(state.extraFields||[])].filter(Boolean),inventory=new Map(getItems().map(item=>[item.id,item]));
      const items=(state.harvested||[]).map(id=>inventory.get(id)).filter(item=>item?.kind==='video'&&safeVideo(item));
      for(const id of opened)if(!items.some(item=>item.id===id))opened.delete(id);
      const nextSignature=JSON.stringify([fields,getSelected(),items.map(i=>[i.id,i.title,i.url,i.cover]),[...opened]]);if(nextSignature===signature)return;signature=nextSignature;
      box.replaceChildren();const heading=document.createElement('h3');heading.textContent=`本局田地 · ${fields.length}/3`;box.append(heading);
      const plots=document.createElement('div');plots.className='farm-plot-list';plots.setAttribute('aria-label','选择田地');
      for(const [index,field]of fields.entries()){
        const button=document.createElement('button');button.type='button';button.className='farm-plot-choice';button.dataset.bvid=field.bvid;button.setAttribute('aria-pressed',String(field.bvid===getSelected()));
        const name=document.createElement('span'),status=document.createElement('small'),crop=getCatalog()[field.crop?.seedId];name.textContent=`${index+1}. ${field.title}`;status.textContent=field.crop?.mature?`${crop?.name||''}可收获`:!field.crop?'待播种':`${crop?.name||''} ${field.crop.growthDays}/${crop?.totalDays||4} · ${field.watered?'已浇水':'未浇水'}`;
        button.title=field.title;button.append(name,status);button.onclick=()=>{select(field.bvid);refresh();box.querySelector(`[data-bvid="${field.bvid}"]`)?.focus({preventScroll:true});};plots.append(button);
      }
      box.append(plots);if(fields.length){const hint=document.createElement('p');hint.textContent='点选可定位；撤销锄地仅影响所选地块。';box.append(hint);}
      const list=document.createElement('section');list.className='farm-watchlist';list.setAttribute('aria-label','本局待看清单');const title=document.createElement('h3'),icon=document.createElement('img');icon.src=asset('farm-parsnip.png');icon.alt='';title.append(icon,document.createTextNode(`本局待看 · ${items.length}`));list.append(title);
      const next=items.find(item=>!opened.has(item.id)),nextLink=next?link(next,'打开下一条'):document.createElement('a');nextLink.className='farm-watchlist-next';nextLink.setAttribute('aria-disabled',String(!next));if(!next)nextLink.textContent=items.length?'本局视频都已打开':'收获视频后加入清单';list.append(nextLink);
      const rows=document.createElement('div');rows.className='farm-watchlist-rows';
      for(const item of items){const row=document.createElement('div');row.className='farm-watchlist-row';const cover=document.createElement('img');cover.src=item.cover;cover.alt='';row.append(cover,link(item,item.title||'打开原视频'));if(opened.has(item.id)){const flag=document.createElement('small');flag.className='farm-watchlist-opened';flag.textContent='已打开';row.append(flag);}rows.append(row);}
      list.append(rows);box.append(list);
    }
    refresh();return {refresh,exit(){active=false;clearTimeout(timer);opened.clear();box.remove();style.remove();}};
  }});
})();
