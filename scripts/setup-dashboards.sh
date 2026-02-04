#!/bin/bash
# =============================================================================
# Setup Grafana Dashboards
# =============================================================================
# Grafana 공식 마켓플레이스에서 대시보드 JSON을 다운로드하여
# infra/monitoring/grafana/dashboards 디렉토리에 저장합니다.
#
# Usage: ./scripts/setup-dashboards.sh
# =============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
DASHBOARD_DIR="$PROJECT_ROOT/infra/monitoring/grafana/dashboards"

mkdir -p "$DASHBOARD_DIR"

echo "============================================"
echo "  Downloading Grafana Dashboards..."
echo "============================================"

# 1. JVM (Micrometer) - ID: 4701
echo "[1/3] Downloading JVM Dashboard (ID: 4701)..."
curl -sL https://grafana.com/api/dashboards/4701/revisions/latest/download -o "$DASHBOARD_DIR/jvm-micrometer.json"

# 2. Docker Containers (cAdvisor) - ID: 14282
echo "[2/3] Downloading Docker Dashboard (ID: 14282)..."
curl -sL https://grafana.com/api/dashboards/14282/revisions/latest/download -o "$DASHBOARD_DIR/docker-cadvisor.json"

# 3. Spring Boot 2.1 Stats - ID: 6756
echo "[3/3] Downloading Spring Boot Stats (ID: 6756)..."
curl -sL https://grafana.com/api/dashboards/6756/revisions/latest/download -o "$DASHBOARD_DIR/springboot-stats.json"

echo "============================================"
echo "  ✅ Dashboards downloaded to:"
echo "  $DASHBOARD_DIR"
echo ""
echo "  Restart Infra to apply:"
echo "  make infra-down && make infra-up"
echo "============================================"
