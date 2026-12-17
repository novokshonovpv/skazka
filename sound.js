'use strict';

const questAudio = (() => {
  const preference = 'ded-moroz-sound';
  const base = 'assets/audio/';
  const effects = ['tap','star','correct'];
  let enabled = true;
  try { enabled = localStorage.getItem(preference)!=='off'; } catch { /* Optional preference. */ }

  const effect = new Audio();
  const ring = document.querySelector('#incoming-call');
  const audio = new Audio();
  let voice = audio;
  const songClip = 'final-song';
  let narrationClip = null;
  let narrationVideo = null;
  let songVideo = null;
  let activeClip = null;
  let playing = false;
  let playAttempt = 0;
  let effectName = '';

  function updateControls() {
    const mute=document.querySelector('[data-action="sound"]');
    mute.textContent=enabled ? 'Звук включён' : 'Звук выключен';
    mute.setAttribute('aria-pressed',String(enabled));
    const replay=document.querySelector('[data-action="narration"]');
    const call=replay?.closest('.ded-call');
    const narrating=playing && activeClip===narrationClip;
    if(call) {
      const connected=call.dataset.callState==='connected';
      const state=narrating ? 'connected' : connected ? 'ended' : call.dataset.callState;
      if(state!==call.dataset.callState) {
        call.dataset.callState=state;
        call.querySelector('.call-status').textContent=state==='connected' ? 'На связи' : 'Звонок завершён';
        replay.querySelector('.call-label').textContent=state==='connected' ? 'Завершить звонок' : 'Позвонить ещё раз';
      }
    } else if(replay) {
      replay.textContent=narrating ? 'Остановить озвучку' : 'Послушать Деда Мороза';
    }
    const songButton=document.querySelector('[data-action="song"]');
    if(songButton) {
      const songPlaying=playing && activeClip===songClip;
      if(songVideo) songButton.textContent=songPlaying ? 'Остановить клип' : 'Смотреть клип';
      else songButton.textContent=songPlaying ? 'Остановить песенку' : 'Послушать песенку';
    }
  }

  function stopVoice() {
    playAttempt++;
    voice.pause();
    if(voice.readyState) voice.currentTime=0;
    playing=false;
    updateControls();
  }

  function stopRing() {
    ring.pause();
    if(ring.readyState) ring.currentTime=0;
  }

  function playRing() {
    if(!enabled) return;
    effect.pause();
    stopRing();
    ring.play().catch(()=>{});
  }

  function playVoice(clip) {
    if(!enabled || !clip) return;
    stopRing();
    if(clip!==activeClip) {
      stopVoice();
      activeClip=clip;
      const video=clip===songClip ? songVideo : narrationVideo;
      voice=video ?? audio;
      if(voice===audio) voice.src=base+clip+(clip===songClip ? '.mp3?v=2' : '.mp3?v=4');
    }
    if(voice.readyState) voice.currentTime=0;
    const attempt=++playAttempt;
    playing=true;
    updateControls();
    voice.play().catch(error=>{
      if(attempt!==playAttempt) return;
      if(voice!==audio && (voice.error || error.name==='NotSupportedError')) {
        stopVoice();
        if(clip===songClip) songVideo=null;
        else narrationVideo=null;
        activeClip=null;
        playVoice(clip);
        return;
      }
      playing=false;
      updateControls();
    });
  }

  function endVoice(event) {
    if(event.currentTarget!==voice) return;
    playing=false;
    updateControls();
  }

  audio.addEventListener('ended',endVoice);

  function playEffect(name) {
    if(!enabled || !effects.includes(name)) return;
    if(effectName!==name) {
      effect.src=base+name+'.wav';
      effectName=name;
    } else if(effect.readyState) effect.currentTime=0;
    effect.play().catch(()=>{});
  }

  function setEnabled(value) {
    enabled=value;
    try { localStorage.setItem(preference,enabled ? 'on' : 'off'); } catch { /* Optional preference. */ }
    if(!enabled) {
      stopRing();
      effect.pause();
      if(effect.readyState) effect.currentTime=0;
      stopVoice();
    }
    updateControls();
  }

  function toggleClip(clip) {
    if(playing && activeClip===clip) {
      stopVoice();
      playEffect('tap');
      return;
    }
    if(!enabled) setEnabled(true);
    playEffect('tap');
    playVoice(clip);
  }

  return {
    playEffect,
    show(clip,autoplay,video,finaleVideo) {
      stopRing();
      stopVoice();
      voice=audio;
      activeClip=null;
      narrationClip=clip;
      narrationVideo=video;
      songVideo=finaleVideo;
      video?.addEventListener('ended',endVoice);
      songVideo?.addEventListener('ended',endVoice);
      updateControls();
      if(autoplay && video) playRing();
      else if(autoplay) playVoice(narrationClip);
    },
    toggle() {
      setEnabled(!enabled);
      if(enabled && document.querySelector('.ded-call[data-call-state="incoming"]')) {
        playRing();
      } else if(enabled) {
        playEffect('tap');
        playVoice(narrationClip);
      }
    },
    replay() { toggleClip(narrationClip); },
    song() { toggleClip(songClip); },
  };
})();
