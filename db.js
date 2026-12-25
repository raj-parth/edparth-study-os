// LocalStorage State + IndexedDB PDF Storage for EdParth Study OS

window.EdParthDB = (() => {
  const STORAGE_KEY = 'edparth_study_os_v1';
  const IDB_NAME = 'EdParthPDFStore';
  const IDB_VERSION = 1;
  const PDF_STORE = 'pdfs';

  const defaultState = () => ({
    theme: 'bento', // 'bento' | 'rose' | 'matcha' | 'lavender' | 'sky' | 'dark'
    uiV7Applied: true,
    examDate: '2027-01-22',
    mastery: {}, // { [chapterId]: { rating: 'none'|'poor'|'good'|'best', qp: bool, pyq: bool, sn: bool, mock: bool } }
    plansByDate: {}, // { 'YYYY-MM-DD': [ { uid, chapterId, title, subject, subCategory, startHour, duration, focusType, notes, done } ] }
    links: [
      { id: 'lnk_1', subject: 'Physics', title: 'NTA Abhyas & PYQ Portal', url: 'https://web.getmarks.app/', note: 'Chapterwise PYQs' },
      { id: 'lnk_2', subject: 'Chemistry', title: 'NCERT Official Textbooks', url: 'https://ncert.nic.in/textbook.php', note: 'Inorganic & Organic NCERT' },
      { id: 'lnk_3', subject: 'Maths', title: 'JEE Main Maths Formula & PYQs', url: 'https://web.getmarks.app/', note: 'Daily Practice' },
    ],
    scratchpad: {}, // { 'YYYY-MM-DD': string }
    pomodoroStats: { totalMinutesToday: 0, sessionsToday: 0, lastDate: '' },
    aiLastSyncedAt: null,
  });

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const merged = { ...defaultState(), ...parsed };
      if (!parsed.uiV7Applied) {
        merged.theme = 'bento';
        merged.uiV7Applied = true;
      }
      return merged;
    } catch (e) {
      console.error('Failed to load localStorage:', e);
      return defaultState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Failed to save localStorage:', e);
    }
  }

  // IndexedDB helpers for real PDF file uploads
  function openIDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(PDF_STORE)) {
          const store = db.createObjectStore(PDF_STORE, { keyPath: 'id' });
          store.createIndex('subject', 'subject', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function savePDF(record) {
    const db = await openIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PDF_STORE, 'readwrite');
      tx.objectStore(PDF_STORE).put(record);
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function listPDFs() {
    const db = await openIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PDF_STORE, 'readonly');
      const req = tx.objectStore(PDF_STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function getPDF(id) {
    const db = await openIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PDF_STORE, 'readonly');
      const req = tx.objectStore(PDF_STORE).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function deletePDF(id) {
    const db = await openIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PDF_STORE, 'readwrite');
      tx.objectStore(PDF_STORE).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  return {
    loadState,
    saveState,
    savePDF,
    listPDFs,
    getPDF,
    deletePDF,
    STORAGE_KEY,
  };
})();
