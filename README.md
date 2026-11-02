# 星藏 StarStash

把你的 GitHub Star 收进一个私人 stash。988 个收藏按分区、语言、星标时间和星数浏览，点开任意项目看完整详情。

名字取自 `git stash`：先把有用的项目藏起来，需要时再翻出来。界面参考 [HelloGitHub](https://hellogithub.com/) 的三栏信息结构，换成更安静的纸张质感。纯静态、无后端、无追踪，数据只保存在本地。

![预览](preview.png)

## 打开

直接双击 `index.html` 即可，或者用 Makefile：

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

## 刷新数据

需要已登录的 [GitHub CLI](https://cli.github.com/)：

```bash
gh auth login          # 只需第一次
bash scripts/refresh.sh
```

脚本会通过 GitHub API 拉取你的全部公开 Star（带 `starred_at`），然后重建 `data/repos.js`。

## 能做什么

- **收藏分区**：按关键词自动分成英语学习、AI & LLM、开发工具、前端、后端、数据、独立开发、资源教程、生活趣味、安全、Apple 生态等分区（一个项目可属于多个分区）
- **搜索**：`/` 聚焦，搜仓库名、作者、简介、Topics
- **排序**：最近 Star / 星数最高 / 最近更新 / 最早 Star
- **时间筛选**：近 7 天、30 天、一年
- **详情抽屉**：完整简介、Topics、Stars / Forks / Issues、收藏时间、许可证、主页，支持 `#repo=owner/name` 深链
- **随机考古**：从当前筛选里随机翻一个项目
- **深色模式**：记住你的选择

## 结构

```
index.html            页面骨架
styles.css            全部样式（纸张质感 / 深色模式 / 响应式）
app.js                筛选、排序、搜索、详情抽屉
data/repos.js         生成的静态数据（window.STARSTASH_DATA）
data/pages.json       GitHub API 原始响应（刷新时生成）
scripts/refresh.sh    拉取 + 重建
scripts/build-data.mjs  数据清洗与自动分区
```

## 想改的话

- **分区规则**：编辑 `scripts/build-data.mjs` 顶部的 `groups`，改关键词后重新运行 `node scripts/build-data.mjs`
- **配色 / 字体**：`styles.css` 顶部的 CSS 变量
- **每批加载数量**：`app.js` 里的 `BATCH = 60`

如果以后想放到 GitHub Pages，直接把整个目录推到仓库并开启 Pages 即可；`index.html` 用相对路径，无需构建步骤。
