#!/bin/bash
# MySQL 포트 자동 선택 후 로컬 환경 시작
export MYSQL_PORT=$(netstat -ano | grep ":3306" | grep LISTENING > /dev/null 2>&1 && echo 3307 || echo 3306)
echo "MySQL Port: $MYSQL_PORT"
docker-compose -f docker-compose.yml -f docker-compose.local.yml up -d
