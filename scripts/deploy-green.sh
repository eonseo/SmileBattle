#!/bin/bash
# =============================================================================
# Green 환경 배포 스크립트 (ADR #003 적용)
# =============================================================================
# 사전 조건:
#   - infra/docker-compose.db.yml이 실행 중이어야 함 (MySQL, Redis, MinIO)
#   - infra-net 네트워크가 존재해야 함
# =============================================================================
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
BACKEND_DIR="$PROJECT_ROOT/backend"

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${CYAN}============================================${NC}"
echo -e "${CYAN}  Green Environment Deployment (ADR #003)${NC}"
echo -e "${CYAN}============================================${NC}"

# 0. 사전 조건 확인
echo ""
echo -e "${YELLOW}[0/6] Checking prerequisites...${NC}"

# infra-net 네트워크 확인
if ! docker network ls | grep -q "infra-net"; then
    echo -e "${RED}✗ infra-net network not found!${NC}"
    echo -e "${YELLOW}Run: cd infra && docker compose -f docker-compose.db.yml up -d${NC}"
    exit 1
fi

# MySQL 컨테이너 확인
if ! docker ps | grep -q "mysql"; then
    echo -e "${RED}✗ MySQL container not running!${NC}"
    echo -e "${YELLOW}Run: cd infra && docker compose -f docker-compose.db.yml up -d${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Prerequisites check passed${NC}"

# 1. 디렉토리 이동
cd "$BACKEND_DIR"

# 2. Green 컨테이너 중지
echo ""
echo -e "${YELLOW}[1/6] Stopping Green container...${NC}"
docker compose -f docker-compose.prod.yml stop was-green 2>/dev/null || true

# 3. 최신 코드로 이미지 빌드
echo ""
echo -e "${YELLOW}[2/6] Building new Green image...${NC}"
docker compose -f docker-compose.prod.yml build was-green

# 4. Green 컨테이너 시작
echo ""
echo -e "${YELLOW}[3/6] Starting Green container...${NC}"
docker compose -f docker-compose.prod.yml up -d was-green

# 5. Health Check 대기
echo ""
echo -e "${YELLOW}[4/6] Waiting for Green health check...${NC}"
RETRY_COUNT=0
MAX_RETRIES=30

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
    HEALTH=$(docker exec prod-was-green curl -sf http://localhost:8082/actuator/health 2>/dev/null || echo "")

    if echo "$HEALTH" | grep -q "UP"; then
        echo -e "${GREEN}✓ Green is healthy!${NC}"
        break
    fi

    RETRY_COUNT=$((RETRY_COUNT + 1))
    echo "Waiting... ($RETRY_COUNT/$MAX_RETRIES)"
    sleep 2
done

if [ $RETRY_COUNT -eq $MAX_RETRIES ]; then
    echo -e "${RED}✗ Green health check failed!${NC}"
    echo "Check logs with: docker compose -f docker-compose.prod.yml logs was-green"
    exit 1
fi

# 6. 현재 상태 확인
echo ""
echo -e "${YELLOW}[5/6] Checking deployment status...${NC}"
docker compose -f docker-compose.prod.yml ps was-green

# 7. 배포 완료
echo ""
echo -e "${YELLOW}[6/6] Deployment complete!${NC}"
echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}  ✓ Green is ready to receive traffic${NC}"
echo -e "${GREEN}============================================${NC}"
echo ""
echo -e "Next step: ${YELLOW}make switch-green${NC} or ${YELLOW}./scripts/switch-upstream.sh green${NC}"

