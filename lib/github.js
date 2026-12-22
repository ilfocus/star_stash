(function (root) {
  'use strict';

  const API_BASE = 'https://api.github.com';
  const ACCEPT = 'application/vnd.github.star+json';
  const USERNAME_RE = /^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/;

  function makeError(code, message, extra) {
    const err = new Error(message);
    err.code = code;
    if (extra) {
      for (const key of Object.keys(extra)) {
        if (extra[key] !== undefined) err[key] = extra[key];
      }
    }
    return err;
  }

  function abortError() {
    if (typeof DOMException === 'function') {
      try {
        return new DOMException('Request aborted', 'AbortError');
      } catch (_) {
        // Fall back to a plain Error
      }
    }
    const err = new Error('Request aborted');
    err.name = 'AbortError';
    return err;
  }

  function isAbort(err, signal) {
    return Boolean((signal && signal.aborted) || (err && err.name === 'AbortError'));
  }

  function checkAbort(signal) {
    if (signal && signal.aborted) throw abortError();
  }

  function parseUsername(input) {
    if (typeof input !== 'string') return null;
    let value = input.trim();
    if (!value) return null;
    if (value.charAt(0) === '@') value = value.slice(1);

    let candidate = value;
    const hasScheme = /^https?:\/\//i.test(value);
    const looksLikeGitHubHost = /^(?:www\.)?github\.com(?:\/|$)/i.test(value);
    if (hasScheme || looksLikeGitHubHost) {
      let url;
      try {
        url = new URL(hasScheme ? value : 'https://' + value);
      } catch (_) {
        return null;
      }
      if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
      const host = url.hostname.toLowerCase();
      if (host !== 'github.com' && host !== 'www.github.com') return null;
      const segments = url.pathname.split('/').filter(Boolean);
      if (segments.length === 1) {
        candidate = segments[0];
      } else if (segments.length === 2 && segments[0].toLowerCase() === 'stars') {
        candidate = segments[1];
      } else {
        return null;
      }
    } else if (/[/:?#]/.test(value)) {
      return null;
    }

    return USERNAME_RE.test(candidate) ? candidate : null;
  }

  function getHeader(headers, name) {
    if (!headers) return null;
    if (typeof headers.get === 'function') {
      const value = headers.get(name);
      return value == null ? null : value;
    }
    const lower = name.toLowerCase();
    for (const key of Object.keys(headers)) {
      if (key.toLowerCase() === lower) {
        return headers[key] == null ? null : headers[key];
      }
    }
    return null;
  }

  function parseLinkHeader(header) {
    const links = {};
    if (!header) return links;
    const parts = String(header).split(/,\s*(?=<)/);
    for (const part of parts) {
      const urlMatch = part.match(/<([^>]*)>/);
      if (!urlMatch) continue;
      const relMatch = part.match(/rel\s*=\s*(?:"([^"]+)"|([^;\s,]+))/i);
      if (!relMatch) continue;
      const rel = (relMatch[1] || relMatch[2] || '').trim().toLowerCase();
      if (rel) links[rel] = urlMatch[1];
    }
    return links;
  }

  function pageFromUrl(href) {
    if (!href) return null;
    try {
      const url = new URL(href, API_BASE);
      const raw = url.searchParams.get('page');
      if (raw && /^\d+$/.test(raw)) {
        const n = Number(raw);
        return n > 0 ? n : null;
      }
      return null;
    } catch (_) {
      const m = String(href).match(/[?&]page=(\d+)/);
      if (!m) return null;
      const n = Number(m[1]);
      return n > 0 ? n : null;
    }
  }

  function parseRetryAfter(raw) {
    const text = String(raw).trim();
    if (!text) return null;
    if (/^\d+$/.test(text)) return Date.now() + Number(text) * 1000;
    const parsed = Date.parse(text);
    return Number.isNaN(parsed) ? null : parsed;
  }

  function getRateLimit(res, status) {
    if (status !== 403 && status !== 429) return null;
    const remaining = getHeader(res.headers, 'x-ratelimit-remaining');
    const reset = getHeader(res.headers, 'x-ratelimit-reset');
    const retryAfter = getHeader(res.headers, 'retry-after');
    const remainingZero = remaining != null && String(remaining).trim() === '0';
    const hasRetryAfter = retryAfter != null && String(retryAfter).trim() !== '';
    if (status === 403 && !remainingZero && !hasRetryAfter) return null;

    let resetAt = null;
    if (hasRetryAfter) resetAt = parseRetryAfter(retryAfter);
    if (resetAt == null && reset != null && String(reset).trim() !== '') {
      const seconds = Number(reset);
      if (Number.isFinite(seconds)) resetAt = seconds * 1000;
    }
    return { resetAt };
  }

  function defaultFetch(url, init) {
    if (typeof root.fetch !== 'function') {
      throw new TypeError('fetch is not supported in this environment');
    }
    // Call it as a method of root so browsers don't throw "Illegal invocation" for a detached window.
    return root.fetch(url, init);
  }

  function failOrPartial(err, page, items) {
    if (page === 1 || err.code === 'not-found' || err.code === 'invalid-username') {
      throw err;
    }
    return {
      items,
      complete: false,
      resetAt: err.code === 'rate-limited' && typeof err.resetAt === 'number' ? err.resetAt : null
    };
  }

  async function fetchStars(username, options) {
    const opts = options || {};
    const { fetchImpl, onProgress, signal, maxPages } = opts;

    const normalized = typeof username === 'string' ? username.trim() : '';
    if (!USERNAME_RE.test(normalized)) {
      throw makeError('invalid-username', 'Invalid username format');
    }

    const fetcher = typeof fetchImpl === 'function' ? fetchImpl : defaultFetch;
    const limit = Number.isFinite(maxPages) && maxPages > 0 ? Math.floor(maxPages) : Infinity;
    const items = [];
    let page = 1;
    let totalPages = null;

    checkAbort(signal);

    while (true) {
      const url =
        API_BASE +
        '/users/' +
        encodeURIComponent(normalized) +
        '/starred?per_page=100&page=' +
        page;
      const init = { headers: { Accept: ACCEPT } };
      if (signal) init.signal = signal;

      let res;
      try {
        res = await fetcher(url, init);
      } catch (err) {
        if (isAbort(err, signal)) {
          if (err && err.name === 'AbortError') throw err;
          throw abortError();
        }
        return failOrPartial(
          makeError('network', 'Network request failed', { cause: err }),
          page,
          items
        );
      }
      checkAbort(signal);

      const status =
        typeof res.status === 'number' ? res.status : res.ok ? 200 : 0;
      const ok =
        typeof res.ok === 'boolean' ? res.ok : status >= 200 && status < 300;
      if (!ok) {
        const rateLimit = getRateLimit(res, status);
        let err;
        if (rateLimit) {
          err = makeError('rate-limited', 'GitHub API rate limit reached', {
            resetAt: rateLimit.resetAt,
            status
          });
        } else if (status === 404) {
          err = makeError('not-found', 'User not found', { status });
        } else {
          err = makeError('server', 'GitHub returned ' + status, { status });
        }
        return failOrPartial(err, page, items);
      }

      let data;
      try {
        data = await res.json();
      } catch (err) {
        if (isAbort(err, signal)) {
          if (err && err.name === 'AbortError') throw err;
          throw abortError();
        }
        return failOrPartial(makeError('server', 'Response could not be parsed', { status }), page, items);
      }
      checkAbort(signal);

      if (!Array.isArray(data)) {
        return failOrPartial(makeError('server', 'Response has an unexpected shape', { status }), page, items);
      }
      for (let i = 0; i < data.length; i += 1) items.push(data[i]);

      const links = parseLinkHeader(getHeader(res.headers, 'link'));
      if (links.last) {
        const lastPage = pageFromUrl(links.last);
        if (lastPage != null) totalPages = lastPage;
      }

      if (typeof onProgress === 'function') {
        onProgress({ page, totalPages, count: items.length });
      }
      checkAbort(signal);

      if (!links.next) {
        return { items, complete: true, resetAt: null };
      }
      if (page >= limit) {
        return { items, complete: false, resetAt: null };
      }
      page += 1;
      checkAbort(signal);
    }
  }

  const api = {
    parseUsername,
    fetchStars
  };

  root.StarStash = root.StarStash || {};
  root.StarStash.github = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
