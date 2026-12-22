(function (root) {
  'use strict';

  const PREFIX = 'starstash:v1:';
  const INDEX_KEY = PREFIX + '_index';

  function normalizeUsername(username) {
    return typeof username === 'string' ? username.toLowerCase() : '';
  }

  function isFiniteNumber(value) {
    return typeof value === 'number' && Number.isFinite(value);
  }

  function toEntry(parsed, fallbackUsername) {
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    if (!Object.prototype.hasOwnProperty.call(parsed, 'data')) return null;
    return {
      username: typeof parsed.username === 'string' && parsed.username
        ? parsed.username
        : (fallbackUsername || ''),
      data: parsed.data,
      savedAt: isFiniteNumber(parsed.savedAt) ? parsed.savedAt : 0,
      complete: parsed.complete === true,
      resetAt: parsed.resetAt === undefined ? null : parsed.resetAt
    };
  }

  function countData(data) {
    if (Array.isArray(data)) return data.length;
    if (!data || typeof data !== 'object') return 0;
    if (Array.isArray(data.repos)) return data.repos.length;
    if (isFiniteNumber(data.count)) return data.count;
    if (data.meta && isFiniteNumber(data.meta.count)) return data.meta.count;
    return 0;
  }

  function create(storage, options) {
    const opts = options && typeof options === 'object' ? options : {};
    const maxUsers = isFiniteNumber(opts.maxUsers)
      ? Math.max(0, Math.floor(opts.maxUsers))
      : 5;

    let canEnumerate = false;
    if (storage) {
      try {
        canEnumerate = typeof storage.key === 'function' && typeof storage.length === 'number';
      } catch (err) {
        canEnumerate = false;
      }
    }

    function safeGet(key) {
      if (!storage) return null;
      try {
        const raw = storage.getItem(key);
        return typeof raw === 'string' ? raw : null;
      } catch (err) {
        return null;
      }
    }

    function safeSet(key, value) {
      try {
        storage.setItem(key, value);
        return true;
      } catch (err) {
        return false;
      }
    }

    function safeRemove(key) {
      if (!storage) return false;
      try {
        storage.removeItem(key);
        return true;
      } catch (err) {
        return false;
      }
    }

    // Fallback index for storages that expose only getItem/setItem/removeItem.
    function readIndex() {
      const raw = safeGet(INDEX_KEY);
      if (raw === null) return [];
      try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        const seen = new Set();
        const names = [];
        for (const item of parsed) {
          if (typeof item === 'string' && item && !seen.has(item)) {
            seen.add(item);
            names.push(item);
          }
        }
        return names;
      } catch (err) {
        return [];
      }
    }

    function writeIndex(names) {
      return safeSet(INDEX_KEY, JSON.stringify(names));
    }

    function addToIndex(norm) {
      const names = readIndex();
      if (names.indexOf(norm) === -1) {
        names.push(norm);
        return writeIndex(names);
      }
      return true;
    }

    function dropFromIndex(norm) {
      const names = readIndex();
      const next = names.filter(function (item) { return item !== norm; });
      if (next.length !== names.length) writeIndex(next);
    }

    function enumerateKeys() {
      if (!storage) return [];
      if (canEnumerate) {
        const keys = [];
        try {
          const count = storage.length;
          for (let i = 0; i < count; i++) {
            let key;
            try {
              key = storage.key(i);
            } catch (err) {
              break;
            }
            if (typeof key === 'string' && key.indexOf(PREFIX) === 0 && key !== INDEX_KEY) {
              keys.push(key);
            }
          }
        } catch (err) {
          // ignore enumeration failures
        }
        return keys;
      }
      const keys = [];
      const names = readIndex();
      for (const norm of names) {
        const key = PREFIX + norm;
        if (key !== INDEX_KEY) keys.push(key);
      }
      return keys;
    }

    function forgetKey(key, norm) {
      safeRemove(key);
      if (!canEnumerate) dropFromIndex(norm);
    }

    function getUserEntries() {
      const entries = [];
      const keys = enumerateKeys();
      for (const key of keys) {
        if (key === INDEX_KEY) continue;
        const norm = key.slice(PREFIX.length);
        if (!norm) continue;
        const raw = safeGet(key);
        if (raw === null) continue;
        let parsed;
        try {
          parsed = JSON.parse(raw);
        } catch (err) {
          forgetKey(key, norm);
          continue;
        }
        const stored = toEntry(parsed, norm);
        if (!stored) {
          forgetKey(key, norm);
          continue;
        }
        entries.push({ key: key, norm: norm, entry: stored });
      }
      return entries;
    }

    function removeEntry(item) {
      forgetKey(item.key, item.norm);
    }

    function get(username) {
      if (!storage) return null;
      const norm = normalizeUsername(username);
      if (!norm) return null;
      const key = PREFIX + norm;
      const raw = safeGet(key);
      if (raw === null) return null;
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (err) {
        forgetKey(key, norm);
        return null;
      }
      const stored = toEntry(parsed, username);
      if (!stored) {
        forgetKey(key, norm);
        return null;
      }
      return {
        username: stored.username,
        data: stored.data,
        savedAt: stored.savedAt,
        complete: stored.complete,
        resetAt: stored.resetAt
      };
    }

    function set(username, entry) {
      if (!storage || maxUsers < 1) return false;
      const norm = normalizeUsername(username);
      if (!norm || !entry || typeof entry !== 'object') return false;

      const payload = {
        username: username,
        data: entry.data === undefined ? null : entry.data,
        savedAt: isFiniteNumber(entry.savedAt) ? entry.savedAt : Date.now(),
        complete: entry.complete === true,
        resetAt: entry.resetAt === undefined ? null : entry.resetAt
      };

      let raw;
      try {
        raw = JSON.stringify(payload, function (prop, value) {
          return prop.charAt(0) === '_' ? undefined : value;
        });
      } catch (err) {
        return false;
      }
      if (typeof raw !== 'string') return false;

      const key = PREFIX + norm;

      // Enforce maxUsers before writing: drop the least recently saved others.
      const current = getUserEntries();
      const others = current
        .filter(function (item) { return item.norm !== norm; })
        .sort(function (a, b) { return a.entry.savedAt - b.entry.savedAt; });
      const allowedOthers = maxUsers - 1;
      while (others.length > allowedOthers) {
        removeEntry(others.shift());
      }

      const attempted = new Set();
      while (true) {
        if (safeSet(key, raw)) {
          if (!canEnumerate && !addToIndex(norm)) {
            safeRemove(key);
            return false;
          }
          return true;
        }

        const remaining = getUserEntries()
          .filter(function (item) {
            return item.norm !== norm && !attempted.has(item.key);
          })
          .sort(function (a, b) { return a.entry.savedAt - b.entry.savedAt; });
        if (!remaining.length) return false;

        const victim = remaining[0];
        attempted.add(victim.key);
        removeEntry(victim);
      }
    }

    function remove(username) {
      if (!storage) return;
      const norm = normalizeUsername(username);
      if (!norm) return;
      forgetKey(PREFIX + norm, norm);
    }

    function list() {
      if (!storage) return [];
      return getUserEntries()
        .map(function (item) {
          return {
            username: item.entry.username,
            savedAt: item.entry.savedAt,
            count: countData(item.entry.data)
          };
        })
        .sort(function (a, b) { return b.savedAt - a.savedAt; });
    }

    return { get: get, set: set, remove: remove, list: list };
  }

  const api = { create: create };
  root.StarStash = root.StarStash || {};
  root.StarStash.cache = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
