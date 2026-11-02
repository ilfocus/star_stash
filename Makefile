SHELL := /bin/bash
PORT ?= 4173
PYTHON ?= python3
URL := http://localhost:$(PORT)

.PHONY: help dev dev-bg stop refresh open status

help:
	@echo "星藏 StarStash"
	@echo ""
	@echo "  make dev       本地预览（前台运行，Ctrl+C 停止）"
	@echo "  make dev-bg    后台预览"
	@echo "  make stop      停止 $(PORT) 端口上的服务"
	@echo "  make refresh   重新拉取 GitHub Star 并重建数据"
	@echo "  make open      在浏览器打开 $(URL)"
	@echo "  make status    查看 $(PORT) 端口状态"
	@echo ""
	@echo "换端口：make dev PORT=8080"

dev:
	@if lsof -nP -iTCP:$(PORT) -sTCP:LISTEN >/dev/null 2>&1; then \
		echo "端口 $(PORT) 已在运行，直接访问 $(URL)"; \
		echo "如需重启：make stop && make dev"; \
	else \
		echo "→ $(URL)  （Ctrl+C 停止）"; \
		exec $(PYTHON) -m http.server $(PORT); \
	fi

dev-bg:
	@if lsof -nP -iTCP:$(PORT) -sTCP:LISTEN >/dev/null 2>&1; then \
		echo "端口 $(PORT) 已在运行，直接访问 $(URL)"; \
	else \
		nohup $(PYTHON) -m http.server $(PORT) >/tmp/starstash-$(PORT).log 2>&1 & \
		echo "→ $(URL)  （后台运行，PID $$!，日志 /tmp/starstash-$(PORT).log）"; \
	fi

stop:
	@pids="$$(lsof -ti :$(PORT) 2>/dev/null || true)"; \
	if [ -n "$$pids" ]; then \
		echo "停止端口 $(PORT)：$$pids"; \
		echo "$$pids" | xargs kill; \
	else \
		echo "端口 $(PORT) 没有在运行"; \
	fi

refresh:
	@bash scripts/refresh.sh

open:
	@open $(URL)

status:
	@lsof -nP -iTCP:$(PORT) -sTCP:LISTEN || echo "端口 $(PORT) 没有在运行"
