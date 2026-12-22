[English](v1-design.md) | 简体中文

# V1.0 设计：公开收藏浏览器

## 约束

- 纯静态：没有后端、没有构建步骤、没有第三方依赖。
- 双击 `index.html`（`file://`）也能用，所以只用普通 `<script>`，不用 ES module。
- 只调用 GitHub 公开接口，不使用任何 token。
- 仓库里不放任何个人数据。测试数据一律虚构。
- 沿用现有的纸张质感、深色模式和响应式样式。

## GitHub 接口

`GET https://api.github.com/users/{username}/starred?per_page=100&page=N`，
请求头 `Accept: application/vnd.github.star+json`（返回 `{starred_at, repo}`）。

- 浏览器可直接跨域调用。
- 未认证限额：每个 IP 每小时 60 次。所以缓存优先，只有用户点「刷新」才重新拉取。
- 分页看 `Link` 响应头（`rel="next"` / `rel="last"`），串行请求。
- 限流：状态 403/429 且 `x-ratelimit-remaining: 0`（`x-ratelimit-reset` 为秒级时间戳），或带 `retry-after`。
- 404：用户不存在。

## 模块

每个模块挂到 `window.StarStash.<名字>`，同时支持 Node `require`（给测试用）：

```js
(function (root) {
  'use strict';
  const api = { /* ... */ };
  root.StarStash = root.StarStash || {};
  root.StarStash.NAME = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
```

页面加载顺序：`lib/classify.js` → `lib/github.js` → `lib/cache.js` → `app.js`。

### `lib/classify.js`（`StarStash.classify`）

```
GROUPS                         分区定义 [{key, name, icon, keywords}]
buildData(items, {now} = {})   -> {meta, repos}
```

- `items`：接口返回的 `{starred_at, repo}` 数组（多页已拼平）。
- 行为与原 `scripts/build-data.mjs` 一致：按 `repo.id` 去重、按加权关键词给每个仓库分配唯一主分类（名称/full_name 3、topics 3、language 2、描述 1；同分先比命中关键词数，再按 `GROUPS` 顺序）、按 `starred_at` 倒序、同样的字段。
- `repo.private === true` 的条目直接丢弃。
- `meta`：`classifierVersion, generatedAt, count, totalStars, languages, topLanguages, starredLast7d, starredLast30d, groups, otherCount, topics`；各分区计数只统计主分类，因此加总等于 `count`；时间相关值以 `now`（毫秒，默认 `Date.now()`）为基准。

### `lib/github.js`（`StarStash.github`）

```
parseUsername(input) -> string | null
fetchStars(username, {fetchImpl, onProgress, signal, maxPages} = {})
  -> Promise<{items, complete, resetAt}>
```

- `parseUsername` 接受 `name`、`@name`、`github.com/name`、`https://github.com/name?tab=stars`、
  `https://github.com/stars/name`；其他域名或非法字符返回 `null`。
  合法用户名：`/^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/`。
- `onProgress({page, totalPages, count})` 每拿到一页调用一次；`totalPages` 未知时为 `null`。
- 抛出的错误带 `code`：`invalid-username`、`not-found`、`rate-limited`（带 `resetAt` 毫秒）、`network`、`server`。
- 第 1 页就失败 → 抛错。第 2 页起失败（限流、网络、服务端）→ 返回已拿到的部分，`complete: false`，限流时带 `resetAt`。
- 达到 `maxPages` 且还有下一页 → `complete: false`。
- 取消（`signal`）时抛出 `name === 'AbortError'` 的错误，不返回部分结果。

### `lib/cache.js`（`StarStash.cache`）

```
create(storage, {maxUsers = 5} = {}) -> {
  get(username)          -> {username, data, savedAt, complete, resetAt} | null
  set(username, entry)   -> boolean        entry: {data, savedAt, complete, resetAt}
  remove(username)
  list()                 -> [{username, savedAt, count}]  最近保存的在前
}
```

- `storage` 是 `localStorage` 形状的对象（`getItem/setItem/removeItem`），可能为 `null` 或每次调用都抛错；缓存失败不能影响页面使用。
- 用户名不区分大小写。键名前缀 `starstash:v1:`。
- 超过 `maxUsers` 或写入超出配额时，淘汰最久未保存的其他用户后重试；仍放不下返回 `false`。
- 不保存以 `_` 开头的字段（页面会在 repo 上挂 `_blob` 搜索缓存）。
- 读到损坏的 JSON 返回 `null` 并清掉该键。

## 页面

路由用 hash，任何静态托管都能用：

- `#u=<username>`：某人的收藏
- `#u=<username>&repo=<owner/name>`：同时打开详情抽屉
- 没有 `u`：首页

状态：

| 状态 | 内容 |
|---|---|
| 首页 | 用户名输入框、示例账号（`ruanyf`、`yyx990803`、`antfu`）、最近看过（来自缓存）、限额和隐私说明 |
| 加载中 | 「第 n / N 页 · 已获取 X 个」、取消按钮 |
| 出错 | 按 `code` 给出说明；限流显示恢复时间；可重试或返回首页 |
| 没有收藏 | 说明该用户没有公开收藏（或资料设为私密） |
| 已加载 | 现有三栏界面；标题「<username> 的 Star 收藏」；刷新、换个用户 |

- 有缓存就直接渲染，不发请求。刷新失败时保留原有数据并提示。
- `complete: false` 时显示「只加载了部分收藏」，限流时附恢复时间。
- 切换用户时取消上一个请求，旧请求的结果不得覆盖新页面。
- 切换用户可用浏览器后退键返回。
- 页面上不出现任何写死的个人账号。
- 页面默认英文，可通过页面上的切换按钮改为简体中文，选择记在 `localStorage` 的 `starstash-lang`；文案与切换由 `lib/i18n.js` 提供。

## 不做（留给 V2）

登录、私有仓库、写操作、云同步、超过限额后的断点续传。
未认证限额决定了收藏超过约 6000 个的账号一次拉不完。

## 被移除的部分

页面不再读取 `data/repos.js`，原来依赖 `gh` 的 `scripts/refresh.sh` 和 `scripts/build-data.mjs` 随之删除，分区规则迁到 `lib/classify.js`。需要找回时看首个提交。
