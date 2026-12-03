/* JC/A Studio — browser-native read-aloud for build journal articles. */
(function () {
  'use strict';
  const root = document.querySelector('[data-read-aloud]');
  if (!root) return;
  const play = root.querySelector('[data-read-play]');
  const pause = root.querySelector('[data-read-pause]');
  const stop = root.querySelector('[data-read-stop]');
  const status = root.querySelector('[data-read-status]');
  const synth = window.speechSynthesis;
  const Speech = window.SpeechSynthesisUtterance;
  if (!play || !pause || !stop || !status) return;
  if (!synth || !Speech) {
    play.disabled = true;
    status.textContent = 'Audio unavailable in this browser. Try your device’s Read Aloud feature.';
    return;
  }
  let parts = [], index = 0, active = false, paused = false, serial = 0, current = null;
  function display(message) {
    play.disabled = active && !paused;
    play.textContent = paused ? '▶ Resume' : '▶ Listen to this article';
    play.setAttribute('aria-label', paused ? 'Resume article narration' : 'Play article aloud');
    pause.disabled = !active || paused;
    stop.disabled = !active;
    status.textContent = message || (paused ? 'Paused' : active ? 'Playing article' : 'Uses your device’s voice');
  }
  function reset(message) { parts=[]; index=0; active=false; paused=false; current=null; display(message); }
  function cancel(message) { serial++; synth.cancel(); reset(message); }
  function textParts() {
    const title = document.querySelector('main h1');
    const container = document.querySelector(root.dataset.readAloud);
    const chunks = [];
    const source = [];
    if (title) source.push(title.textContent.trim());
    if (container) container.querySelectorAll('h2,h3,p,blockquote,li').forEach(el => {
      if (el.closest('.story-end,.journal-end,.story-receipts,.story-fineprint,.release-fineprint,.bot-install,.bot-gallery,.rl-feedback,.article-listen,.shot-section,.bot-gallery,.story-close,.rl-credits')) return;
      if (el.querySelector('h2,h3,p,blockquote,li')) return;
      const t=el.textContent.replace(/\s+/g,' ').trim();
      if(t) source.push(t);
    });
    source.forEach(t => {
      while(t.length>180) {
        let cut=t.lastIndexOf(' ',180); if(cut<70) cut=180;
        chunks.push(t.slice(0,cut).trim()); t=t.slice(cut).trim();
      }
      if(t)chunks.push(t);
    });
    return chunks;
  }
  function next(id) {
    if(id!==serial || !active || paused) return;
    if(index>=parts.length) {reset('Finished listening'); return;}
    current = new Speech(parts[index++]);
    current.lang='en-US'; current.rate=1;
    current.onstart=()=>{if(id===serial)display('Playing article');};
    current.onend=()=>{if(id===serial){current=null;next(id);}};
    current.onerror=(event)=>{if(id!==serial)return;if(event.error==='canceled'||event.error==='interrupted')return;cancel('Audio stopped. Try another browser.');};
    try { synth.speak(current); } catch(e) {cancel('Unable to start audio on this device.');}
  }
  play.addEventListener('click', () => {
    if(paused){try{synth.resume();paused=false;display('Playing article');}catch(e){cancel('Could not resume audio.');}return;}
    if(active)return;
    parts=textParts(); index=0;
    if(!parts.length){display('No article text found.');return;}
    serial++;active=true;paused=false;display('Starting audio…');next(serial);
  });
  pause.addEventListener('click',()=>{if(!active||paused)return;try{synth.pause();paused=true;display('Paused');}catch(e){cancel('Could not pause audio.');}});
  stop.addEventListener('click',()=>cancel('Stopped'));
  window.addEventListener('pagehide',()=>{if(active)cancel();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active&&!paused){try{synth.pause();paused=true;display('Paused');}catch(e){}}});
  display();
})();