const ManifestPlayer = (() => {
  let isPlaying = false;
  let isPaused = false;
  let lines = [];
  let currentIndex = 0;
  let durationSec = 600;
  let remainingSec = 600;
  let countdownTimer = null;
  let pauseTimeout = null;
  let bgAudio = new Audio();
  bgAudio.loop = true;

  let options = {
    title: 'Manifest',
    repeatMode: 'all', // all | one | once
    rate: 0.95,
    voiceVolume: 1,
    pauseSec: 2,
    voiceURI: '',
    bgVolume: 0.3
  };

  let onUpdate = () => {};

  function setCallback(fn) { onUpdate = fn; }

  function loadVoices(selectEl) {
    if (!('speechSynthesis' in window) || !selectEl) return;
    const populate = () => {
      const voices = speechSynthesis.getVoices();
      selectEl.innerHTML = '<option value="">Mặc định của thiết bị</option>';
      voices.forEach((v) => {
        const opt = document.createElement('option');
        opt.value = v.voiceURI;
        opt.textContent = `${v.name} (${v.lang})`;
        selectEl.appendChild(opt);
      });
    };
    populate();
    speechSynthesis.onvoiceschanged = populate;
  }

  function setBackgroundAudio(src, vol) {
    bgAudio.src = src || '';
    bgAudio.volume = Math.min(1, Math.max(0, Number(vol) || 0.3));
  }

  function setBgVolume(vol) {
    options.bgVolume = vol;
    bgAudio.volume = vol;
  }

  function updateMediaSession(lineText) {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: options.title,
        artist: 'Lumi Manifest Studio',
        album: lineText.slice(0, 60)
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
      isPlaying,
      isPaused,
      currentIndex,
      currentLine: lines[currentIndex] || 'Sẵn sàng phát',
      remainingSec,
      durationSec,
      timeText: formatTime(remainingSec),
      progressPct: durationSec ? Math.min(100, ((durationSec - remainingSec) / durationSec) * 100) : 0,
      title: options.title
    });
  }

  function speakCurrent() {
    if (!isPlaying || isPaused || !lines.length) return;
    const text = lines[currentIndex];
    updateMediaSession(text);
    emit();

    if (!('speechSynthesis' in window)) {
      pauseTimeout = setTimeout(nextLine, (options.pauseSec + 3) * 1000);
      return;
    }

    try { speechSynthesis.cancel(); } catch {}
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = options.rate;
    utter.volume = options.voiceVolume;
    const voices = speechSynthesis.getVoices();
    const chosen = voices.find((v) => v.voiceURI === options.voiceURI);
    if (chosen) utter.voice = chosen;
    else utter.lang = 'vi-VN';

    utter.onend = () => {
      if (!isPlaying || isPaused) return;
      pauseTimeout = setTimeout(nextLine, options.pauseSec * 1000);
    };
    utter.onerror = () => {
      if (!isPlaying || isPaused) return;
      pauseTimeout = setTimeout(nextLine, 1200);
    };
    speechSynthesis.speak(utter);
  }

  function nextLine() {
    if (!isPlaying || isPaused) return;
    if (options.repeatMode === 'one') {
      speakCurrent();
      return;
    }
    if (currentIndex + 1 < lines.length) {
      currentIndex++;
      speakCurrent();
    } else if (options.repeatMode === 'all') {
      currentIndex = 0;
      speakCurrent();
    } else {
      stop();
    }
  }

  function start(newLines, opts = {}, startIndex = 0) {
    stop();
    lines = (newLines || []).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return false;
    options = Object.assign(options, opts);
    currentIndex = Math.min(startIndex, lines.length - 1);
    durationSec = Math.max(60, (Number(opts.durationMin) || 10) * 60);
    remainingSec = durationSec;
    isPlaying = true;
    isPaused = false;

    if (bgAudio.src) {
      bgAudio.volume = options.bgVolume;
      bgAudio.play().catch(() => {});
    }

    countdownTimer = setInterval(() => {
      if (!isPlaying || isPaused) return;
      remainingSec--;
      if (remainingSec <= 0) {
        stop();
      } else {
        emit();
      }
    }, 1000);

    speakCurrent();
    return true;
  }

  function pause() {
    if (!isPlaying || isPaused) return;
    isPaused = true;
    clearTimeout(pauseTimeout);
    try { speechSynthesis.cancel(); } catch {}
    bgAudio.pause();
    emit();
  }

  function resume() {
    if (!isPlaying || !isPaused) return;
    isPaused = false;
    if (bgAudio.src) bgAudio.play().catch(() => {});
    speakCurrent();
  }

  function stop() {
    isPlaying = false;
    isPaused = false;
    clearInterval(countdownTimer);
    clearTimeout(pauseTimeout);
    countdownTimer = null;
    pauseTimeout = null;
    try { speechSynthesis.cancel(); } catch {}
    bgAudio.pause();
    bgAudio.currentTime = 0;
    emit();
  }

  return { setCallback, loadVoices, setBackgroundAudio, setBgVolume, start, pause, resume, stop };
})();
