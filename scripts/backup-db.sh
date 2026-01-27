#!/bin/bash
# =============================================================================
# MySQL 백업 스크립트
# =============================================================================
# 사용법: ./backup-db.sh [prod|dev]
# =============================================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
BACKUP_DIR="$PROJECT_ROOT/backup/mysql"

ENV=${1:-prod}
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/${ENV}_backup_${TIMESTAMP}.sql"

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# 백업 디렉토리 생성
mkdir -p "$BACKUP_DIR"

# 컨테이너 이름 설정
if [ "$ENV" == "prod" ]; then
    CONTAINER="prod-mysql"
    DB_NAME="${PROD_DB_NAME:-smile_battle}"
else
    CONTAINER="dev-mysql"
    DB_NAME="${DEV_DB_NAME:-smile_battle_dev}"
fi

echo -e "${YELLOW}========================================${NC}"
echo -e "${YELLOW}    MySQL Backup: ${ENV}               ${NC}"
echo -e "${YELLOW}========================================${NC}"

echo -e "${YELLOW}Container: ${CONTAINER}${NC}"
echo -e "${YELLOW}Database: ${DB_NAME}${NC}"
echo -e "${YELLOW}Backup file: ${BACKUP_FILE}${NC}"

# 백업 실행
echo -e "${YELLOW}Starting backup...${NC}"
docker exec "$CONTAINER" mysqldump -u root -p"${MYSQL_ROOT_PASSWORD:-root}" \
    --single-transaction \
    --routines \
    --triggers \
    "$DB_NAME" > "$BACKUP_FILE"

# 압축
echo -e "${YELLOW}Compressing backup...${NC}"
gzip "$BACKUP_FILE"

# 오래된 백업 삭제 (7일 이상)
echo -e "${YELLOW}Cleaning old backups (older than 7 days)...${NC}"
find "$BACKUP_DIR" -name "${ENV}_backup_*.sql.gz" -mtime +7 -delete

echo -e "${GREEN}Backup completed: ${BACKUP_FILE}.gz${NC}"
echo -e "${GREEN}========================================${NC}"

