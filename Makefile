# =============================================================================
# Makefile - 운영 명령어 집합
# =============================================================================
# 사용법: make [명령어]
# =============================================================================

# OpenVidu 설치 경로 (환경변수로 오버라이드 가능)
OPENVIDU_PATH ?= /opt/openvidu

.PHONY: help infra-up infra-down jenkins-up jenkins-logs jenkins-password \
        openvidu-up openvidu-down openvidu-status openvidu-logs \
        prod-up prod-down dev-up dev-down \
        deploy-blue deploy-green switch-blue switch-green \
        backup-prod backup-dev restore-prod restore-dev \
        logs-jenkins logs-nginx logs-was clean

# 기본 명령어
help:
	@echo "=============================================="
	@echo "  Smile Battle - 운영 명령어"
	@echo "=============================================="
	@echo ""
	@echo "  Infrastructure:"
	@echo "    make infra-up        - Jenkins + Nginx Proxy 실행"
	@echo "    make infra-down      - Infrastructure 중지"
	@echo "    make jenkins-up      - Jenkins만 실행"
	@echo "    make jenkins-logs    - Jenkins 로그 확인"
	@echo "    make jenkins-password - Jenkins 초기 비밀번호 확인"
	@echo ""
	@echo "  OpenVidu:"
	@echo "    make openvidu-up     - OpenVidu 서버 시작"
	@echo "    make openvidu-down   - OpenVidu 서버 중지"
	@echo "    make openvidu-status - OpenVidu 상태 확인"
	@echo "    make openvidu-logs   - OpenVidu 로그 확인"
	@echo ""
	@echo "  Production:"
	@echo "    make prod-up         - OpenVidu + Production 환경 실행"
	@echo "    make prod-down       - Production 환경 중지"
	@echo "    make deploy-blue     - Blue 환경 배포"
	@echo "    make deploy-green    - Green 환경 배포"
	@echo "    make switch-blue     - Blue로 트래픽 전환"
	@echo "    make switch-green    - Green으로 트래픽 전환"
	@echo ""
	@echo "  Development:"
	@echo "    make dev-up          - Development 환경 실행"
	@echo "    make dev-down        - Development 환경 중지"
	@echo ""
	@echo "  Backup:"
	@echo "    make backup-prod     - Production DB 백업"
	@echo "    make backup-dev      - Development DB 백업"
	@echo ""
	@echo "  Logs:"
	@echo "    make logs-jenkins    - Jenkins 로그"
	@echo "    make logs-nginx      - Nginx 로그"
	@echo ""
	@echo "=============================================="

# =============================================================================
# Infrastructure
# =============================================================================

infra-up:
	@echo "Starting infrastructure (Jenkins + Nginx)..."
	cd infra && docker compose up -d

infra-down:
	@echo "Stopping infrastructure..."
	cd infra && docker compose down

jenkins-up:
	@echo "Starting Jenkins..."
	cd infra && docker compose up -d jenkins

jenkins-down:
	@echo "Stopping Jenkins..."
	cd infra && docker compose stop jenkins

jenkins-logs:
	cd infra && docker compose logs -f jenkins

jenkins-password:
	@echo "Jenkins Initial Admin Password:"
	@docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword 2>/dev/null || echo "Jenkins not running or password already used"

jenkins-restart:
	cd infra && docker compose restart jenkins

# =============================================================================
# OpenVidu (Video Conference)
# =============================================================================

openvidu-up:
	@echo "Starting OpenVidu server..."
	@if [ -d $(OPENVIDU_PATH) ]; then \
		cd $(OPENVIDU_PATH) && sudo ./openvidu start; \
	else \
		echo "OpenVidu not found at $(OPENVIDU_PATH). Skipping..."; \
	fi

openvidu-down:
	@echo "Stopping OpenVidu server..."
	@if [ -d $(OPENVIDU_PATH) ]; then \
		cd $(OPENVIDU_PATH) && sudo ./openvidu stop; \
	else \
		echo "OpenVidu not found at $(OPENVIDU_PATH). Skipping..."; \
	fi

openvidu-status:
	@echo "Checking OpenVidu status..."
	@if [ -d $(OPENVIDU_PATH) ]; then \
		cd $(OPENVIDU_PATH) && sudo docker compose ps; \
	else \
		echo "OpenVidu not found at $(OPENVIDU_PATH)"; \
	fi

openvidu-logs:
	@echo "OpenVidu logs..."
	@if [ -d $(OPENVIDU_PATH) ]; then \
		cd $(OPENVIDU_PATH) && sudo docker compose logs -f; \
	else \
		echo "OpenVidu not found at $(OPENVIDU_PATH)"; \
	fi

# =============================================================================
# Production Environment
# =============================================================================

prod-up:
	@echo "Starting production environment (OpenVidu + Backend + Frontend)..."
	@$(MAKE) openvidu-up
	@if [ -d $(OPENVIDU_PATH) ]; then \
		echo "Waiting for OpenVidu to be ready..."; \
		./scripts/health-check-openvidu.sh || echo "Warning: OpenVidu health check failed, continuing anyway..."; \
	fi
	cd backend && docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
	cd frontend && docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d

prod-down:
	@echo "Stopping production environment..."
	cd backend && docker compose -f docker-compose.yml -f docker-compose.prod.yml down
	cd frontend && docker compose -f docker-compose.yml -f docker-compose.prod.yml down

deploy-blue:
	@echo "Deploying to Blue environment..."
	./scripts/deploy-blue.sh

deploy-green:
	@echo "Deploying to Green environment..."
	./scripts/deploy-green.sh

switch-blue:
	@echo "Switching traffic to Blue..."
	./scripts/switch-upstream.sh blue

switch-green:
	@echo "Switching traffic to Green..."
	./scripts/switch-upstream.sh green

# =============================================================================
# Development Environment
# =============================================================================

dev-up:
	@echo "Starting development environment..."
	cd backend && docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d
	cd frontend && docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d

dev-down:
	@echo "Stopping development environment..."
	cd backend && docker compose -f docker-compose.yml -f docker-compose.dev.yml down
	cd frontend && docker compose -f docker-compose.yml -f docker-compose.dev.yml down

# =============================================================================
# Backup & Restore
# =============================================================================

backup-prod:
	@echo "Backing up production database..."
	./scripts/backup-db.sh prod

backup-dev:
	@echo "Backing up development database..."
	./scripts/backup-db.sh dev

restore-prod:
	@echo "Use: ./scripts/restore-db.sh prod [backup_file]"

restore-dev:
	@echo "Use: ./scripts/restore-db.sh dev [backup_file]"

# =============================================================================
# Logs
# =============================================================================

logs-jenkins:
	cd infra && docker compose logs -f jenkins

logs-nginx:
	cd infra && docker compose logs -f nginx-proxy

logs-was-blue:
	cd backend && docker compose -f docker-compose.yml -f docker-compose.prod.yml logs -f was-blue

logs-was-green:
	cd backend && docker compose -f docker-compose.yml -f docker-compose.prod.yml logs -f was-green

# =============================================================================
# Cleanup
# =============================================================================

clean:
	@echo "Cleaning up unused Docker resources..."
	docker system prune -f
	docker volume prune -f

clean-all:
	@echo "WARNING: This will remove all containers, images, and volumes!"
	@read -p "Are you sure? (yes/no): " confirm && [ "$$confirm" = "yes" ] && \
		docker compose -f infra/docker-compose.yml down -v && \
		docker system prune -af --volumes

