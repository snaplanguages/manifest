const LumiDB = (() => {
  const DB_NAME = 'lumi_manifest_studio_db';
  const DB_VERSION = 1;
  const OLD_KEY = 'vision_board_2027_v3_app';
  const BACKUP_KEY = 'lumi_backup_before_migration_v3';
  const PREFS_KEY = 'lumi_prefs_v1';

  let dbInstance = null;

  function openDB() {
    if (dbInstance) return Promise.resolve(dbInstance);
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        return reject(new Error('Trình duyệt không hỗ trợ IndexedDB'));
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('app_state')) db.createObjectStore('app_state');
        if (!db.objectStoreNames.contains('media')) db.createObjectStore('media');
      };
      req.onsuccess = (e) => {
        dbInstance = e.target.result;
        resolve(dbInstance);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function idbGet(store, key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbSet(store, key, value) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      const req = tx.objectStore(store).put(value, key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  function savePrefs(prefs) {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {}
  }

  function readLegacyState() {
    try {
      const raw = localStorage.getItem(OLD_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  async function loadAppState(defaultState) {
    try {
      const saved = await idbGet('app_state', 'main');
      if (saved && saved.version) return saved;
    } catch {}

    // Kiểm tra và chuyển đổi dữ liệu cũ vision_board_2027_v3_app
    const legacy = readLegacyState();
    if (legacy) {
      try {
        localStorage.setItem(BACKUP_KEY, JSON.stringify(legacy));
        const migrated = migrateFromV3(legacy, defaultState);
        await idbSet('app_state', 'main', migrated);
        return migrated;
      } catch (err) {
        console.error('Lỗi chuyển đổi dữ liệu cũ (giữ nguyên bản cũ):', err);
      }
    }

    return JSON.parse(JSON.stringify(defaultState));
  }

  function migrateFromV3(old, base) {
    const next = JSON.parse(JSON.stringify(base));
    next.userName = old.userName || '';
    next.theme = old.theme || 'pink';
    next.mood = old.mood || '';
    next.wordOfYear = old.wordOfYear || 'Bloom';
    next.affirmationIndex = Number(old.affirmationIndex) || 0;
    next.reduceMotion = !!old.reduceMotion;
    next.activeMonth = Number(old.activeMonth) || 1;
    next.monthlyFocus = Object.assign(next.monthlyFocus, old.monthlyFocus || {});
    next.futureLetter = old.futureLetter || next.futureLetter;

    if (next.boards && next.boards[0]) {
      if (old.biggestDream) next.boards[0].biggestDream = Object.assign(next.boards[0].biggestDream, old.biggestDream);
      if (Array.isArray(old.categories) && old.categories.length) {
        next.boards[0].categories = old.categories;
      }
    }
    return next;
  }

  async function saveAppState(state) {
    savePrefs({
      theme: state.theme,
      customColor: state.customColor,
      scriptFont: state.scriptFont,
      reduceMotion: state.reduceMotion
    });
    await idbSet('app_state', 'main', state);
  }

  async function saveMedia(key, dataUrl) {
    return idbSet('media', key, dataUrl);
  }

  async function getMedia(key) {
    return idbGet('media', key);
  }

  return { loadAppState, saveAppState, saveMedia, getMedia };
})();
