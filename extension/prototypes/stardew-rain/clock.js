/* Pure conservative playback sampler. No DOM, storage or farm mutations. */
(() => {
  'use strict';
  function videoId(value) {
    try {
      const u = new URL(value);
      return u.origin === 'https://www.bilibili.com' ? /^\/video\/(BV[0-9A-Za-z]{10})\/?$/.exec(u.pathname)?.[1] || null : null;
    } catch { return null; }
  }
  function create() {
    let last = null;
    function sample(s) {
      if (!s.playing || s.paused || s.seeking || s.ended || s.ready < 3 ||
          ![s.now,s.time,s.rate].every(Number.isFinite) || s.rate <= 0 || s.rate > 16) {
        last = null; return 0;
      }
      const prev = last; last = {...s};
      if (!prev || prev.identity !== s.identity || prev.rate !== s.rate) return 0;
      const wall = s.now - prev.now, media = (s.time - prev.time) * 1000;
      if (wall <= 0 || wall > 1500 || media <= 0 || media > wall * s.rate + 200) return 0;
      // Advancement is evidence of playback, never the timer itself. Neither
      // a seek nor 2x playback can award a large chunk of video timeline time.
      return Math.min(wall, media / s.rate);
    }
    return {sample, reset:() => { last = null; }};
  }
  globalThis.BiliMashRainClock = Object.freeze({create,videoId});
})();
