/* =====================================================
   LUMI SOUNDSCAPE – INTEGRATED AMBIENT & FREQUENCY ENGINE
===================================================== */
const LumiSoundscape = (() => {
  function makeCover(emoji, c1, c2, subtitle) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
      </defs>
      <rect width="160" height="160" rx="28" fill="url(#g)"/>
      <circle cx="132" cy="30" r="14" fill="rgba(255,255,255,0.45)"/>
      <text x="26" y="34" font-size="16" fill="rgba(255,255,255,0.85)">✦</text>
      <text x="80" y="92" font-size="52" text-anchor="middle">${emoji}</text>
      <text x="80" y="132" font-family="sans-serif" font-size="13" font-weight="600" fill="#6b3d52" text-anchor="middle">${subtitle}</text>
    </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  const LIBRARY = [
    { id: 'freq-432', name: '432 Hz', subtitle: 'Thư giãn & cân bằng', type: 'synth', freq: 432, cover: makeCover('🎀', '#ffd6e4', '#f1e3ff', '432 Hz'), badge: 'Web Audio' },
    { id: 'freq-520', name: '520 Hz', subtitle: 'Nhẹ nhàng & tĩnh tâm', type: 'synth', freq: 520, cover: makeCover('✨', '#ffe5ec', '#fff3c4', '520 Hz'), badge: 'Web Audio' },
    { id: 'freq-528', name: '528 Hz', subtitle: 'Yêu thương & chữa lành', type: 'synth', freq: 528, cover: makeCover('🌸', '#f4dcff', '#ffd6e4', '528 Hz'), badge: 'Web Audio' },
    { id: 'dreamy-piano', name: 'Dreamy Piano', subtitle: 'Piano mộng mơ', type: 'file', src: './assets/audio/dreamy-piano.mp3', cover: makeCover('🎹', '#ffe8f0', '#fff8f0', 'Piano'), badge: 'Offline MP3' },
    { id: 'celestial-ambient', name: 'Celestial Ambient', subtitle: 'Không gian tinh tú', type: 'file', src: './assets/audio/celestial-ambient.mp3', cover: makeCover('🌙', '#e6dbff', '#d4ecff', 'Ambient'), badge: 'Offline MP3' },
    { id: 'soft-lofi', name: 'Soft Lo-fi', subtitle: 'Nhịp dịu êm tập trung', type: 'file', src: './assets/audio/soft-lofi.mp3', cover: makeCover('🎧', '#ffe2cc', '#ffd6e4', 'Lo-fi'), badge: 'Offline MP3' },
    { id: 'rainy-night', name: 'Rainy Night', subtitle: 'Mưa đêm dịu nhẹ', type: 'file', src: './assets/audio/rainy-night.mp3', cover: makeCover('🌧️', '#d4ecff', '#e6dbff', 'Rain'), badge: 'Offline MP3' },
    { id: 'ocean-waves', name: 'Ocean Waves', subtitle: 'Sóng biển êm đềm', type: 'file', src: './assets/audio/ocean-waves.mp3', cover: makeCover('🌊', '#d4f1f9', '#d4ecff', 'Ocean'), badge: 'Offline MP3' },
    { id: 'forest-sounds', name: 'Forest Sounds', subtitle: 'Rừng xanh & tiếng chim', type: 'file', src: './assets/audio/forest-sounds.mp3', cover: makeCover('🌿', '#d5f2de', '#fff6d6', 'Forest'), badge: 'Offline MP3' },
    { id: 'cozy-meditation', name: 'Cozy Meditation', subtitle: 'Thiền định ấm áp', type: 'file', src: './assets/audio/cozy-meditation.mp3', cover: makeCover('🕯️', '#ffecdf', '#f9e8ff', 'Meditate'), badge: 'Offline MP3' }
  ];

  let audioCtx = null;
  let synthGain = null;
  let synthOsc1 = null;
  let synthOsc2 = null;

  const htmlAudio = new Audio();
  htmlAudio.loop = true;
  htmlAudio.preload = 'none';

  let customTrack = null; // { id:'custom', name, src, type:'file', cover }
  let currentTrack = null;
  let isPlaying = false;
  let isPaused = false;
  let isLoop = true;
  let volume = 0.25; // mặc định thấp, dịu tai
  let fadeTimer = null;

  let sleepTimerId = null;
  let sleepRemainingSec = 0;
  let sleepTotalSec = 0;

  let onUpdate = () => {};
  let onError = () => {};

  function setCallbacks({ update, error }) {
    if (update) onUpdate = update;
    if (error) onError = error;
  }

  function ensureAudioCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function stopSynthImmediate() {
    try { if (synthOsc1) { synthOsc1.stop(); synthOsc1.disconnect(); } } catch {}
    try { if (synthOsc2) { synthOsc2.stop(); synthOsc2.disconnect(); } } catch {}
    try { if (synthGain) { synthGain.disconnect(); } } catch {}
    synthOsc1 = null;
    synthOsc2 = null;
    synthGain = null;
  }

  function startSynth(freq, targetVol) {
    stopSynthImmediate();
    const ctx = ensureAudioCtx();
    if (!ctx) return onError('Trình duyệt không hỗ trợ Web Audio API.');

    const now = ctx.currentTime;
    synthGain = ctx.createGain();
    synthGain.gain.setValueAtTime(0.0001, now);

    // Sóng sin chính + sóng hài rất nhẹ để âm thanh ấm, không chói tai
    synthOsc1 = ctx.createOscillator();
    synthOsc1.type = 'sine';
    synthOsc1.frequency.setValueAtTime(freq, now);

    synthOsc2 = ctx.createOscillator();
    synthOsc2.type = 'triangle';
    synthOsc2.frequency.setValueAtTime(freq / 2, now);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.08, now);

    synthOsc1.connect(synthGain);
    synthOsc2.connect(subGain);
    subGain.connect(synthGain);
    synthGain.connect(ctx.destination);

    synthOsc1.start(now);
    synthOsc2.start(now);

    // Fade in nhẹ nhàng trong 1.8 giây
    synthGain.gain.exponentialRampToValueAtTime(Math.max(0.001, targetVol * 0.22), now + 1.8);
  }

  function fadeHtmlAudioTo(targetVol, durationMs = 900, onDone) {
    clearInterval(fadeTimer);
    const startVol = htmlAudio.volume;
    const steps = 18;
    const stepMs = Math.max(20, durationMs / steps);
    let i = 0;
    fadeTimer = setInterval(() => {
      i++;
      const t = i / steps;
      htmlAudio.volume = Math.min(1, Math.max(0, startVol + (targetVol - startVol) * t));
      if (i >= steps) {
        clearInterval(fadeTimer);
        if (onDone) onDone();
      }
    }, stepMs);
  }

  function updateMediaSession() {
    if (!('mediaSession' in navigator) || !currentTrack) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.name,
        artist: 'Lumi Soundscape',
        album: 'My 2027 Manifest Studio',
        artwork: [{ src: currentTrack.cover, sizes: '160x160', type: 'image/svg+xml' }]
      });
      navigator.mediaSession.setActionHandler('play', () => resume());
      navigator.mediaSession.setActionHandler('pause', () => pause());
      navigator.mediaSession.setActionHandler('stop', () => stop());
    } catch {}
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function emit() {
    onUpdate({
      track: currentTrack,
      isPlaying,
      isPaused,
      isLoop,
      volume,
      sleepRemainingSec,
      sleepTimeText: sleepRemainingSec > 0 ? formatTime(sleepRemainingSec) : ''
    });
  }

  function getTrackById(id) {
    if (customTrack && id === 'custom') return customTrack;
    return LIBRARY.find((t) => t.id === id) || null;
  }

  function setCustomTrack(name, objectUrl) {
    customTrack = {
      id: 'custom',
      name: name || 'Nhạc cá nhân',
      subtitle: 'Tệp từ thiết bị',
      type: 'file',
      src: objectUrl,
      cover: makeCover('🎵', '#ffd6e4', '#e6dbff', 'My Audio'),
      badge: 'Cá nhân'
    };
    return customTrack;
  }

  async function play(trackIdOrObj) {
    const track = typeof trackIdOrObj === 'string' ? getTrackById(trackIdOrObj) : trackIdOrObj;
    if (!track) return;

    // Dừng nguồn cũ êm ái trước khi chuyển
    stopSynthImmediate();
    clearInterval(fadeTimer);
    htmlAudio.pause();

    currentTrack = track;
    isPlaying = true;
    isPaused = false;
    htmlAudio.loop = isLoop;

    if (track.type === 'synth') {
      startSynth(track.freq, volume);
      updateMediaSession();
      emit();
    } else {
      htmlAudio.src = track.src;
      htmlAudio.volume = 0;
      try {
        await htmlAudio.play();
        fadeHtmlAudioTo(volume, 1200);
        updateMediaSession();
        emit();
      } catch (err) {
        isPlaying = false;
        isPaused = false;
        emit();
        onError(`Chưa tìm thấy file âm thanh cho "${track.name}". Hãy thêm file vào ${track.src} hoặc chọn tần số 432/520/528 Hz.`);
      }
    }
  }

  function pause() {
    if (!isPlaying || isPaused) return;
    isPaused = true;
    if (currentTrack && currentTrack.type === 'synth') {
      if (audioCtx && synthGain) {
        const now = audioCtx.currentTime;
        synthGain.gain.cancelScheduledValues(now);
        synthGain.gain.setValueAtTime(Math.max(0.001, synthGain.gain.value), now);
        synthGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
        setTimeout(() => { if (isPaused) stopSynthImmediate(); }, 480);
      } else {
        stopSynthImmediate();
      }
    } else {
      fadeHtmlAudioTo(0, 450, () => { if (isPaused) htmlAudio.pause(); });
    }
    emit();
  }

  function resume() {
    if (!currentTrack) return;
    if (!isPlaying) return play(currentTrack);
    if (!isPaused) return;
    isPaused = false;
    if (currentTrack.type === 'synth') {
      startSynth(currentTrack.freq, volume);
    } else {
      htmlAudio.play().then(() => fadeHtmlAudioTo(volume, 800)).catch(() => {});
    }
    emit();
  }

  function stop() {
    clearSleepTimer();
    isPlaying = false;
    isPaused = false;
    clearInterval(fadeTimer);
    if (audioCtx && synthGain) {
      try {
        const now = audioCtx.currentTime;
        synthGain.gain.cancelScheduledValues(now);
        synthGain.gain.setValueAtTime(Math.max(0.001, synthGain.gain.value), now);
        synthGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
      } catch {}
      setTimeout(stopSynthImmediate, 520);
    } else {
      stopSynthImmediate();
    }
    fadeHtmlAudioTo(0, 500, () => {
      htmlAudio.pause();
      htmlAudio.currentTime = 0;
    });
    emit();
  }

  function setVolume(vol) {
    volume = Math.min(1, Math.max(0, Number(vol) || 0));
    if (isPlaying && !isPaused) {
      if (currentTrack && currentTrack.type === 'synth' && audioCtx && synthGain) {
        const now = audioCtx.currentTime;
        synthGain.gain.setTargetAtTime(Math.max(0.0001, volume * 0.22), now, 0.1);
      } else {
        htmlAudio.volume = volume;
      }
    }
    emit();
  }

  function setLoop(val) {
    isLoop = !!val;
    htmlAudio.loop = isLoop;
    emit();
  }

  function clearSleepTimer() {
    clearInterval(sleepTimerId);
    sleepTimerId = null;
    sleepRemainingSec = 0;
    sleepTotalSec = 0;
  }

  function setSleepTimer(minutes) {
    clearSleepTimer();
    const min = Number(minutes) || 0;
    if (min <= 0) { emit(); return; }
    sleepTotalSec = min * 60;
    sleepRemainingSec = sleepTotalSec;
    sleepTimerId = setInterval(() => {
      if (!isPlaying || isPaused) return;
      sleepRemainingSec--;
      if (sleepRemainingSec <= 0) {
        stop();
      } else {
        emit();
      }
    }, 1000);
    emit();
  }

  htmlAudio.addEventListener('ended', () => {
    if (!isLoop) {
      isPlaying = false;
      isPaused = false;
      emit();
    }
  });

  return {
    LIBRARY,
    setCallbacks,
    getTrackById,
    setCustomTrack,
    play,
    pause,
    resume,
    stop,
    setVolume,
    setLoop,
    setSleepTimer,
    getState: () => ({ currentTrack, isPlaying, isPaused, isLoop, volume, sleepRemainingSec })
  };
})();
