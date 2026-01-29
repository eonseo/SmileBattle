# =============================================================================
# Makefile - 운영 명령어 집합 (ADR #003 적용)
# =============================================================================
# 사용법: make [명령어]
#
# ADR #003: 인프라(Infra)와 애플리케이션(App) 분리 전략
# - infra 스택: MySQL, Redis, MinIO, Jenkins (상시 기동)
# - app 스택: WAS Blue/Green (배포 대상)
# =============================================================================

# OpenVidu 설치 경로 (환경변수로 오버라이드 가능)
OPENVIDU_PATH ?= /opt/openvidu

.PHONY: help \
        infra-db-up infra-db-down infra-db-logs infra-db-status \
        infra-jenkins-up infra-jenkins-down infra-jenkins-logs jenkins-password \
        infra-monitoring-up infra-monitoring-down \
        infra-all-up infra-status \
        openvidu-up openvidu-down openvidu-status openvidu-logs \
        local-up local-down local-logs \
        dev-up dev-down dev-logs dev-restart \
        prod-up prod-down prod-logs prod-restart \
        deploy-blue deploy-green switch-blue switch-green health-check \
        backup-db restore-db \
        logs-mysql logs-redis logs-minio logs-was-blue logs-was-green \
        clean clean-warn

# 기본 명령어
help:
	@echo "=============================================="
	@echo "  Smile Battle - 운영 명령어 (ADR #003)"
	@echo "=============================================="
	@echo ""
	@echo "  📦 Infra Stack (상시 기동, 서버에서만 사용):"
	@echo "    make infra-db-up        - DB 스택 실행 (MySQL, Redis, MinIO)"
	@echo "    make infra-db-status    - DB 스택 상태 확인"
	@echo "    make infra-jenkins-up   - Jenkins 실행"
	@echo "    make infra-monitoring-up - 모니터링 실행 (Grafana, Loki)"
	@echo "    make infra-all-up       - 전체 인프라 스택 실행"
	@echo "    make infra-status       - 전체 인프라 상태 확인"
	@echo ""
	@echo "  🖥️  Local (개발자 PC):"
	@echo "    make local-up           - 로컬 개발 환경 실행 (Full Stack)"
	@echo "    make local-down         - 로컬 환경 중지"
	@echo "    make local-logs         - 로컬 WAS 로그 확인"
	@echo ""
	@echo "  🧪 Development (개발 서버):"
	@echo "    make dev-up             - 개발 환경 WAS 실행"
	@echo "    make dev-down           - 개발 환경 WAS 중지"
	@echo "    make dev-restart        - 개발 환경 WAS 재시작"
	@echo ""
	@echo "  🚀 Production (운영 서버):"
	@echo "    make prod-up            - 운영 환경 WAS 실행"
	@echo "    make prod-down          - 운영 환경 WAS 중지"
	@echo "    make deploy-blue        - Blue 환경 배포"
	@echo "    make deploy-green       - Green 환경 배포"
	@echo "    make switch-blue        - Blue로 트래픽 전환"
	@echo "    make switch-green       - Green으로 트래픽 전환"
	@echo ""
	@echo "  📺 OpenVidu:"
	@echo "    make openvidu-up        - OpenVidu 서버 시작"
	@echo "    make openvidu-down      - OpenVidu 서버 중지"
	@echo "    make openvidu-status    - OpenVidu 상태 확인"
	@echo ""
	@echo "  📋 Logs:"
	@echo "    make logs-mysql         - MySQL 로그"
	@echo "    make logs-redis         - Redis 로그"
	@echo "    make logs-was-blue      - WAS Blue 로그"
	@echo "    make logs-was-green     - WAS Green 로그"
	@echo ""
	@echo "  💾 Backup:"
	@echo "    make backup-db          - DB 백업"
	@echo ""
	@echo "  ⚠️  주의사항:"
	@echo "    - infra-db-down은 개발 환경에서만 사용!"
	@echo "    - 운영 환경에서 infra 스택 중지 절대 금지!"
	@echo "=============================================="

# =============================================================================
# Infra Stack - Database (MySQL, Redis, MinIO)
# =============================================================================

infra-db-up:
	@echo "🔵 Starting DB Stack (MySQL, Redis, MinIO)..."
	cd infra && docker compose -f docker-compose.db.yml up -d
	@echo "✅ DB Stack started. Use 'make infra-db-status' to check."

infra-db-down:
	@echo "⚠️  WARNING: This will stop MySQL, Redis, MinIO!"
	@echo "❌ Do NOT use this in production environment!"
	@read -p "Are you sure? (yes/no): " confirm && [ "$$confirm" = "yes" ] && \
		cd infra && docker compose -f docker-compose.db.yml down || \
		echo "Cancelled."

infra-db-logs:
	cd infra && docker compose -f docker-compose.db.yml logs -f

infra-db-status:
	@echo "📊 DB Stack Status:"
	cd infra && docker compose -f docker-compose.db.yml ps

# =============================================================================
# Infra Stack - Jenkins (CI/CD)
# =============================================================================

infra-jenkins-up:
	@echo "🔵 Starting Jenkins..."
	cd infra && docker compose up -d jenkins
	@echo "✅ Jenkins started at http://localhost:8080"

infra-jenkins-down:
	@echo "Stopping Jenkins..."
	cd infra && docker compose stop jenkins

infra-jenkins-logs:
	cd infra && docker compose logs -f jenkins

jenkins-password:
	@echo "🔑 Jenkins Initial Admin Password:"
	@docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword 2>/dev/null || \
		echo "Jenkins not running or password already used"

# =============================================================================
# Infra Stack - Monitoring (Grafana, Loki)
# =============================================================================

infra-monitoring-up:
	@echo "🔵 Starting Monitoring Stack (Grafana, Loki)..."
	cd infra && docker compose -f docker-compose.monitoring.yml up -d
	@echo "✅ Monitoring started. Grafana at http://localhost:8300"

infra-monitoring-down:
	cd infra && docker compose -f docker-compose.monitoring.yml down

infra-monitoring-logs:
	cd infra && docker compose -f docker-compose.monitoring.yml logs -f

# =============================================================================
# Infra Stack - All (초기 세팅용)
# =============================================================================

infra-all-up:
	@echo "🔵 Starting ALL Infra Stack..."
	@echo "1/3 Starting DB Stack..."
	cd infra && docker compose -f docker-compose.db.yml up -d
	@echo "2/3 Starting Jenkins..."
	cd infra && docker compose up -d
	@echo "3/3 Starting Monitoring..."
	cd infra && docker compose -f docker-compose.monitoring.yml up -d
	@echo ""
	@echo "✅ All Infra Stack started!"
	@$(MAKE) infra-status

infra-status:
	@echo ""
	@echo "📊 Infra Stack Status"
	@echo "=============================================="
	@echo "🗄️  DB Stack:"
	@cd infra && docker compose -f docker-compose.db.yml ps --format "table {{.Name}}\t{{.Status}}\t{{.Ports}}" 2>/dev/null || echo "  Not running"
	@echo ""
	@echo "🔧 Jenkins:"
	@cd infra && docker compose ps --format "table {{.Name}}\t{{.Status}}\t{{.Ports}}" 2>/dev/null || echo "  Not running"
	@echo ""
	@echo "📈 Monitoring:"
	@cd infra && docker compose -f docker-compose.monitoring.yml ps --format "table {{.Name}}\t{{.Status}}\t{{.Ports}}" 2>/dev/null || echo "  Not running"
	@echo "=============================================="

# =============================================================================
# OpenVidu (Video Conference)
# =============================================================================

openvidu-up:
	@echo "🔵 Starting OpenVidu server..."
	@if [ -d $(OPENVIDU_PATH) ]; then \
		cd $(OPENVIDU_PATH) && sudo ./openvidu start; \
	else \
		echo "⚠️ OpenVidu not found at $(OPENVIDU_PATH). Skipping..."; \
	fi

openvidu-down:
	@echo "Stopping OpenVidu server..."
	@if [ -d $(OPENVIDU_PATH) ]; then \
		cd $(OPENVIDU_PATH) && sudo ./openvidu stop; \
	else \
		echo "⚠️ OpenVidu not found at $(OPENVIDU_PATH). Skipping..."; \
	fi

openvidu-status:
	@echo "📊 OpenVidu Status:"
	@if [ -d $(OPENVIDU_PATH) ]; then \
		cd $(OPENVIDU_PATH) && sudo docker compose ps; \
	else \
		echo "⚠️ OpenVidu not found at $(OPENVIDU_PATH)"; \
	fi

openvidu-logs:
	@if [ -d $(OPENVIDU_PATH) ]; then \
		cd $(OPENVIDU_PATH) && sudo docker compose logs -f; \
	else \
		echo "⚠️ OpenVidu not found at $(OPENVIDU_PATH)"; \
	fi

# =============================================================================
# Local Environment (개발자 PC - Full Stack)
# =============================================================================

local-up:
	@echo "🔵 Starting Local Development Environment (Full Stack)..."
	cd backend && docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build
	@echo ""
	@echo "✅ Local environment started!"
	@echo "   API: http://localhost:8081"
	@echo "   MySQL: localhost:3307"
	@echo "   Redis: localhost:6380"
	@echo "   MinIO Console: http://localhost:9001"

local-down:
	@echo "Stopping Local Development Environment..."
	cd backend && docker compose -f docker-compose.yml -f docker-compose.local.yml down

local-logs:
	cd backend && docker compose -f docker-compose.yml -f docker-compose.local.yml logs -f was-blue

local-restart:
	@echo "Restarting Local WAS..."
	cd backend && docker compose -f docker-compose.yml -f docker-compose.local.yml restart was-blue

# =============================================================================
# Development Environment (개발 서버 - WAS only)
# =============================================================================

dev-up:
	@echo "🔵 Starting Development WAS..."
	@echo "⚠️  Prerequisite: infra-db-up must be running!"
	cd backend && docker compose -f docker-compose.dev.yml up -d --build
	@echo "✅ Dev WAS started!"

dev-down:
	@echo "Stopping Development WAS..."
	cd backend && docker compose -f docker-compose.dev.yml down

dev-logs:
	cd backend && docker compose -f docker-compose.dev.yml logs -f

dev-restart:
	@echo "Restarting Development WAS..."
	cd backend && docker compose -f docker-compose.dev.yml restart was-blue was-green

# =============================================================================
# Production Environment (운영 서버 - WAS only)
# =============================================================================

prod-up:
	@echo "🔵 Starting Production WAS..."
	@echo "⚠️  Prerequisite: infra-db-up, openvidu-up must be running!"
	@if [ -d $(OPENVIDU_PATH) ]; then \
		./scripts/health-check-openvidu.sh || echo "⚠️ OpenVidu health check failed"; \
	fi
	cd backend && docker compose -f docker-compose.prod.yml up -d --build
	@echo "✅ Production WAS started!"

prod-down:
	@echo "Stopping Production WAS..."
	cd backend && docker compose -f docker-compose.prod.yml down

prod-logs:
	cd backend && docker compose -f docker-compose.prod.yml logs -f

prod-restart:
	@echo "Restarting Production WAS..."
	cd backend && docker compose -f docker-compose.prod.yml restart was-blue was-green

# =============================================================================
# Blue-Green Deployment
# =============================================================================

deploy-blue:
	@echo "🔵 Deploying to Blue environment..."
	./scripts/deploy-blue.sh

deploy-green:
	@echo "🟢 Deploying to Green environment..."
	./scripts/deploy-green.sh

switch-blue:
	@echo "🔵 Switching traffic to Blue..."
	./scripts/switch-upstream.sh blue

switch-green:
	@echo "🟢 Switching traffic to Green..."
	./scripts/switch-upstream.sh green

health-check:
	@echo "🏥 Running health check..."
	./scripts/health-check.sh

# =============================================================================
# Backup & Restore
# =============================================================================

backup-db:
	@echo "💾 Backing up database..."
	./scripts/backup-db.sh

restore-db:
	@echo "Use: ./scripts/restore-db.sh [backup_file]"

# =============================================================================
# Logs
# =============================================================================

logs-mysql:
	cd infra && docker compose -f docker-compose.db.yml logs -f mysql

logs-redis:
	cd infra && docker compose -f docker-compose.db.yml logs -f redis

logs-minio:
	cd infra && docker compose -f docker-compose.db.yml logs -f minio

logs-jenkins:
	cd infra && docker compose logs -f jenkins

logs-grafana:
	cd infra && docker compose -f docker-compose.monitoring.yml logs -f grafana

logs-was-blue:
	cd backend && docker compose -f docker-compose.prod.yml logs -f was-blue

logs-was-green:
	cd backend && docker compose -f docker-compose.prod.yml logs -f was-green

# =============================================================================
# Cleanup (주의해서 사용!)
# =============================================================================

clean:
	@echo "🧹 Cleaning up unused Docker resources (safe)..."
	docker system prune -f
	@echo "✅ Cleanup complete. Volumes preserved."

clean-warn:
	@echo "⚠️  WARNING: This will remove ALL stopped containers and unused images!"
	@echo "❌ This does NOT remove volumes (data safe)."
	@read -p "Are you sure? (yes/no): " confirm && [ "$$confirm" = "yes" ] && \
		docker system prune -af || echo "Cancelled."
