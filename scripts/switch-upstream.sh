#!/bin/bash
# =============================================================================
# Blue/Green Upstream 전환 스크립트
# =============================================================================
# 사용법: ./switch-upstream.sh [blue|green]
# =============================================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
UPSTREAM_CONF="$PROJECT_ROOT/infra/nginx-proxy/conf.d/upstream.conf"

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 사용법 출력
usage() {
    echo "Usage: $0 [blue|green]"
    echo "  blue  - Switch to blue server"
    echo "  green - Switch to green server"
    exit 1
}

# 현재 활성 서버 확인
get_current_active() {
    if grep -q "server prod-was-blue:8080;" "$UPSTREAM_CONF" | grep -v "#"; then
        echo "blue"
    elif grep -q "server prod-was-green:8080;" "$UPSTREAM_CONF" | grep -v "#"; then
        echo "green"
    else
        echo "unknown"
    fi
}

# 인자 확인
if [ $# -ne 1 ]; then
    usage
fi

TARGET=$1

if [ "$TARGET" != "blue" ] && [ "$TARGET" != "green" ]; then
    echo -e "${RED}Error: Invalid target '$TARGET'. Use 'blue' or 'green'.${NC}"
    usage
fi

CURRENT=$(get_current_active)
echo -e "${YELLOW}Current active server: ${CURRENT}${NC}"
echo -e "${YELLOW}Target server: ${TARGET}${NC}"

if [ "$CURRENT" == "$TARGET" ]; then
    echo -e "${GREEN}Already using ${TARGET} server. No change needed.${NC}"
    exit 0
fi

# 백업 생성
cp "$UPSTREAM_CONF" "$UPSTREAM_CONF.bak"
echo -e "${YELLOW}Backup created: ${UPSTREAM_CONF}.bak${NC}"

# upstream 전환
if [ "$TARGET" == "blue" ]; then
    # Green을 주석처리하고 Blue 활성화
    sed -i 's/^\(\s*\)server prod-was-green:8080;/\1# server prod-was-green:8080;/' "$UPSTREAM_CONF"
    sed -i 's/^\(\s*\)# server prod-was-blue:8080;/\1server prod-was-blue:8080;/' "$UPSTREAM_CONF"
else
    # Blue를 주석처리하고 Green 활성화
    sed -i 's/^\(\s*\)server prod-was-blue:8080;/\1# server prod-was-blue:8080;/' "$UPSTREAM_CONF"
    sed -i 's/^\(\s*\)# server prod-was-green:8080;/\1server prod-was-green:8080;/' "$UPSTREAM_CONF"
fi

echo -e "${GREEN}Upstream configuration updated to ${TARGET}${NC}"

# Nginx 설정 테스트 및 리로드
echo -e "${YELLOW}Testing nginx configuration...${NC}"
if docker exec nginx-proxy nginx -t; then
    echo -e "${GREEN}Configuration test passed${NC}"

    echo -e "${YELLOW}Reloading nginx...${NC}"
    docker exec nginx-proxy nginx -s reload

    echo -e "${GREEN}Successfully switched to ${TARGET} server!${NC}"
else
    echo -e "${RED}Configuration test failed! Restoring backup...${NC}"
    cp "$UPSTREAM_CONF.bak" "$UPSTREAM_CONF"
    exit 1
fi

