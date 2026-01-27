#!/bin/bash
# =============================================================================
# MySQL 복원 스크립트
# =============================================================================
# 사용법: ./restore-db.sh [prod|dev] [백업파일경로]
# =============================================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
BACKUP_DIR="$PROJECT_ROOT/backup/mysql"

ENV=${1:-prod}
BACKUP_FILE=$2

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# 백업 파일 확인
if [ -z "$BACKUP_FILE" ]; then
    echo -e "${YELLOW}Available backups:${NC}"
    ls -la "$BACKUP_DIR"/${ENV}_backup_*.sql.gz 2>/dev/null || echo "No backups found"
    echo ""
    echo "Usage: $0 [prod|dev] [backup_file.sql.gz]"
    exit 1
fi

if [ ! -f "$BACKUP_FILE" ]; then
    echo -e "${RED}Backup file not found: ${BACKUP_FILE}${NC}"
    exit 1
fi

# 컨테이너 이름 설정
if [ "$ENV" == "prod" ]; then
    CONTAINER="prod-mysql"
    DB_NAME="${PROD_DB_NAME:-smile_battle}"
else
    CONTAINER="dev-mysql"
    DB_NAME="${DEV_DB_NAME:-smile_battle_dev}"
fi

echo -e "${YELLOW}========================================${NC}"
echo -e "${YELLOW}    MySQL Restore: ${ENV}              ${NC}"
echo -e "${YELLOW}========================================${NC}"

echo -e "${RED}WARNING: This will overwrite the current database!${NC}"
echo -e "${YELLOW}Container: ${CONTAINER}${NC}"
echo -e "${YELLOW}Database: ${DB_NAME}${NC}"
echo -e "${YELLOW}Backup file: ${BACKUP_FILE}${NC}"
echo ""
read -p "Are you sure you want to continue? (yes/no): " CONFIRM

if [ "$CONFIRM" != "yes" ]; then
    echo "Restore cancelled."
    exit 0
fi

# 압축 해제 및 복원
echo -e "${YELLOW}Restoring database...${NC}"

if [[ "$BACKUP_FILE" == *.gz ]]; then
    gunzip -c "$BACKUP_FILE" | docker exec -i "$CONTAINER" mysql -u root -p"${MYSQL_ROOT_PASSWORD:-root}" "$DB_NAME"
else
    docker exec -i "$CONTAINER" mysql -u root -p"${MYSQL_ROOT_PASSWORD:-root}" "$DB_NAME" < "$BACKUP_FILE"
fi

echo -e "${GREEN}Restore completed successfully!${NC}"
echo -e "${GREEN}========================================${NC}"

