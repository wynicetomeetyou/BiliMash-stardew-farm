/* Read-only current-round viewing progress and available rain. */
(() => {
  const node=document.getElementById('rain-status'),scope='bilimash-rain-prototype';
  if(!node)return;
  let busy=false;
  async function refresh() {
    if(busy)return;busy=true;
    try {
      const saved=await chrome.runtime.sendMessage({scope,action:'get'});
      if(!saved?.ok)throw Error(saved?.error||'无法读取本局雨水记录');
      const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
      const state=tab?.id?await chrome.tabs.sendMessage(tab.id,{scope,action:'status'}).catch(()=>null):null;
      const count=Object.values(saved.state.videos).filter(row=>row.reward?.status==='pending').length;
      const row=state?.bvid?saved.state.videos[state.bvid]:null;
      node.textContent=state?.bvid
        ? `${state.bvid} · 本局累计 ${((row?.watchedMs||0)/1000).toFixed(1)} / 30 秒。${state.error||state.reason}。可用雨水：${count} 次。`
        : `从农场打开普通视频并播放30秒。可用雨水：${count} 次；返回原农场标签页点击降雨。`;
    }catch(error){node.textContent='观看养田：'+error.message;}
    finally{busy=false;}
  }
  void refresh();const timer=setInterval(refresh,1000);
  window.addEventListener('pagehide',()=>clearInterval(timer));
})();
