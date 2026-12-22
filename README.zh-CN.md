[English](README.md) | 简体中文

# 星藏 StarStash

输入任意 GitHub 用户名或主页链接，把对方的公开 Star 收藏整理成分区、语言和时间轴来浏览，点开任意项目看完整详情。纯静态、无后端、无构建步骤、无第三方依赖，沿用安静的纸张质感与深色模式。

名字取自 `git stash`：先把有用的项目藏起来，需要时再翻出来。界面参考 [HelloGitHub](https://hellogithub.com/) 的三栏信息结构。

![预览](preview.zh-CN.png)

## 打开

直接双击 `index.html` 即可，也可以用 Makefile 起一个本地静态服务：

```bash
make dev        # 前台启动，Ctrl+C 停止
make dev-bg     # 后台启动
make stop       # 停止 4173 端口
make open       # 打开浏览器
make status     # 查看端口状态
```

默认端口 `4173`，换端口用 `make dev PORT=8080`。不想用 make 的话，等价命令是：

```bash
python3 -m http.server 4173
# http://localhost:4173
```

## 使用

在首页输入 GitHub 用户名、`@username`、`github.com/username` 或个人主页链接，页面会拉取该用户的公开 Star 收藏。

- 路由使用 hash：`#u=<username>` 是某个用户的收藏页，`#u=<username>&repo=<owner/name>` 会同时打开详情抽屉；可以直接分享链接，浏览器后退键可以返回上一个页面
- **收藏分区**：按关键词自动分成英语学习、AI & LLM、开发工具、前端、后端、数据、独立开发、资源教程、生活趣味、安全、Apple 生态等分区；每个项目只归入一个主分类，按加权关键词信号选出（名称 / Topics > 语言 > 描述）
- **搜索**：`/` 聚焦，搜仓库名、作者、简介、Topics
- **排序**：最近 Star / 星数最高 / 最近更新 / 最早 Star
- **时间筛选**：近 7 天、30 天、一年
- **详情抽屉**：完整简介、Topics、Stars / Forks / Issues、收藏时间、许可证、主页
- **随机考古**：从当前筛选里随机翻一个项目
- **页面语言**：默认英文，页面上有中英文切换按钮，选择记在 `localStorage` 的 `starstash-lang`
- **深色模式**：记住你的选择
- **刷新**：重新从 GitHub 拉取；失败时保留已加载的数据并提示

## 限额与隐私

- 只调用 GitHub 公开接口，不需要登录，也不使用任何 token。
- 未登录请求按 IP 限额每小时 60 次。页面优先读取浏览器本地缓存（`localStorage`），只有首次查看某个用户或点击「刷新」时才会请求，分页按顺序串行拉取。收藏超过约 6000 个的账号一次可能拉不完，页面会提示只加载了部分收藏；遇到限额会显示恢复时间。
- 拉取到的数据只存在访问者自己的浏览器里，不会上传到其他服务器。刷新失败时保留已有数据；清除浏览器站点数据后需要重新拉取。
- 页面只读公开收藏，不包含登录、私有仓库或任何写操作。

## 测试

```bash
node --test tests/*.test.js
```

也可以用 `make test`。

## 结构

```
index.html             页面骨架与各状态视图
styles.css             全部样式（纸张质感 / 深色模式 / 响应式）
app.js                 路由、页面状态、筛选、排序、搜索、详情抽屉
lib/classify.js        数据清洗、自动分区与统计
lib/github.js          用户名解析、公开接口拉取、分页与限流处理
lib/cache.js           浏览器本地缓存（localStorage）
lib/i18n.js            页面文案与中英文切换（浏览器和 Node 共用）
tests/                 单元测试（虚构数据）
docs/v1-design.md      V1.0 设计与模块接口
docs/ROADMAP.md        路线图
```

## 想改的话

- **分区规则**：编辑 `lib/classify.js` 里 `GROUPS` 的关键词
- **配色 / 字体**：`styles.css` 顶部的 CSS 变量
- **每批加载数量**：`app.js` 里的 `BATCH = 60`
- **页面语言**：默认英文，页面上可切换中文；文案在 `lib/i18n.js`，选择记在 `localStorage` 的 `starstash-lang`
- **后续计划**：见 [docs/ROADMAP.md](docs/ROADMAP.md)

如果以后想放到 GitHub Pages，直接把整个目录推到仓库并开启 Pages 即可；`index.html` 用相对路径，无需构建步骤。
