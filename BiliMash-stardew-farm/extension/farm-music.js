/* Original local MainTheme; independent from transient tool sound effects. */
(() => {
  'use strict';
  if (globalThis.BiliMashFarmMusic) return;
  function create({root,asset}) {
    const key = 'bilimash.audio.v1';
    let active = false, enabled = true, audio = null, button = null, pending = false;
    let blocked = false, failed = false, settingsFailed = false;
    const audibleVideo = () => [...document.querySelectorAll('video')].some(v => !v.paused && !v.ended && !v.muted && v.volume > 0);
    const wanted = () => active && enabled && !settingsFailed && !document.hidden && !audibleVideo();
    function render() {
      if (!button) return;
      button.setAttribute('aria-pressed',String(enabled));
      button.textContent = settingsFailed ? '音乐设置失败，点击重试' : !enabled ? '音乐：关' : failed ? '音乐加载失败，点击重试' : blocked ? '点击播放音乐' : '音乐：开';
      button.title = '原版 MainTheme · 独立于工具音效；切走标签页或视频有声播放时暂停';
    }
    function sync() {
      render();
      if (!wanted()) { audio?.pause(); return; }
      if (pending || blocked || failed || (audio && !audio.paused)) return;
      if (!audio) {
        audio = document.createElement('audio'); audio.className = 'farm-bgm';
        audio.hidden = true; audio.preload = 'none'; audio.loop = true; audio.volume = .22;
        audio.src = asset('farm-music-main-theme.ogg');
        audio.addEventListener('error',() => { failed = true; render(); });
        root.append(audio);
      }
      pending = true;
      audio.play().then(() => {
        blocked = false;
        if (!wanted()) audio.pause();
      }).catch(error => {
        if (error.name === 'AbortError') return;
        if (error.name === 'NotAllowedError') blocked = true;
        else failed = true;
      }).finally(() => { pending = false; sync(); });
    }
    const ready = chrome.storage.local.get(key).then(data => {
      enabled = data[key]?.music !== false;
    }).catch(() => { settingsFailed = true; }).then(render);
    chrome.storage.onChanged.addListener((changes,area) => {
      if (area !== 'local' || !changes[key]) return;
      enabled = changes[key].newValue?.music !== false; settingsFailed = false; sync();
    });
    document.addEventListener('visibilitychange',sync);
    for (const event of ['play','playing','pause','ended','volumechange','emptied'])
      document.addEventListener(event,e => { if (e.target instanceof HTMLVideoElement) sync(); },true);
    function exit() {
      active = false; audio?.pause();
      if (audio) audio.currentTime = 0;
    }
    window.addEventListener('pagehide',exit);
    function control() {
      button = document.createElement('button'); button.type = 'button'; button.className = 'farm-music-toggle';
      button.setAttribute('aria-label','背景音乐');
      button.onclick = () => {
        if (enabled && (blocked || failed || settingsFailed)) {
          blocked = false; settingsFailed = false;
          if (failed) { failed = false; audio?.load(); }
        } else enabled = !enabled;
        sync();
        chrome.storage.local.set({[key]:{version:1,music:enabled}}).catch(() => { settingsFailed = true; sync(); });
      };
      render(); return button;
    }
    return Object.freeze({ready,control,enter:() => { active = true; sync(); },exit});
  }
  globalThis.BiliMashFarmMusic = Object.freeze({create});
})();
