# MySQL 포트 자동 선택 후 로컬 환경 시작
$env:MYSQL_PORT = if (Get-NetTCPConnection -LocalPort 3306 -EA SilentlyContinue) { 3307 } else { 3306 }
Write-Host "MySQL Port: $env:MYSQL_PORT"
docker-compose -f docker-compose.yml -f docker-compose.local.yml up -d
