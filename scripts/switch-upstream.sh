#!/bin/bash
# =============================================================================
# Nginx Upstream 전환 스크립트 (Blue/Green Deployment)
# =============================================================================
set -e

TARGET=$1

if [ -z "$TARGET" ]; then
    echo "Usage: $0 [blue|green]"
    exit 1
fi

if [ "$TARGET" != "blue" ] && [ "$TARGET" != "green" ]; then
    echo "Error: Target must be 'blue' or 'green'"
    exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
UPSTREAM_FILE="$PROJECT_ROOT/infra/nginx-proxy/conf.d/upstream.conf"

echo "============================================"
echo "  Switching Traffic to $TARGET"
echo "============================================"

# 1. 백업 생성
echo ""
echo "[1/4] Creating backup..."
cp "$UPSTREAM_FILE" "$UPSTREAM_FILE.backup.$(date +%Y%m%d_%H%M%S)"

# 2. Upstream 설정 변경
echo ""
echo "[2/4] Updating upstream configuration..."

if [ "$TARGET" == "blue" ]; then
    # Blue 활성화, Green 비활성화
    sed -i 's/^[[:space:]]*# server prod-was-blue:8081;/    server prod-was-blue:8081;/' "$UPSTREAM_FILE"
    sed -i 's/^[[:space:]]*server prod-was-green:8082;/    # server prod-was-green:8082;/' "$UPSTREAM_FILE"
else
    # Green 활성화, Blue 비활성화
    sed -i 's/^[[:space:]]*server prod-was-blue:8081;/    # server prod-was-blue:8081;/' "$UPSTREAM_FILE"
    sed -i 's/^[[:space:]]*# server prod-was-green:8082;/    server prod-was-green:8082;/' "$UPSTREAM_FILE"
fi

# 3. Nginx 설정 검증
echo ""
echo "[3/4] Validating Nginx configuration..."

# Nginx가 dev나 prod 환경에서 실행 중인지 확인
if docker ps | grep -q "nginx-prod"; then
    NGINX_CONTAINER="nginx-prod"
elif docker ps | grep -q "nginx-dev"; then
    NGINX_CONTAINER="nginx-dev"
else
    echo "Warning: Nginx container not found. Skipping validation."
    NGINX_CONTAINER=""
fi

if [ -n "$NGINX_CONTAINER" ]; then
    if ! docker exec "$NGINX_CONTAINER" nginx -t; then
        echo "✗ Nginx configuration is invalid!"
        echo "Restoring backup..."
        cp "$UPSTREAM_FILE.backup."* "$UPSTREAM_FILE" 2>/dev/null || true
        exit 1
    fi

    # 4. Nginx Reload
    echo ""
    echo "[4/4] Reloading Nginx..."
    docker exec "$NGINX_CONTAINER" nginx -s reload
else
    echo ""
    echo "[4/4] Skipping Nginx reload (container not running)"
fi

# 5. 완료
echo ""
echo "============================================"
echo "  ✓ Traffic switched to $TARGET"
echo "============================================"
echo ""
echo "Current upstream configuration:"
grep -A 5 "upstream prod-was" "$UPSTREAM_FILE"

