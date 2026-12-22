English | [简体中文](v1-design.zh-CN.md)

# V1.0 Design: Public Stars Browser

## Constraints

- Fully static: no backend, no build step, no third-party dependencies.
- Must work when `index.html` is opened directly (`file://`), so use plain `<script>` tags rather than ES modules.
- Only the public GitHub API is used, with no token.
- No personal data is stored in the repository. All test data is fictional.
- Keep the existing paper texture, dark mode, and responsive styles.

## GitHub API

`GET https://api.github.com/users/{username}/starred?per_page=100&page=N`,
with the header `Accept: application/vnd.github.star+json` (returns `{starred_at, repo}`).

- Browsers can call it cross-origin directly.
- Unauthenticated limit: 60 requests per hour per IP. So caching comes first; data is only refetched when the user clicks "Refresh".
- Pagination follows the `Link` response header (`rel="next"` / `rel="last"`), with requests made serially.
- Rate limiting: status 403/429 with `x-ratelimit-remaining: 0` (`x-ratelimit-reset` is a Unix timestamp in seconds), or a `retry-after` header.
- 404: the user does not exist.

## Modules

Each module attaches to `window.StarStash.<name>` and also supports Node `require` (for tests):

```js
(function (root) {
  'use strict';
  const api = { /* ... */ };
  root.StarStash = root.StarStash || {};
  root.StarStash.NAME = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
```

Page load order: `lib/classify.js` → `lib/github.js` → `lib/cache.js` → `app.js`.

### `lib/classify.js` (`StarStash.classify`)

```
GROUPS                         Category definitions [{key, name, icon, keywords}]
buildData(items, {now} = {})   -> {meta, repos}
```

- `items`: the array of `{starred_at, repo}` returned by the API (with pages already flattened).
- Same behavior as the former `scripts/build-data.mjs`: deduplicate by `repo.id`, assign one primary category per repository using weighted keyword matches (name/full_name 3, topics 3, language 2, description 1; ties break by hit count, then `GROUPS` order), sort by `starred_at` descending, and keep the same fields.
- Entries with `repo.private === true` are dropped.
- `meta`: `classifierVersion, generatedAt, count, totalStars, languages, topLanguages, starredLast7d, starredLast30d, groups, otherCount, topics`; group counts use primary categories only, so they sum to `count`; time-relative values are based on `now` (milliseconds, defaulting to `Date.now()`).

### `lib/github.js` (`StarStash.github`)

```
parseUsername(input) -> string | null
fetchStars(username, {fetchImpl, onProgress, signal, maxPages} = {})
  -> Promise<{items, complete, resetAt}>
```

- `parseUsername` accepts `name`, `@name`, `github.com/name`, `https://github.com/name?tab=stars`, and `https://github.com/stars/name`; other domains or invalid characters return `null`.
  Valid usernames match `/^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/`.
- `onProgress({page, totalPages, count})` is called once per page received; `totalPages` is `null` when unknown.
- Thrown errors carry a `code`: `invalid-username`, `not-found`, `rate-limited` (with `resetAt` in milliseconds), `network`, `server`.
- Failure on page 1 throws. Failure from page 2 onward (rate limit, network, server) returns the portion already fetched with `complete: false`, including `resetAt` when rate-limited.
- Reaching `maxPages` while another page exists gives `complete: false`.
- Cancellation (`signal`) throws an error with `name === 'AbortError'` and does not return partial results.

### `lib/cache.js` (`StarStash.cache`)

```
create(storage, {maxUsers = 5} = {}) -> {
  get(username)          -> {username, data, savedAt, complete, resetAt} | null
  set(username, entry)   -> boolean        entry: {data, savedAt, complete, resetAt}
  remove(username)
  list()                 -> [{username, savedAt, count}]  most recently saved first
}
```

- `storage` is an object shaped like `localStorage` (`getItem/setItem/removeItem`); it may be `null` or throw on every call. Cache failures must not affect page usage.
- Usernames are case-insensitive. Key prefix: `starstash:v1:`.
- When `maxUsers` is exceeded or a write goes over quota, evict the least recently saved other user and retry; if it still does not fit, return `false`.
- Fields starting with `_` are not stored (the page attaches `_blob` to repos as a search cache).
- Corrupt JSON returns `null` and removes that key.

## Page

Routing uses hashes so it works on any static host:

- `#u=<username>`: a user's stars
- `#u=<username>&repo=<owner/name>`: also opens the detail drawer
- No `u`: home page

States:

| State | Content |
|---|---|
| Home | Username input, example accounts (`ruanyf`, `yyx990803`, `antfu`), recently viewed (from cache), rate-limit and privacy notes |
| Loading | "Page n / N · X fetched", cancel button |
| Error | Explanation by `code`; rate limits show the reset time; retry or return home |
| No stars | Explains that the user has no public stars (or has set their profile to private) |
| Loaded | The existing three-column interface; heading "<username>'s Starred Repositories"; refresh and switch user |

- If cached data exists, render it directly without a request. If a refresh fails, keep the existing data and show a notice.
- When `complete: false`, show "Only some stars were loaded", with the reset time when rate-limited.
- Switching users cancels the previous request; results from an old request must not overwrite the new page.
- The browser Back button returns when switching users.
- No personal account is hardcoded in the page.

The page defaults to English and can be switched to Simplified Chinese with the toggle button on the page; the choice is stored in `localStorage` under `starstash-lang`. UI strings and switching are provided by `lib/i18n.js`.

## Out of scope (left for V2)

Login, private repositories, write operations, cloud sync, and resume-after-partial-fetch beyond the rate limit.
The unauthenticated rate limit means accounts with more than about 6,000 stars cannot be fetched in one pass.

## Removed parts

The page no longer reads `data/repos.js`. The former `scripts/refresh.sh` (which depended on `gh`) and `scripts/build-data.mjs` were removed along with it, and the category rules moved to `lib/classify.js`. To recover them, see the first commit.
