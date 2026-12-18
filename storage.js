// storage.js — 100% local, zero Google Login, zero URL-based user switching

const PROFILES_INDEX_KEY = 'the_hunt_profiles_index_v1';
const PROFILE_PREFIX = 'the_hunt_profile_';

let activeProfile = null;

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function generateId() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10);
}

function normalizeName(name) {
  return String(name || '').trim().replace(/\s+/g, ' ');
}

function isValidPin(pin) {
  return /^\d{4}$/.test(String(pin));
}

async function hashPin(pin) {
  const data = new TextEncoder().encode('the_hunt_salt:' + pin);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function defaultDailyTasks() {
  return [
    { id: 'solo_win', label: 'Eliminate 1 Traitor in Solo Mode', xp: 50, done: false },
    { id: 'death_zone', label: 'Spot a killer in a Marked Death Zone', xp: 30, done: false },
    { id: 'friends_match', label: 'Complete a Play with Friends match', xp: 40, done: false }
  ];
}

function defaultProfile(name, pinHash = null) {
  return {
    id: generateId(),
    name: normalizeName(name).slice(0, 16) || 'Player',
    pinHash,
    unlockedLevel: 1,
    wins: 0,
    xp: 0,
    dailyDate: todayKey(),
    dailyTasks: defaultDailyTasks(),
    loadout: {
      charId: 'vanguard',
      weaponId: 'rifle',
      armorColor: '#2d4a7a',
      visorColor: '#64ffda'
    },
    settings: {
      sound: false,
      vibrate: true,
      contrast: false,
      forceTouch: false
    }
  };
}

function getIndex() {
  try {
    return JSON.parse(localStorage.getItem(PROFILES_INDEX_KEY)) || [];
  } catch {
    return [];
  }
}

function saveIndex(list) {
  localStorage.setItem(PROFILES_INDEX_KEY, JSON.stringify(list));
}

function ensureDailyReset(profile) {
  if (profile.dailyDate !== todayKey()) {
    profile.dailyDate = todayKey();
    profile.dailyTasks = defaultDailyTasks();
  }
  return profile;
}

if (window.location.search || window.location.hash) {
  window.history.replaceState({}, document.title, window.location.pathname);
}

const HuntStorage = {
  listProfiles() {
    return getIndex().map(({ id, name, hasPin }) => ({ id, name, hasPin }));
  },

  async createProfile(rawName, rawPin = '') {
    const cleanName = normalizeName(rawName);
    if (cleanName.length < 2) {
      return { ok: false, error: 'Enter a valid name (at least 2 non-space characters).' };
    }

    const index = getIndex();
    const duplicate = index.some(
      p => normalizeName(p.name).toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      return { ok: false, error: 'That name is already taken.' };
    }

    const pinStr = String(rawPin);
    if (pinStr.length > 0 && !isValidPin(pinStr)) {
      return { ok: false, error: 'PIN must be exactly 4 digits (no spaces).' };
    }

    const pinHash = pinStr ? await hashPin(pinStr) : null;
    const profile = defaultProfile(cleanName, pinHash);

    index.push({ id: profile.id, name: profile.name, hasPin: Boolean(pinHash) });
    saveIndex(index);

    localStorage.setItem(PROFILE_PREFIX + profile.id, JSON.stringify(profile));
    activeProfile = profile;
    return { ok: true, profile: this.getSafeProfile() };
  },

  async unlockProfile(rawId, rawPin = '') {
    const id = String(rawId || '');
    if (!id || /\s/.test(id)) {
      return { ok: false, error: 'Invalid profile ID.' };
    }

    const exists = getIndex().some(p => p.id === id);
    if (!exists) {
      return { ok: false, error: 'Profile not found.' };
    }

    const raw = localStorage.getItem(PROFILE_PREFIX + id);
    if (!raw) return { ok: false, error: 'Profile data missing.' };

    const profile = JSON.parse(raw);
    if (profile.pinHash) {
      const pinStr = String(rawPin);
      if (!isValidPin(pinStr)) {
        return { ok: false, error: 'Enter a valid 4-digit PIN (no spaces).' };
      }
      const attempt = await hashPin(pinStr);
      if (attempt !== profile.pinHash) {
        return { ok: false, error: 'Incorrect PIN.' };
      }
    }

    ensureDailyReset(profile);
    activeProfile = profile;
    this.save();
    return { ok: true, profile: this.getSafeProfile() };
  },

  lockActiveProfile() {
    activeProfile = null;
  },

  getSafeProfile() {
    if (!activeProfile) return null;
    const { pinHash, ...safe } = activeProfile;
    return safe;
  },

  save() {
    if (!activeProfile) return;
    localStorage.setItem(PROFILE_PREFIX + activeProfile.id, JSON.stringify(activeProfile));
  },

  completeTask(taskId) {
    if (!activeProfile) return;
    ensureDailyReset(activeProfile);
    const task = activeProfile.dailyTasks.find(t => t.id === taskId);
    if (task && !task.done) {
      task.done = true;
      activeProfile.xp += task.xp;
      this.save();
    }
  },

  updateLoadout(newLoadout) {
    if (!activeProfile) return;
    activeProfile.loadout = { ...activeProfile.loadout, ...newLoadout };
    this.save();
  },

  updateSettings(newSettings) {
    if (!activeProfile) return;
    activeProfile.settings = { ...activeProfile.settings, ...newSettings };
    this.save();
  },

  recordLevelWin(level) {
    if (!activeProfile) return;
    activeProfile.wins += 1;
    activeProfile.unlockedLevel = Math.max(activeProfile.unlockedLevel, level + 1);
    this.completeTask('solo_win');
    this.save();
  },

  deleteActiveProfile() {
    if (!activeProfile) return;
    const id = activeProfile.id;
    localStorage.removeItem(PROFILE_PREFIX + id);
    saveIndex(getIndex().filter(p => p.id !== id));
    activeProfile = null;
  }
};

window.HuntStorage = HuntStorage;
