(async function initLumi() {
  let state = await LumiDB.loadAppState(DEFAULT_STATE);
  let saveTimer = null;
  let isEditMode = false;
  let photoTarget = null;
  let goalTarget = null;
  let filterFavOnly = false;
  let selectedTopics = new Set(['bản thân']);

  const $ = (id) => document.getElementById(id);

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, (m) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  }
  function isSafeUrl(url) {
    if (!url) return false;
    if (url.startsWith('data:image/')) return true;
    try {
      const u = new URL(url);
      return u.protocol === 'https:' || u.protocol === 'http:';
    } catch { return false; }
  }
  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(window.__lumiToast);
    window.__lumiToast = setTimeout(() => el.classList.remove('show'), 2200);
  }
  function scheduleSave(immediate = false) {
    $('saveStatus').textContent = 'Đang lưu...';
    clearTimeout(saveTimer);
    const run = async () => {
      try {
        await LumiDB.saveAppState(state);
        $('saveStatus').textContent = 'Đã lưu';
      } catch (e) {
        console.error(e);
        $('saveStatus').textContent = 'Lưu thất bại';
        showToast('Bộ nhớ đầy hoặc lỗi lưu trữ!');
      }
    };
    if (immediate) run(); else saveTimer = setTimeout(run, 350);
  }

  function applyAppearance() {
    document.body.setAttribute('data-theme', state.theme || 'pink');
    if (state.customColor) {
      document.documentElement.style.setProperty('--accent-main', state.customColor);
    }
    const font = state.scriptFont || 'Dancing Script';
    document.documentElement.style.setProperty('--font-script', `'${font}', 'Segoe Print', cursive`);
    $('scriptFontSelect').value = font;
    $('metaThemeColor').content = THEME_COLORS[state.theme] || '#ffd6e4';
    document.querySelectorAll('.swatch-btn').forEach((b) => b.classList.toggle('active', b.dataset.theme === state.theme));
    document.body.classList.toggle('reduce-motion', !!state.reduceMotion);
    $('btnToggleMotion').classList.toggle('active', !state.reduceMotion);
  }

  function getActiveBoard() {
    let b = state.boards.find((x) => x.id === state.activeBoardId && !x.archived);
    if (!b) b = state.boards.find((x) => !x.archived) || state.boards[0];
    state.activeBoardId = b.id;
    return b;
  }
  function getActiveManifest() {
    let m = state.manifests.find((x) => x.id === state.activeManifestId);
    if (!m && state.manifests.length) m = state.manifests[0];
    if (m) state.activeManifestId = m.id;
    return m;
  }

  // Confetti
  const confettiCanvas = $('confetti-canvas');
  const ctx = confettiCanvas.getContext('2d');
  let confettiPieces = [], confettiRunning = false;
  function launchConfetti() {
    if (state.reduceMotion) return;
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
    const colors = ['#f9a8d4', '#fbcfe8', '#ddd6fe', '#fde68a', '#bbf7d0'];
    for (let i = 0; i < 32; i++) {
      confettiPieces.push({ x: Math.random() * confettiCanvas.width, y: -10, r: Math.random() * 5 + 3, dx: (Math.random() - 0.5) * 4, dy: Math.random() * 3 + 2, color: colors[i % colors.length], life: 95 });
    }
    if (!confettiRunning) {
      confettiRunning = true;
      (function tick() {
        ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
        confettiPieces.forEach((p) => { p.x += p.dx; p.y += p.dy; p.life--; ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, p.r * 2, p.r); });
        confettiPieces = confettiPieces.filter((p) => p.life > 0 && p.y < confettiCanvas.height + 20);
        if (confettiPieces.length) requestAnimationFrame(tick); else { confettiRunning = false; ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height); }
      })();
    }
  }

  // Navigation
  document.querySelectorAll('.nav-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
      btn.classList.add('active');
      $(btn.dataset.screen).classList.add('active');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  // Countdown
  function updateCountdown() {
    const now = new Date(), start = new Date(2027, 0, 1), end = new Date(2027, 11, 31, 23, 59, 59);
    const label = $('countdownLabel'), grid = $('countdownDisplay');
    if (now < start) {
      const diff = start - now;
      const d = Math.floor(diff / 86400000), h = Math.floor((diff % 86400000) / 3600000), m = Math.floor((diff % 3600000) / 60000), s = Math.floor((diff % 60000) / 1000);
      label.textContent = '⏳ Đếm ngược đến 01/01/2027';
      grid.innerHTML = `<div class="time-box"><span>${d}</span><small>Ngày</small></div><div class="time-box"><span>${String(h).padStart(2,'0')}</span><small>Giờ</small></div><div class="time-box"><span>${String(m).padStart(2,'0')}</span><small>Phút</small></div><div class="time-box"><span>${String(s).padStart(2,'0')}</span><small>Giây</small></div>`;
    } else if (now <= end) {
      label.textContent = '🌷 Số ngày còn lại trong năm 2027';
      grid.innerHTML = `<div class="time-box" style="min-width:160px;"><span>${Math.ceil((end - now) / 86400000)} ngày</span><small>Tận hưởng từng bước nhé ♡</small></div>`;
    } else {
      label.textContent = '🎉 Đã hoàn thành năm 2027';
      grid.innerHTML = `<div class="time-box" style="min-width:160px;"><span>Tuyệt vời</span><small>Tự hào về bạn!</small></div>`;
    }
  }

  function renderHome() {
    const name = (state.userName || '').trim();
    $('topGreeting').textContent = name ? `Lumi · Chào ${name}` : 'Lumi · Đặt tên';
    $('homeGreetingTitle').textContent = name ? `Chào ${name} ♡` : 'Chào bạn yêu ♡';
    $('dailyAffirmationText').textContent = DAILY_AFFIRMATIONS[state.affirmationIndex % DAILY_AFFIRMATIONS.length];
    $('wordDisplay').textContent = state.wordOfYear || 'Bloom';
    $('wordInput').value = state.wordOfYear || '';
    $('streakDays').textContent = state.streak.days;
    $('totalSessions').textContent = state.streak.totalSessions;
    document.querySelectorAll('.mood-btn').forEach((b) => b.classList.toggle('selected', b.dataset.mood === state.mood));
    $('moodNote').textContent = state.mood ? `Tâm trạng hôm nay: ${state.mood}` : 'Chạm để chọn cảm xúc ♡';

    const mMf = state.manifests.find((x) => x.id === state.routine.morningManifestId);
    const nMf = state.manifests.find((x) => x.id === state.routine.nightManifestId);
    $('morningSummary').textContent = mMf ? `${mMf.title} · ${state.routine.morningTime}` : 'Chưa chọn manifest';
    $('nightSummary').textContent = nMf ? `${nMf.title} · ${state.routine.nightTime}` : 'Chưa chọn manifest';

    const board = getActiveBoard();
    let total = 0, done = 0;
    board.categories.forEach((c) => { total += c.goals.length; done += c.goals.filter((g) => g.done).length; });
    const pct = total ? Math.round((done / total) * 100) : 0;
    $('overallProgressBar').style.width = `${pct}%`;
    $('overallProgressText').textContent = `${pct}% (${done}/${total})`;
  }

  function renderBoards() {
    const switcher = $('boardSwitcher');
    switcher.innerHTML = '';
    const activeBoards = state.boards.filter((b) => !b.archived);
    activeBoards.forEach((b) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'board-pill' + (b.id === state.activeBoardId ? ' active' : '');
      btn.textContent = b.name;
      btn.onclick = () => { state.activeBoardId = b.id; scheduleSave(); renderBoards(); renderHome(); };
      switcher.appendChild(btn);
    });

    const board = getActiveBoard();
    $('boardToolbar').innerHTML = `
      <button class="btn btn-soft btn-sm" id="btnRenameBoard" type="button">✏️ Đổi tên</button>
      <button class="btn btn-soft btn-sm" id="btnDupBoard" type="button">📄 Nhân bản</button>
      <button class="btn btn-soft btn-sm" id="btnDelBoard" type="button">🗑️ Xóa</button>
    `;
    $('btnRenameBoard').onclick = () => {
      const n = prompt('Tên mới cho Vision Board:', board.name);
      if (n && n.trim()) { board.name = n.trim(); scheduleSave(true); renderBoards(); }
    };
    $('btnDupBoard').onclick = () => {
      const copy = JSON.parse(JSON.stringify(board));
      copy.id = 'board_' + Date.now();
      copy.name = board.name + ' (bản sao)';
      state.boards.push(copy);
      state.activeBoardId = copy.id;
      scheduleSave(true);
      renderBoards();
      showToast('Đã nhân bản board ♡');
    };
    $('btnDelBoard').onclick = () => {
      if (activeBoards.length <= 1) return showToast('Cần giữ lại ít nhất 1 Vision Board');
      if (confirm(`Xóa Vision Board "${board.name}"?`)) {
        state.boards = state.boards.filter((b) => b.id !== board.id);
        state.activeBoardId = state.boards[0].id;
        scheduleSave(true);
        renderBoards();
        renderHome();
      }
    };

    // Biggest Dream
    const d = board.biggestDream;
    const mount = $('biggestDreamMount');
    mount.innerHTML = '';
    const dCard = document.createElement('article');
    dCard.className = 'biggest-dream-card';
    const dSrc = isSafeUrl(d.photo) ? d.photo : d.fallback;
    dCard.innerHTML = `
      <div class="polaroid" style="margin:0;">
        <div class="polaroid-img-wrap">
          <img src="${dSrc}" alt="My Biggest Dream" />
          <button class="photo-overlay-btn" type="button">📸 Đổi ảnh</button>
        </div>
        <div class="polaroid-caption">${escapeHtml(d.caption)}</div>
      </div>
      <div>
        <span class="badge-soft">⭐ Centerpiece Vision</span>
        <h3 class="script-subheading mt-8">My Biggest Dream</h3>
        <input type="text" class="input-box mt-8" id="dreamTitleInput" value="${escapeHtml(d.title)}" placeholder="Ước mơ lớn nhất..." />
        <textarea class="input-box mt-8" id="dreamMsgInput" rows="2" placeholder="Lời nhắn gửi bản thân...">${escapeHtml(d.message)}</textarea>
      </div>
    `;
    dCard.querySelector('img').onerror = (e) => { e.target.onerror = null; e.target.src = d.fallback; };
    dCard.querySelector('.photo-overlay-btn').onclick = () => openPhotoModal('dream', 'dream', d.photo, d.caption);
    dCard.querySelector('#dreamTitleInput').oninput = (e) => { board.biggestDream.title = e.target.value; scheduleSave(); };
    dCard.querySelector('#dreamMsgInput').oninput = (e) => { board.biggestDream.message = e.target.value; scheduleSave(); };
    mount.appendChild(dCard);

    // 8 categories
    const grid = $('boardGrid');
    grid.innerHTML = '';
    board.categories.forEach((cat) => {
      const total = cat.goals.length, done = cat.goals.filter((g) => g.done).length, pct = total ? Math.round((done / total) * 100) : 0;
      const card = document.createElement('article');
      card.className = 'category-card';
      card.style.setProperty('--card-bg', cat.color);
      const src = isSafeUrl(cat.photo) ? cat.photo : cat.fallback;
      card.innerHTML = `
        <div class="card-tape"></div><span class="card-sticker">${cat.sticker}</span>
        <div class="polaroid">
          <div class="polaroid-img-wrap">
            <img src="${src}" alt="${escapeHtml(cat.title)}" loading="lazy" />
            <button class="photo-overlay-btn" type="button">📸 Sửa</button>
          </div>
          <div class="polaroid-caption">${escapeHtml(cat.caption)}</div>
        </div>
        <h3 class="cat-title">${cat.emoji} ${escapeHtml(cat.title)}</h3>
        <div class="cat-subtitle">${escapeHtml(cat.subtitle)}</div>
        <div class="cat-affirmation">${escapeHtml(cat.affirmation)}</div>
        <div class="cat-progress"><div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div><span class="progress-text">${pct}%</span></div>
        <ul class="goal-list"></ul>
        <button class="btn btn-soft btn-sm add-goal-btn" type="button" style="width:100%;">＋ Thêm mục tiêu</button>
      `;
      card.querySelector('img').onerror = (e) => { e.target.onerror = null; e.target.src = cat.fallback; };
      card.querySelector('.photo-overlay-btn').onclick = () => openPhotoModal('category', cat.id, cat.photo, cat.caption);
      const ul = card.querySelector('.goal-list');
      cat.goals.forEach((g) => {
        const li = document.createElement('li');
        li.className = 'goal-item' + (g.done ? ' done' : '');
        li.innerHTML = `<input type="checkbox" class="goal-check" ${g.done ? 'checked' : ''} /><span class="goal-text">${escapeHtml(g.text)}</span><div class="goal-actions"><button class="icon-btn edit" type="button">✏️</button><button class="icon-btn del" type="button">🗑️</button></div>`;
        li.querySelector('.goal-check').onchange = (e) => { g.done = e.target.checked; if (g.done) launchConfetti(); scheduleSave(); renderBoards(); renderHome(); };
        li.querySelector('.edit').onclick = () => openGoalModal(cat.id, g.id, g.text);
        li.querySelector('.del').onclick = () => { if (confirm(`Xóa "${g.text}"?`)) { cat.goals = cat.goals.filter((x) => x.id !== g.id); scheduleSave(); renderBoards(); renderHome(); } };
        ul.appendChild(li);
      });
      card.querySelector('.add-goal-btn').onclick = () => openGoalModal(cat.id, null, '');
      grid.appendChild(card);
    });
  }

  function renderManifestScreen() {
    // Board select dropdown
    const bSel = $('linkBoardSelect');
    bSel.innerHTML = state.boards.filter((b) => !b.archived).map((b) => `<option value="${b.id}">${escapeHtml(b.name)}</option>`).join('');

    const q = ($('manifestSearch').value || '').toLowerCase();
    const tf = $('manifestTopicFilter').value;
    const list = $('manifestList');
    list.innerHTML = '';

    const filtered = state.manifests.filter((m) => {
      if (filterFavOnly && !m.favorite) return false;
      if (tf !== 'all' && !(m.topics || []).includes(tf)) return false;
      if (q && !(m.title + ' ' + (m.topics || []).join(' ') + ' ' + (m.lines || []).join(' ')).toLowerCase().includes(q)) return false;
      return true;
    });

    if (!filtered.length) {
      list.innerHTML = '<div class="soft-card muted-sm">Chưa có bản manifest phù hợp. Hãy tạo mới hoặc sao chép prompt gửi ChatGPT nhé!</div>';
    } else {
      filtered.forEach((m) => {
        const el = document.createElement('div');
        el.className = 'manifest-item' + (m.id === state.activeManifestId ? ' active' : '');
        el.innerHTML = `
          <div class="row-between">
            <strong>${escapeHtml(m.title)}</strong>
            <button class="icon-btn fav-btn" type="button">${m.favorite ? '❤️' : '🤍'}</button>
          </div>
          <small class="muted-sm">${escapeHtml((m.topics || []).join(', '))} · ${(m.lines || []).length} câu</small>
          <div class="btn-row mt-8">
            <button class="btn btn-primary btn-sm sel-btn" type="button">🎧 Mở phát</button>
            <button class="btn btn-soft btn-sm dup-btn" type="button">📄</button>
            <button class="btn btn-soft btn-sm del-btn" type="button">🗑️</button>
          </div>
        `;
        el.querySelector('.fav-btn').onclick = () => { m.favorite = !m.favorite; scheduleSave(); renderManifestScreen(); };
        el.querySelector('.sel-btn').onclick = () => { state.activeManifestId = m.id; scheduleSave(); renderManifestScreen(); $('manifestPlayerCard').scrollIntoView({ behavior: 'smooth' }); };
        el.querySelector('.dup-btn').onclick = () => {
          const c = JSON.parse(JSON.stringify(m));
          c.id = 'mf_' + Date.now(); c.title = m.title + ' (v2)';
          state.manifests.unshift(c); state.activeManifestId = c.id;
          scheduleSave(true); renderManifestScreen();
        };
        el.querySelector('.del-btn').onclick = () => {
          if (confirm(`Xóa bản manifest "${m.title}"?`)) {
            state.manifests = state.manifests.filter((x) => x.id !== m.id);
            scheduleSave(true); renderManifestScreen(); renderHome();
          }
        };
        list.appendChild(el);
      });
    }

    const active = getActiveManifest();
    $('playerActiveTitle').textContent = active ? active.title : 'Chưa chọn bản';
    const editor = $('manifestLinesEditor');
    editor.innerHTML = '';
    if (active) {
      (active.lines || []).forEach((line, idx) => {
        const row = document.createElement('div');
        row.className = 'line-row';
        row.dataset.index = idx;
        row.innerHTML = `<input type="text" class="input-box" value="${escapeHtml(line)}" /><button class="icon-btn play-one" type="button" title="Phát từ câu này">▶</button><button class="icon-btn del-line" type="button">✕</button>`;
        row.querySelector('input').oninput = (e) => { active.lines[idx] = e.target.value; scheduleSave(); };
        row.querySelector('.play-one').onclick = () => startPlayerWithManifest(active, idx);
        row.querySelector('.del-line').onclick = () => { active.lines.splice(idx, 1); scheduleSave(); renderManifestScreen(); };
        editor.appendChild(row);
      });
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'btn btn-soft btn-sm mt-8';
      addBtn.textContent = '＋ Thêm câu mới';
      addBtn.onclick = () => { active.lines.push(''); scheduleSave(); renderManifestScreen(); };
      editor.appendChild(addBtn);
    }
  }

  function startPlayerWithManifest(mf, startIdx = 0) {
    if (!mf || !mf.lines || !mf.lines.length) return showToast('Bản manifest chưa có câu nào!');
    const dur = Math.max(1, Number($('customDurationInput').value) || 10);
    const ok = ManifestPlayer.start(mf.lines, {
      title: mf.title,
      durationMin: dur,
      repeatMode: $('repeatModeSelect').value,
      rate: Number($('rateSlider').value),
      voiceVolume: Number($('voiceVolSlider').value),
      pauseSec: Number($('pauseSlider').value),
      voiceURI: $('voiceSelect').value,
      bgVolume: Number($('bgVolSlider').value)
    }, startIdx);
    if (ok) {
      recordPracticeSession();
      showToast(`Đang phát "${mf.title}" (${dur} phút)`);
    }
  }

  function recordPracticeSession() {
    const today = new Date().toISOString().slice(0, 10);
    state.streak.totalSessions = (state.streak.totalSessions || 0) + 1;
    if (state.streak.lastDate !== today) {
      state.streak.days = (state.streak.days || 0) + 1;
      state.streak.lastDate = today;
    }
    scheduleSave();
    renderHome();
  }

  function renderJournal() {
    const today = new Date().toISOString().slice(0, 10);
    $('j369Date').textContent = today;
    if (!state.journal369[today]) {
      state.journal369[today] = { text: 'Tôi xứng đáng với một cuộc sống bình an và rực rỡ.', m: [false,false,false], a: [false,false,false,false,false,false], e: [false,false,false,false,false,false,false,false,false] };
    }
    const j = state.journal369[today];
    $('j369Affirmation').value = j.text;
    $('j369Affirmation').oninput = (e) => { j.text = e.target.value; scheduleSave(); };

    const buildChecks = (containerId, arr) => {
      const box = $(containerId); box.innerHTML = '';
      arr.forEach((val, idx) => {
        const div = document.createElement('label');
        div.className = 'j369-item';
        div.innerHTML = `<input type="checkbox" ${val ? 'checked' : ''} /><span class="muted-sm">Lần ${idx + 1}: ${escapeHtml(j.text)}</span>`;
        div.querySelector('input').onchange = (e) => { arr[idx] = e.target.checked; scheduleSave(); };
        box.appendChild(div);
      });
    };
    buildChecks('j369Morning', j.m);
    buildChecks('j369Afternoon', j.a);
    buildChecks('j369Evening', j.e);

    $('scriptList').innerHTML = (state.scripting || []).map((s) => `<div class="entry-card"><strong>${escapeHtml(s.title)}</strong> <small class="muted-sm">(${s.date})</small><p class="muted-sm mt-8">${escapeHtml(s.body)}</p></div>`).join('');
    $('gratitudeList').innerHTML = (state.gratitude || []).map((g) => `<div class="entry-card"><small class="muted-sm">${g.date}</small><p>${escapeHtml(g.text)}</p></div>`).join('');
    $('smallWinList').innerHTML = (state.smallWins || []).map((w) => `<div class="entry-card"><small class="muted-sm">${w.date}</small><p>${escapeHtml(w.text)}</p></div>`).join('');

    // Monthly Focus
    const mt = $('monthTabs'); mt.innerHTML = '';
    for (let m = 1; m <= 12; m++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'month-tab' + (state.activeMonth === m ? ' active' : '');
      b.textContent = 'T' + m;
      b.onclick = () => { state.activeMonth = m; scheduleSave(); renderJournal(); };
      mt.appendChild(b);
    }
    $('activeMonthLabel').textContent = `Tháng ${state.activeMonth} / 2027`;
    $('monthlyFocusInput').value = state.monthlyFocus[state.activeMonth] || '';
    $('futureLetter').value = state.futureLetter || '';
  }

  // Player UI updates
  ManifestPlayer.loadVoices($('voiceSelect'));
  ManifestPlayer.setCallback((info) => {
    $('playerProgressBar').style.width = `${info.progressPct}%`;
    $('playerCurrentLine').textContent = info.currentLine;
    $('playerTimeLeft').textContent = info.timeText;
    $('miniPlayer').hidden = !info.isPlaying;
    $('miniPlayerTitle').textContent = info.title;
    $('miniPlayerTime').textContent = info.timeText;
    $('btnMiniPause').textContent = info.isPaused ? '▶' : '⏸';
    document.querySelectorAll('#manifestLinesEditor .line-row').forEach((r) => {
      r.classList.toggle('playing', info.isPlaying && Number(r.dataset.index) === info.currentIndex);
    });
  });
// Ensure soundscape state exists for migrated users
  if (!state.soundscape) {
    state.soundscape = { lastTrackId: 'freq-432', favorites: ['freq-432', 'freq-528'], volume: 0.25, loop: true };
  }

  let manifestStatus = { isPlaying: false, isPaused: false, title: '', timeText: '' };
  let ssStatus = { track: null, isPlaying: false, isPaused: false, isLoop: true, volume: 0.25, sleepTimeText: '' };

  function syncMiniPlayer() {
    const activeMf = manifestStatus.isPlaying;
    const activeSs = ssStatus.isPlaying;
    $('miniPlayer').hidden = !(activeMf || activeSs);

    const isPausedBoth = activeMf ? manifestStatus.isPaused : ssStatus.isPaused;
    $('miniWaveBars').classList.toggle('active', (activeMf || activeSs) && !isPausedBoth);
    $('btnMiniPause').textContent = isPausedBoth ? '▶' : '⏸';

    if (activeMf && activeSs) {
      $('miniPlayerTitle').textContent = `${manifestStatus.title} · ${ssStatus.track.name}`;
      $('miniPlayerTime').textContent = ssStatus.sleepTimeText
        ? `Manifest ${manifestStatus.timeText} · Tắt nhạc ${ssStatus.sleepTimeText}`
        : `Manifest ${manifestStatus.timeText}`;
    } else if (activeMf) {
      $('miniPlayerTitle').textContent = manifestStatus.title;
      $('miniPlayerTime').textContent = manifestStatus.timeText;
    } else if (activeSs) {
      $('miniPlayerTitle').textContent = `Soundscape · ${ssStatus.track.name}`;
      $('miniPlayerTime').textContent = ssStatus.sleepTimeText ? `Tắt sau ${ssStatus.sleepTimeText}` : (ssStatus.isPaused ? 'Tạm dừng' : 'Đang phát');
    }
  }

  function renderSoundscape() {
    const grid = $('soundscapeGrid');
    if (!grid) return;
    const favs = new Set(state.soundscape.favorites || []);
    grid.innerHTML = '';

    LumiSoundscape.LIBRARY.forEach((t) => {
      const isCur = ssStatus.track && ssStatus.track.id === t.id;
      const isPlay = isCur && ssStatus.isPlaying && !ssStatus.isPaused;
      const card = document.createElement('div');
      card.className = 'ss-item' + (isCur && ssStatus.isPlaying ? ' playing' : '');
      card.innerHTML = `
        <div class="ss-cover-wrap">
          <img src="${t.cover}" alt="${escapeHtml(t.name)}" loading="lazy" />
          <button type="button" class="ss-fav-btn" title="Yêu thích">${favs.has(t.id) ? '❤️' : '🤍'}</button>
          <span class="ss-badge">${t.badge}</span>
        </div>
        <div class="ss-title">${escapeHtml(t.name)}</div>
        <div class="ss-sub">${escapeHtml(t.subtitle)}</div>
        <button type="button" class="ss-play-btn">${isPlay ? '⏸ Tạm dừng' : '▶ Nghe thử'}</button>
      `;
      card.querySelector('.ss-fav-btn').onclick = (e) => {
        e.stopPropagation();
        if (favs.has(t.id)) state.soundscape.favorites = state.soundscape.favorites.filter((x) => x !== t.id);
        else state.soundscape.favorites.push(t.id);
        scheduleSave();
        renderSoundscape();
      };
      card.querySelector('.ss-play-btn').onclick = () => {
        state.soundscape.lastTrackId = t.id;
        scheduleSave();
        if (isPlay) LumiSoundscape.pause();
        else if (isCur && ssStatus.isPaused) LumiSoundscape.resume();
        else LumiSoundscape.play(t.id);
      };
      grid.appendChild(card);
    });
  }

  LumiSoundscape.setCallbacks({
    update: (info) => {
      ssStatus = info;
      $('ssWaveBars').classList.toggle('active', info.isPlaying && !info.isPaused);
      $('ssCurrentName').textContent = info.track ? info.track.name : 'Chưa chọn âm thanh';
      $('ssCurrentStatus').textContent = info.isPlaying
        ? (info.isPaused ? 'Đã tạm dừng' : 'Đang phát nền ♡')
        : 'Chạm một bản bên dưới để phát';
      $('btnSsPlayPause').textContent = info.isPlaying && !info.isPaused ? '⏸ Tạm dừng' : '▶ Phát';
      $('btnSsLoop').classList.toggle('btn-primary', info.isLoop);
      $('ssTimerStatus').textContent = info.sleepTimeText ? `Sẽ tự tắt sau ${info.sleepTimeText}` : '';
      renderSoundscape();
      syncMiniPlayer();
    },
    error: (msg) => showToast(msg)
  });

  // Đồng bộ giá trị âm lượng & lặp đã lưu
  LumiSoundscape.setVolume(state.soundscape.volume ?? 0.25);
  LumiSoundscape.setLoop(state.soundscape.loop ?? true);
  $('ssVolSlider').value = state.soundscape.volume ?? 0.25;
  $('ssVolVal').textContent = Math.round((state.soundscape.volume ?? 0.25) * 100) + '%';
  $('ssVolSlider').oninput = (e) => {
    const v = Number(e.target.value);
    state.soundscape.volume = v;
    $('ssVolVal').textContent = Math.round(v * 100) + '%';
    LumiSoundscape.setVolume(v);
    scheduleSave();
  };
  $('btnSsPlayPause').onclick = () => {
    const st = LumiSoundscape.getState();
    if (st.isPlaying && !st.isPaused) LumiSoundscape.pause();
    else if (st.isPlaying && st.isPaused) LumiSoundscape.resume();
    else LumiSoundscape.play(state.soundscape.lastTrackId || 'freq-432');
  };
  $('btnSsStop').onclick = () => LumiSoundscape.stop();
  $('btnSsLoop').onclick = () => {
    const next = !LumiSoundscape.getState().isLoop;
    state.soundscape.loop = next;
    LumiSoundscape.setLoop(next);
    scheduleSave();
  };
  $('ssTimerSelect').onchange = (e) => {
    LumiSoundscape.setSleepTimer(Number(e.target.value));
    if (Number(e.target.value) > 0) showToast(`Hẹn giờ tắt sau ${e.target.value} phút`);
  };

  // Khi người dùng tải nhạc cá nhân lên, vẫn giữ hoạt động như tùy chọn bổ sung
  $('bgAudioUpload').onchange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!f.type.startsWith('audio/')) return showToast('Vui lòng chọn file âm thanh');
    const url = URL.createObjectURL(f);
    const custom = LumiSoundscape.setCustomTrack(f.name, url);
    state.soundscape.lastTrackId = 'custom';
    $('bgAudioName').textContent = 'Đã tải: ' + f.name;
    LumiSoundscape.play(custom);
    showToast('Đã phát nhạc nền cá nhân ♡');
  };

  // Cập nhật callback ManifestPlayer để đồng bộ Mini Player
  ManifestPlayer.setCallback((info) => {
    manifestStatus = info;
    $('playerProgressBar').style.width = `${info.progressPct}%`;
    $('playerCurrentLine').textContent = info.currentLine;
    $('playerTimeLeft').textContent = info.timeText;
    document.querySelectorAll('#manifestLinesEditor .line-row').forEach((r) => {
      r.classList.toggle('playing', info.isPlaying && Number(r.dataset.index) === info.currentIndex);
    });
    syncMiniPlayer();
  });

  // Cập nhật nút Mini Player điều khiển cả 2
  $('btnMiniPause').onclick = () => {
    const mf = manifestStatus.isPlaying;
    const ss = ssStatus.isPlaying;
    const isPausedBoth = mf ? manifestStatus.isPaused : ssStatus.isPaused;
    if (isPausedBoth) {
      if (mf) ManifestPlayer.resume();
      if (ss) LumiSoundscape.resume();
    } else {
      if (mf) ManifestPlayer.pause();
      if (ss) LumiSoundscape.pause();
    }
  };
  $('btnMiniStop').onclick = () => {
    ManifestPlayer.stop();
    LumiSoundscape.stop();
  };
  // Modals helpers
  function openPhotoModal(type, id, url, caption) {
    photoTarget = { type, id };
    $('photoUrlInput').value = url && !url.startsWith('data:') ? url : '';
    $('photoFileInput').value = '';
    $('photoCaptionInput').value = caption || '';
    $('photoModal').classList.add('open');
  }
  function openGoalModal(catId, goalId, text) {
    goalTarget = { catId, goalId };
    $('goalModalTitle').textContent = goalId ? '✏️ Sửa mục tiêu' : '🌸 Thêm mục tiêu mới';
    $('goalTextInput').value = text || '';
    $('goalModal').classList.add('open');
  }

  // Wire events
  $('btnFabToggle').onclick = () => {
    $('fabDock').classList.toggle('collapsed');
    $('btnFabToggle').textContent = $('fabDock').classList.contains('collapsed') ? '＋' : '×';
  };
  $('btnToggleEdit').onclick = (e) => { isEditMode = !isEditMode; document.body.classList.toggle('edit-mode', isEditMode); e.currentTarget.classList.toggle('active', isEditMode); showToast(isEditMode ? 'Đã bật chỉnh sửa' : 'Chế độ xem'); };
  $('btnSaveAll').onclick = () => { scheduleSave(true); showToast('Đã lưu toàn bộ ♡'); };
  $('btnToggleMotion').onclick = () => { state.reduceMotion = !state.reduceMotion; scheduleSave(); applyAppearance(); };
  $('btnResetBoard').onclick = () => {
    if (confirm('Khôi phục mẫu ban đầu? Toàn bộ boards, manifest và nhật ký hiện tại sẽ bị thay thế (hãy xuất JSON trước nếu cần).')) {
      state = JSON.parse(JSON.stringify(DEFAULT_STATE));
      scheduleSave(true);
      renderAll();
      showToast('Đã khôi phục dữ liệu mẫu');
    }
  };

  $('btnEditName').onclick = () => { $('userNameInput').value = state.userName || ''; $('nameModal').classList.add('open'); };
  $('btnSkipName').onclick = () => $('nameModal').classList.remove('open');
  $('btnSaveName').onclick = () => { state.userName = $('userNameInput').value.trim(); scheduleSave(true); renderHome(); $('nameModal').classList.remove('open'); };

  $('btnNewAffirmation').onclick = () => { state.affirmationIndex = (state.affirmationIndex + 1) % DAILY_AFFIRMATIONS.length; scheduleSave(); renderHome(); };
  $('btnCheckInToday').onclick = () => { recordPracticeSession(); launchConfetti(); showToast('Đã ghi nhận hôm nay ♡'); };
  $('btnDrawFortune').onclick = () => { $('fortuneText').textContent = FORTUNES[Math.floor(Math.random() * FORTUNES.length)]; };
  document.querySelectorAll('.mood-btn').forEach((b) => b.onclick = () => { state.mood = b.dataset.mood; scheduleSave(); renderHome(); });
  $('wordInput').oninput = (e) => { state.wordOfYear = e.target.value; $('wordDisplay').textContent = e.target.value || '2027'; scheduleSave(); };
  document.querySelectorAll('.word-chips .chip').forEach((c) => c.onclick = () => { state.wordOfYear = c.dataset.word; $('wordInput').value = c.dataset.word; $('wordDisplay').textContent = c.dataset.word; scheduleSave(); });

  // Pomodoro
  let pomoSec = 1500, pomoTimer = null;
  $('btnPomoStart').onclick = (e) => {
    if (pomoTimer) { clearInterval(pomoTimer); pomoTimer = null; e.target.textContent = '▶ Tiếp tục'; }
    else {
      e.target.textContent = '⏸ Tạm dừng';
      pomoTimer = setInterval(() => {
        if (--pomoSec <= 0) { clearInterval(pomoTimer); pomoTimer = null; e.target.textContent = '▶ Bắt đầu'; launchConfetti(); showToast('Hoàn thành 25 phút tập trung!'); }
        $('pomoDisplay').textContent = `${String(Math.floor(pomoSec/60)).padStart(2,'0')}:${String(pomoSec%60).padStart(2,'0')}`;
      }, 1000);
    }
  };
  $('btnPomoReset').onclick = () => { clearInterval(pomoTimer); pomoTimer = null; pomoSec = 1500; $('pomoDisplay').textContent = '25:00'; $('btnPomoStart').textContent = '▶ Bắt đầu'; };

  // Create Board
  $('btnCreateBoard').onclick = () => {
    const n = prompt('Tên Vision Board mới:');
    if (!n || !n.trim()) return;
    const id = 'board_' + Date.now();
    state.boards.push({
      id, name: n.trim(), archived: false,
      biggestDream: { title: n.trim(), message: '', photo: '', caption: 'My new dream ✨', fallback: makeFallbackImg('🌟','#ffe6f0','#f0e6ff', n.trim()) },
      categories: createDefaultCategories()
    });
    state.activeBoardId = id;
    scheduleSave(true); renderBoards(); renderHome();
  };

  // Photo Modal
  $('btnCancelPhoto').onclick = () => $('photoModal').classList.remove('open');
  $('btnRemovePhoto').onclick = () => {
    if (!photoTarget) return;
    const board = getActiveBoard();
    if (photoTarget.type === 'dream') board.biggestDream.photo = '';
    else { const c = board.categories.find((x) => x.id === photoTarget.id); if (c) c.photo = ''; }
    scheduleSave(true); $('photoModal').classList.remove('open'); renderBoards();
  };
  $('btnSavePhoto').onclick = () => {
    if (!photoTarget) return;
    const urlVal = $('photoUrlInput').value.trim();
    const cap = $('photoCaptionInput').value.trim();
    const file = $('photoFileInput').files[0];
    const apply = (src) => {
      const board = getActiveBoard();
      if (photoTarget.type === 'dream') { if (src) board.biggestDream.photo = src; board.biggestDream.caption = cap; }
      else { const c = board.categories.find((x) => x.id === photoTarget.id); if (c) { if (src) c.photo = src; c.caption = cap; } }
      scheduleSave(true); $('photoModal').classList.remove('open'); renderBoards();
    };
    if (file) {
      if (!file.type.startsWith('image/')) return showToast('Vui lòng chọn file ảnh hợp lệ');
      const r = new FileReader(); r.onload = (e) => apply(e.target.result); r.readAsDataURL(file);
    } else if (urlVal) {
      if (!isSafeUrl(urlVal)) return showToast('URL ảnh không hợp lệ');
      apply(urlVal);
    } else apply(null);
  };

  // Goal Modal
  $('btnCancelGoal').onclick = () => $('goalModal').classList.remove('open');
  $('btnSaveGoal').onclick = () => {
    const txt = $('goalTextInput').value.trim();
    if (!txt) return showToast('Chưa nhập nội dung mục tiêu');
    const board = getActiveBoard();
    const c = board.categories.find((x) => x.id === goalTarget.catId);
    if (c) {
      if (goalTarget.goalId) { const g = c.goals.find((x) => x.id === goalTarget.goalId); if (g) g.text = txt; }
      else c.goals.push({ id: 'g_' + Date.now(), text: txt, done: false });
    }
    scheduleSave(true); $('goalModal').classList.remove('open'); renderBoards(); renderHome();
  };

  // Manifest Studio Events
  document.querySelectorAll('#topicChips .chip').forEach((ch) => {
    ch.onclick = () => {
      ch.classList.toggle('active');
      const t = ch.dataset.topic;
      if (selectedTopics.has(t)) selectedTopics.delete(t); else selectedTopics.add(t);
    };
  });
  $('btnCopyPrompt').onclick = async () => {
    const custom = ($('customTopicInput').value || '').split(',').map((x) => x.trim()).filter(Boolean);
    const prompt = buildChatGPTPrompt({
      lang: $('promptLang').value,
      topics: [...selectedTopics, ...custom],
      desire: $('promptDesire').value.trim(),
      emotion: $('promptEmotion').value.trim(),
      style: $('promptStyle').value,
      length: $('promptLength').value
    });
    try { await navigator.clipboard.writeText(prompt); showToast('Đã sao chép prompt! Dán vào ChatGPT nhé.'); }
    catch { showToast('Hãy sao chép thủ công trong ô kết quả.'); }
  };
  $('btnSavePastedManifest').onclick = () => {
    const raw = $('pasteResultArea').value.trim();
    if (!raw) return showToast('Hãy dán hoặc nhập lời manifest trước nhé!');
    const lines = raw.split(/\n+|(?<=[.!?])\s+/).map((l) => l.trim()).filter((l) => l.length > 2);
    const custom = ($('customTopicInput').value || '').split(',').map((x) => x.trim()).filter(Boolean);
    const mf = {
      id: 'mf_' + Date.now(),
      title: $('newManifestTitle').value.trim() || `Manifest ${new Date().toLocaleDateString('vi-VN')}`,
      topics: [...selectedTopics, ...custom],
      desire: $('promptDesire').value.trim(),
      boardId: $('linkBoardSelect').value || state.activeBoardId,
      favorite: false,
      status: 'Đang thực hành',
      createdAt: new Date().toISOString().slice(0, 10),
      durationMin: 10,
      lines
    };
    state.manifests.unshift(mf);
    state.activeManifestId = mf.id;
    $('pasteResultArea').value = '';
    $('newManifestTitle').value = '';
    scheduleSave(true); renderManifestScreen(); renderHome();
    showToast('Đã lưu bản manifest mới ♡');
  };
  $('btnNewManifest').onclick = () => $('promptBuilderCard').scrollIntoView({ behavior: 'smooth' });
  $('manifestSearch').oninput = renderManifestScreen;
  $('manifestTopicFilter').onchange = renderManifestScreen;
  $('btnFilterFav').onclick = (e) => { filterFavOnly = !filterFavOnly; e.currentTarget.classList.toggle('btn-primary', filterFavOnly); renderManifestScreen(); };

  // Player controls
  document.querySelectorAll('#durationChips .chip').forEach((ch) => {
    ch.onclick = () => {
      document.querySelectorAll('#durationChips .chip').forEach((x) => x.classList.remove('active'));
      ch.classList.add('active');
      $('customDurationInput').value = ch.dataset.min;
    };
  });
  $('rateSlider').oninput = (e) => $('rateVal').textContent = e.target.value + 'x';
  $('voiceVolSlider').oninput = (e) => $('voiceVolVal').textContent = Math.round(e.target.value * 100) + '%';
  $('pauseSlider').oninput = (e) => $('pauseVal').textContent = e.target.value + 's';
  $('bgVolSlider').oninput = (e) => { $('bgVolVal').textContent = Math.round(e.target.value * 100) + '%'; ManifestPlayer.setBgVolume(Number(e.target.value)); };
  $('bgAudioUpload').onchange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!f.type.startsWith('audio/')) return showToast('Vui lòng chọn file âm thanh');
    const url = URL.createObjectURL(f);
    ManifestPlayer.setBackgroundAudio(url, Number($('bgVolSlider').value));
    $('bgAudioName').textContent = 'Đã tải: ' + f.name;
    showToast('Đã thêm nhạc nền riêng ♡');
  };
  $('btnPlayerPlay').onclick = () => startPlayerWithManifest(getActiveManifest(), 0);
  $('btnPlayerPause').onclick = () => ManifestPlayer.pause();
  $('btnPlayerStop').onclick = () => ManifestPlayer.stop();
  $('btnMiniPause').onclick = () => {
    if ($('btnMiniPause').textContent === '⏸') ManifestPlayer.pause(); else ManifestPlayer.resume();
  };
  $('btnMiniStop').onclick = () => ManifestPlayer.stop();

  // Routine modal
  $('btnOpenRoutineModal').onclick = () => {
    const opts = state.manifests.map((m) => `<option value="${m.id}">${escapeHtml(m.title)}</option>`).join('');
    $('morningManifestSelect').innerHTML = opts;
    $('nightManifestSelect').innerHTML = opts;
    $('morningManifestSelect').value = state.routine.morningManifestId || '';
    $('nightManifestSelect').value = state.routine.nightManifestId || '';
    $('morningTimeInput').value = state.routine.morningTime || '07:00';
    $('nightTimeInput').value = state.routine.nightTime || '22:00';
    $('routineModal').classList.add('open');
  };
  $('btnCloseRoutine').onclick = () => $('routineModal').classList.remove('open');
  $('btnSaveRoutine').onclick = () => {
    state.routine.morningManifestId = $('morningManifestSelect').value;
    state.routine.morningTime = $('morningTimeInput').value;
    state.routine.nightManifestId = $('nightManifestSelect').value;
    state.routine.nightTime = $('nightTimeInput').value;
    scheduleSave(true); renderHome(); $('routineModal').classList.remove('open');
  };
  $('btnPlayMorning').onclick = () => startPlayerWithManifest(state.manifests.find((m) => m.id === state.routine.morningManifestId) || getActiveManifest());
  $('btnPlayNight').onclick = () => startPlayerWithManifest(state.manifests.find((m) => m.id === state.routine.nightManifestId) || getActiveManifest());

  // Journal sub-tabs & saves
  document.querySelectorAll('#journalSubTabs .sub-tab').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('#journalSubTabs .sub-tab').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.j-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      $(btn.dataset.jtab).classList.add('active');
    };
  });
  $('btnSaveScript').onclick = () => {
    const body = $('scriptBodyInput').value.trim();
    if (!body) return;
    state.scripting.unshift({ title: $('scriptTitleInput').value.trim() || 'Bài viết mới', body, date: new Date().toISOString().slice(0, 10) });
    $('scriptTitleInput').value = ''; $('scriptBodyInput').value = '';
    scheduleSave(true); renderJournal();
  };
  $('btnSaveGratitude').onclick = () => {
    const txt = $('gratitudeInput').value.trim(); if (!txt) return;
    state.gratitude.unshift({ text: txt, date: new Date().toISOString().slice(0, 10) });
    $('gratitudeInput').value = ''; scheduleSave(true); renderJournal();
  };
  $('btnSaveSmallWin').onclick = () => {
    const txt = $('smallWinInput').value.trim(); if (!txt) return;
    state.smallWins.unshift({ text: txt, date: new Date().toISOString().slice(0, 10) });
    $('smallWinInput').value = ''; scheduleSave(true); renderJournal();
  };
  $('monthlyFocusInput').oninput = (e) => { state.monthlyFocus[state.activeMonth] = e.target.value; scheduleSave(); };
  $('futureLetter').oninput = (e) => { state.futureLetter = e.target.value; scheduleSave(); };
  $('btnSaveLetter').onclick = () => { scheduleSave(true); $('letterSavedStatus').textContent = 'Đã lưu lúc ' + new Date().toLocaleTimeString('vi-VN') + ' ♡'; };

  // Appearance & Backup
  document.querySelectorAll('.swatch-btn').forEach((b) => b.onclick = () => { state.theme = b.dataset.theme; state.customColor = ''; scheduleSave(); applyAppearance(); });
  $('customAccentColor').oninput = (e) => { state.customColor = e.target.value; scheduleSave(); applyAppearance(); };
  $('scriptFontSelect').onchange = (e) => { state.scriptFont = e.target.value; scheduleSave(); applyAppearance(); };

  $('btnExportJson').onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `lumi-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    showToast('Đã xuất file sao lưu JSON ♡');
  };
  $('importJsonInput').onchange = (e) => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (!parsed || !Array.isArray(parsed.boards)) return showToast('File JSON không đúng định dạng Lumi!');
        if (confirm('Ghi đè toàn bộ dữ liệu hiện tại bằng file sao lưu này?')) {
          state = parsed; scheduleSave(true); renderAll(); showToast('Đã khôi phục sao lưu!');
        }
      } catch { showToast('Không đọc được file JSON!'); }
    };
    r.readAsText(f);
  };

  // PWA Service Worker & Install Prompt
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  }
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    $('nativeInstallWrap').style.display = 'block';
  });
  $('btnNativeInstall').onclick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    $('nativeInstallWrap').style.display = 'none';
  };

  function renderAll() {
    applyAppearance();
    renderHome();
    renderBoards();
    renderManifestScreen();
    renderJournal();
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);
  renderAll();
  if (!state.userName) setTimeout(() => $('nameModal').classList.add('open'), 500);
})();
