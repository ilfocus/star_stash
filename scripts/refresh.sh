#!/usr/bin/env bash
# 重新抓取 GitHub Star 并重建 data/repos.js
set -euo pipefail
cd "$(dirname "$0")/.."

if ! command -v gh >/dev/null 2>&1; then
  echo "需要先安装 GitHub CLI: https://cli.github.com/" >&2
  exit 1
fi

if ! gh auth status >/dev/null 2>&1; then
  echo "GitHub CLI 未登录，请先运行: gh auth login" >&2
  exit 1
fi

echo "→ 拉取 starred 仓库（含 star 时间）…"
gh api \
  -H "Accept: application/vnd.github.star+json" \
  "user/starred?per_page=100" \
  --paginate --slurp > data/pages.json

echo "→ 生成静态数据…"
node scripts/build-data.mjs

echo "✓ 完成。打开 index.html 或运行: python3 -m http.server 4173"
