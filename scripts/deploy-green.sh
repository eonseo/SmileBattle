#!/bin/bash
# =============================================================================
# Green 환경 배포 스크립트
# =============================================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}========================================${NC}"
echo -e "${YELLOW}   Deploying to GREEN environment      ${NC}"
echo -e "${YELLOW}========================================${NC}"

# 1. Green WAS 배포
echo -e "${YELLOW}[1/4] Building and deploying Green WAS...${NC}"
cd "$PROJECT_ROOT/backend"
docker compose -f docker-compose.prod.yml build was-green
docker compose -f docker-compose.prod.yml up -d was-green

# 2. Health Check
echo -e "${YELLOW}[2/4] Running health check...${NC}"
"$SCRIPT_DIR/health-check.sh" prod-was-green 8080 /actuator/health

# 3. Upstream 전환
echo -e "${YELLOW}[3/4] Switching upstream to green...${NC}"
"$SCRIPT_DIR/switch-upstream.sh" green

# 4. 완료
echo -e "${GREEN}[4/4] Green deployment completed successfully!${NC}"
echo -e "${GREEN}========================================${NC}"

