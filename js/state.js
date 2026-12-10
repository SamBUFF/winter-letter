export const DEFAULT_LETTER = Object.freeze({
  salutation: 'Dear 宝宝，',
  body: '圣诞快乐\n\n愿和你一起，\n度过这个冬天。',
  signature: '— 世上最爱你的人',
  date: '2026.12.25',
  skyTitle: 'Christmas Wishes',
  theme: 'rose-gold'
});

export const THEME_PRESETS = Object.freeze({
  'rose-gold': {
    label: '香槟玫瑰金',
    treeColors: ['#fff4e4', '#f8d2a0', '#f6b1bd', '#eb88a4', '#ffd784'],
    ribbonColors: ['#ffe5ca', '#f9a8ba', '#ffd58c'],
    galaxyColors: ['#ffd479', '#ffb85c', '#ffe9b8', '#f2a47a'],
    starColor: '#ffe18c',
    titleColor: '#f4d898'
  },
  'frost-aurora': {
    label: '极光冰蓝',
    treeColors: ['#f2fbff', '#b3e6ff', '#7ac7ff', '#9af5e3', '#dcecff'],
    ribbonColors: ['#e0f7ff', '#8be4ff', '#c6b8ff'],
    galaxyColors: ['#7ec8ff', '#9cf2e6', '#d8f3ff', '#6aa3f7'],
    starColor: '#e0f6ff',
    titleColor: '#cbeeff'
  },
  'classic-gold': {
    label: '经典暖金',
    treeColors: ['#fff8e6', '#ffde8a', '#f5bc58', '#e8953a', '#ffe8b6'],
    ribbonColors: ['#fff2cc', '#ffd166', '#ff9f4a'],
    galaxyColors: ['#ffcf6b', '#f2a541', '#ffe8a8', '#d97e2e'],
    starColor: '#ffea9f',
    titleColor: '#ffe099'
  }
});

const STORAGE_KEY = 'winter-letter:settings:v1';
const DB_NAME = 'winter-letter-db';
const DB_VERSION = 1;
const STORE_PHOTOS = 'photos';

function encodeBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64Url(b64) {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function loadLetterSettings() {
  // Priority 1: URL hash (#w=...)
  try {
    const hash = window.location.hash || '';
    const match = hash.match(/w=([A-Za-z0-9\-_]+)/);
    if (match) {
      const parsed = JSON.parse(decodeBase64Url(match[1]));
      return sanitizeLetter(parsed);
    }
  } catch (_) {
    // Ignore malformed share hash
  }

  // Priority 2: localStorage
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return sanitizeLetter(JSON.parse(raw));
    }
  } catch (_) {
    // Ignore storage issues
  }

  return { ...DEFAULT_LETTER };
}

export function sanitizeLetter(input = {}) {
  const theme = THEME_PRESETS[input.theme] ? input.theme : DEFAULT_LETTER.theme;
  return {
    salutation: typeof input.salutation === 'string' && input.salutation.trim() ? input.salutation.slice(0, 40) : DEFAULT_LETTER.salutation,
    body: typeof input.body === 'string' && input.body.trim() ? input.body.slice(0, 360) : DEFAULT_LETTER.body,
    signature: typeof input.signature === 'string' && input.signature.trim() ? input.signature.slice(0, 40) : DEFAULT_LETTER.signature,
    date: typeof input.date === 'string' && input.date.trim() ? input.date.slice(0, 24) : DEFAULT_LETTER.date,
    skyTitle: typeof input.skyTitle === 'string' && input.skyTitle.trim() ? input.skyTitle.slice(0, 40) : DEFAULT_LETTER.skyTitle,
    theme
  };
}

export function saveLetterSettings(settings) {
  const clean = sanitizeLetter(settings);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch (_) {
    // Ignore quota errors
  }
  return clean;
}

export function buildShareUrl(settings) {
  const clean = sanitizeLetter(settings);
  const encoded = encodeBase64Url(JSON.stringify(clean));
  const url = new URL(window.location.href);
  url.hash = `w=${encoded}`;
  return url.toString();
}

function openPhotoDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PHOTOS)) {
        db.createObjectStore(STORE_PHOTOS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadSavedPhotos() {
  try {
    const db = await openPhotoDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PHOTOS, 'readonly');
      const store = tx.objectStore(STORE_PHOTOS);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = Array.isArray(req.result) ? req.result : [];
        items.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (_) {
    return [];
  }
}

export async function saveAllPhotos(photos) {
  try {
    const db = await openPhotoDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PHOTOS, 'readwrite');
      const store = tx.objectStore(STORE_PHOTOS);
      store.clear();
      photos.forEach((p, idx) => {
        store.put({
          id: p.id,
          caption: p.caption || `冬日记忆 ${idx + 1}`,
          stamp: p.stamp || 'WINTER MEMORY',
          dataUrl: p.dataUrl,
          isDefault: Boolean(p.isDefault),
          order: idx
        });
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (_) {
    // Graceful no-op if IndexedDB is blocked
  }
}
