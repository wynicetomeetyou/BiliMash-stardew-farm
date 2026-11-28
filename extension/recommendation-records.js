/* Stable recommendation identities, shared by the worker and DOM adapter. */
(() => {
  'use strict';
  function canonical(value){
    try{
      const u=new URL(value,'https://www.bilibili.com/');
      if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.port)return null;
      if(!/(^|\.)bilibili\.com$/.test(u.hostname)&&!['www.biligame.com','biligame.com'].includes(u.hostname))return null;
      if(u.pathname==='/'||u.pathname.length>1000)return null;
      u.protocol='https:';if(u.hostname==='bilibili.com')u.hostname='www.bilibili.com';
      u.search='';u.hash='';u.pathname=u.pathname.replace(/\/$/,'');return u.href;
    }catch{return null;}
  }
  const identity=(url,title)=>'recommendation:'+url+'#'+encodeURIComponent(title);
  function validate(value){
    if(!value||Object.keys(value).sort().join(',')!=='key,title,url'||typeof value.title!=='string'||!value.title.trim()||value.title.length>180||canonical(value.url)!==value.url||value.key!==identity(value.url,value.title))throw Error('推荐卡片身份无效，未改变原卡片');
    return {key:value.key,title:value.title,url:value.url};
  }
  const bvid=value=>/^https:\/\/www\.bilibili\.com\/video\/(BV[0-9A-Za-z]{10})$/.exec(value)?.[1]||null;
  globalThis.BiliMashRecommendationRecords=Object.freeze({canonical,identity,validate,bvid});
})();
