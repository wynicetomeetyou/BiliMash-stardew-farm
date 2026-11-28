/* Fixed loopback transport. Does not read/write any farm, keyword or inventory storage. */
(() => {
  'use strict';
  const BASE='http://127.0.0.1:17865',SCOPE='bilimash-local-ai',tasks=new Map();
  const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  function validPayload(message){
    if(typeof message.instruction!=='string'||!message.instruction.trim()||message.instruction.length>300||!Array.isArray(message.titles)||!message.titles.length||message.titles.length>30)throw Error('筛选描述或标题数量无效。');
    const ids=new Set();
    for(const item of message.titles){if(!item||Object.keys(item).sort().join(',')!=='id,title'||!Number.isInteger(item.id)||item.id<1||item.id>30||ids.has(item.id)||typeof item.title!=='string'||!item.title.trim()||item.title.length>180)throw Error('标题编号或长度无效。');ids.add(item.id);}
    return {instruction:message.instruction.trim(),titles:message.titles.map(({id,title})=>({id,title}))};
  }
  async function json(url,options={}){
    const response=await fetch(BASE+url,{...options,cache:'no-store',credentials:'omit',redirect:'error',signal:options.signal||AbortSignal.timeout(5000)});
    const text=await response.text();if(text.length>8192)throw Error('本地服务返回的结果过大，本次未标记。');
    let data;try{data=JSON.parse(text);}catch{throw Error('本地服务返回的格式无效，本次未标记。');}
    if(!response.ok)throw Error(data.error||'本地模型服务异常，本次未标记。');return data;
  }
  async function analyze(message,key){
    const payload=validPayload(message);
    if(tasks.has(key))throw Error('这项识别任务正在处理中。');
    const task={cancelled:false,jobId:null,controller:new AbortController()};tasks.set(key,task);
    const deadline=Date.now()+95000;
    try{
      const health=await json('/health');
      if(health.app!=='bilimash-local-ai'||health.offline!==true)throw Error('本机端口不是本地除草服务，请检查启动程序。');
      if(!Number.isInteger(health.classifier_version)||health.classifier_version<3)throw Error('本地AI服务需要更新：请先运行「停止星露谷本地AI.cmd」，再运行「启动星露谷本地AI.cmd」。');
      if(task.cancelled)throw Error('已取消识别。');
      const created=await json('/jobs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
      if(!/^[a-f0-9]{32}$/.test(created.job_id))throw Error('本地服务返回了无效任务。');task.jobId=created.job_id;
      while(Date.now()<deadline&&!task.cancelled){
        const result=await json('/jobs/'+task.jobId,{signal:AbortSignal.any([task.controller.signal,AbortSignal.timeout(5000)])});
        if(task.cancelled)throw Error('已取消识别。');
        if(result.status==='done'){
          const allowed=new Set(payload.titles.map(item=>item.id)),matches=result.matches;
          if(!Array.isArray(matches)||matches.length>allowed.size||new Set(matches).size!==matches.length||matches.some(id=>!Number.isInteger(id)||!allowed.has(id))||!Number.isFinite(result.elapsed_ms)||result.elapsed_ms<0)throw Error('模型返回了无效结果，本次未标记。');
          if(result.interpretation!==undefined&&(typeof result.interpretation!=='string'||result.interpretation.length>360)||result.uncertain_count!==undefined&&(!Number.isInteger(result.uncertain_count)||result.uncertain_count<0||result.uncertain_count>allowed.size-matches.length))throw Error('本地服务返回了无效的分类说明，本次未标记。');
          return {ok:true,matches,elapsed_ms:result.elapsed_ms,interpretation:result.interpretation||'',uncertain_count:result.uncertain_count||0};
        }
        if(result.status==='error')throw Error(result.error||'模型识别失败，本次未标记。');
        if(result.status==='cancelled')throw Error('已取消识别。');
        if(result.status!=='running')throw Error('本地服务任务状态无效。');
        await pause(750);
      }
      throw Error(task.cancelled?'已取消识别。':'本地识别超时，本次未标记。');
    }finally{
      if(task.jobId)void json('/jobs/'+task.jobId,{method:'DELETE'}).catch(()=>{});
      tasks.delete(key);
    }
  }
  chrome.runtime.onMessage.addListener((message,sender,respond)=>{
    if(message?.scope!==SCOPE)return;
    let url;try{url=new URL(sender.url);}catch{return;}
    if(sender.id!==chrome.runtime.id||!sender.tab||url.protocol!=='https:'||url.hostname!=='www.bilibili.com'||url.pathname!=='/')return;
    if(typeof message.requestId!=='string'||!/^[a-f0-9-]{36}$/.test(message.requestId)){respond({ok:false,error:'任务编号无效。'});return;}
    const key=sender.tab.id+':'+message.requestId;
    if(message.action==='cancel'){const task=tasks.get(key);if(task){task.cancelled=true;task.controller.abort();if(task.jobId)void json('/jobs/'+task.jobId,{method:'DELETE'}).catch(()=>{});}respond({ok:true});return;}
    if(message.action!=='analyze'){respond({ok:false,error:'未知的本地识别操作。'});return;}
    analyze(message,key).then(respond,error=>respond({ok:false,error:error.name==='AbortError'?'识别已取消，本次未标记。':error instanceof TypeError?'本地服务未连接。请先运行项目根目录的「启动星露谷本地AI.cmd」，然后重试。':error.message}));return true;
  });
})();
