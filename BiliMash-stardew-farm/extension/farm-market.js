/* Session produce and seed controls. Video ownership always stays in the native bag. */
(() => {
 'use strict';
 globalThis.BiliMashFarmMarket=Object.freeze({mount(panel,{asset,catalog,getState,getSeed,selectSeed,change,isBusy,message}){
  const entries=Object.values(catalog),body=panel.querySelector('.farm-more-body'),seedSlot=panel.querySelector('[data-farm-slot="1"]');
  const style=document.createElement('style');style.textContent=`
   .farm-market{margin-top:8px;border-top:1px solid #b98b50;padding-top:8px}.farm-market details{margin:6px 0}.farm-market summary{display:flex;align-items:center;gap:6px;cursor:pointer;font-size:14px;list-style:none}.farm-market summary img{width:28px;height:32px;object-fit:contain;image-rendering:pixelated}.farm-market-row{display:flex;align-items:center;gap:6px;margin:6px 0;font-size:12px;flex-wrap:wrap}.farm-market-row>img{width:28px;height:28px;image-rendering:pixelated}.farm-market-row>span{flex:1;min-width:130px}.farm-market button,.farm-seed-picker button{font:inherit;color:inherit;cursor:pointer;border:6px solid transparent;border-image:url('${asset('farm-panel.png')}') 20 fill stretch;background:none;padding:2px 5px}.farm-market button:disabled{opacity:.5;cursor:default}.farm-market-status{font-size:12px;min-height:18px}.farm-seed-picker{position:absolute;left:20px;bottom:calc(100% + 12px);width:min(360px,calc(100vw - 40px));box-sizing:border-box;z-index:6;border:10px solid transparent;border-image:url('${asset('farm-panel.png')}') 20 fill stretch;padding:6px;color:#4b2b17}.farm-seed-picker[hidden]{display:none}.farm-seed-picker>div{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}.farm-seed-picker button{display:grid;place-items:center;gap:2px;padding:4px 0;font-size:11px}.farm-seed-picker button[aria-pressed="true"]{outline:2px solid #914d19}.farm-seed-picker img{width:32px;height:32px;image-rendering:pixelated}.farm-seed-picker p{margin:6px 0 0;font-size:11px}.farm-seed-choice{position:absolute;right:3px;bottom:1px;font:10px/13px system-ui;color:#563210;pointer-events:none}.farm-bundle-prop{position:fixed;right:85px;bottom:6px;width:64px;height:128px;object-fit:contain;image-rendering:pixelated;pointer-events:none;z-index:1}@media(max-width:600px){.farm-bundle-prop{right:52px;width:40px;height:80px}.farm-seed-picker>div{grid-template-columns:repeat(3,1fr)}}`;
  panel.append(style);
  const picker=document.createElement('section');picker.className='farm-seed-picker';picker.hidden=true;picker.setAttribute('aria-label','选择作物种子');const options=document.createElement('div'),hint=document.createElement('p');hint.textContent='点种子切换；再点封面播种。';picker.append(options,hint);panel.append(picker);
  const quantity=document.createElement('span');quantity.className='farm-seed-choice';quantity.setAttribute('aria-hidden','true');seedSlot.append(quantity);seedSlot.setAttribute('aria-haspopup','true');
  const box=document.createElement('section');box.className='farm-market';body.append(box);
  const balance=document.createElement('strong');balance.className='farm-gold';box.append(balance);
  const status=document.createElement('p');status.className='farm-market-status';status.setAttribute('role','status');box.append(status);
  const sections={};
  function section(key,title,icon){const d=document.createElement('details');d.name='farm-activity-section';d.className='farm-'+key;const s=document.createElement('summary'),img=document.createElement('img');img.src=asset(icon);img.alt='';s.append(img,document.createTextNode(title));const rows=document.createElement('div');d.append(s,rows);box.append(d);sections[key]=rows;return rows;}
  section('seed-shop','种子商店','farm-parsnip-seeds.png');section('shipping','出货箱','farm-expansion-shipping-bin.png');section('bundle','春日收集包','farm-expansion-chest.png');
  const description=document.createElement('p');description.textContent='每种作物交一份，解锁本局稻草人装饰。';sections.bundle.append(description);
  let alive=true,signature='',pending=false,prop=null;
  const economy=()=>getState().economy||{gold:500,seeds:Object.fromEntries(entries.map(c=>[c.id,3])),shipping:{},earned:0,bundle:[],decoration:false};
  function button(label,action){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=action;return b;}
  async function transact(action,data){if(pending||isBusy())return;pending=true;signature='';refresh();try{const s=getState();const ok=await change(action,{revision:s.revision,...data});if(ok){status.textContent=action==='bundle'?'已提交，本局进度已更新。':action==='buy'?'种子已放入种子袋。':action==='ship'?'已投入，睡觉后结算。':'已从出货箱取回。';}}finally{pending=false;signature='';refresh();}}
  function refresh(){
   if(!alive)return;const state=getState(),e=economy(),locked=pending||isBusy(),sig=JSON.stringify([state.revision,getSeed(),locked,picker.hidden]);
   if(sig===signature)return;signature=sig;if(!state.economy)status.textContent='';quantity.textContent=String(e.seeds[getSeed()]||0);balance.textContent=`${e.gold}g`;balance.title=e.earned?`昨夜出货收入 ${e.earned}g`:'本局金币';
   options.replaceChildren();sections['seed-shop'].replaceChildren();sections.shipping.replaceChildren();sections.bundle.replaceChildren(description);
   for(const c of entries){
    const choose=button('',()=>{selectSeed(c.id);close();message(`已选择${c.seedName}，点击已翻土的视频封面播种。`);});choose.dataset.seedId=c.id;choose.setAttribute('aria-label',`选择${c.seedName}`);choose.setAttribute('aria-pressed',String(getSeed()===c.id));choose.disabled=locked;const img=document.createElement('img');img.src=asset(c.seedIcon);img.alt='';choose.append(img,document.createTextNode(`${c.name} ×${e.seeds[c.id]||0}`));options.append(choose);
    const row=document.createElement('div');row.className='farm-market-row';const icon=document.createElement('img');icon.src=asset(c.seedIcon);icon.alt='';const label=document.createElement('span');label.textContent=`${c.seedName} · ${c.seedPrice}g · 现有 ${e.seeds[c.id]||0}`;const buy=button('买 1 包',()=>transact('buy',{seedId:c.id,quantity:1}));buy.setAttribute('aria-label',`购买${c.seedName}`);buy.disabled=locked||e.gold<c.seedPrice;row.append(icon,label,buy);sections['seed-shop'].append(row);
    const shipping=document.createElement('div');shipping.className='farm-market-row';const item=document.createElement('img');item.src=asset(c.itemIcon);item.alt='';const counts=document.createElement('span');counts.textContent=`${c.name} · 持有 ${state.produce?.[c.type]||0} · 待出货 ${e.shipping[c.type]||0} · ${c.sellPrice}g/份`;
    const ship=button('放入 1',()=>transact('ship',{type:c.type,quantity:1})),take=button('取回 1',()=>transact('unship',{type:c.type,quantity:1}));ship.setAttribute('aria-label',`出货${c.name}`);take.setAttribute('aria-label',`取回${c.name}`);ship.disabled=locked||!(state.produce?.[c.type]>0);take.disabled=locked||!(e.shipping[c.type]>0);shipping.append(item,counts,ship,take);sections.shipping.append(shipping);
    const submitted=e.bundle.includes(c.type),bundle=document.createElement('div');bundle.className='farm-market-row';const bi=document.createElement('img');bi.src=asset(c.itemIcon);bi.alt='';const bl=document.createElement('span');bl.textContent=c.name;const submit=button(submitted?'已提交':'交 1 份',()=>transact('bundle',{type:c.type}));submit.setAttribute('aria-label',`提交${c.name}`);submit.disabled=locked||submitted||!(state.produce?.[c.type]>0);bundle.append(bi,bl,submit);sections.bundle.append(bundle);
   }
   const note=document.createElement('p');note.textContent='睡觉结算；卖作物不影响视频。';sections.shipping.append(note);
   if(e.decoration&&!prop){prop=document.createElement('img');prop.className='farm-bundle-prop';prop.src=asset('farm-expansion-scarecrow.png');prop.alt='春日收集包奖励：稻草人';panel.getRootNode().append(prop);}
   if(!e.decoration){prop?.remove();prop=null;}
  }
  // Hiding the picker must not rebuild another control during its pointerdown:
  // replacing the pressed shop/shipping button would swallow its later click.
  function close(){if(picker.hidden)return;picker.hidden=true;seedSlot.setAttribute('aria-expanded','false');signature='';}
  function toggle(){picker.hidden=!picker.hidden;seedSlot.setAttribute('aria-expanded',String(!picker.hidden));panel.querySelector('.farm-more').open=false;panel.querySelector('.farm-help').open=false;signature='';refresh();}
  const controller=new AbortController();panel.getRootNode().addEventListener('pointerdown',e=>{if(!e.composedPath().includes(picker)&&!e.composedPath().includes(seedSlot))close();},{signal:controller.signal});
  refresh();return {refresh,toggle,close,exit(){alive=false;controller.abort();prop?.remove();picker.remove();box.remove();quantity.remove();style.remove();}};
 }});
})();
