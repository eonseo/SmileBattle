# 배포 및 Jenkins CI/CD 가이드

> **ADR #003** 기반 - Infra/App 분리 전략 적용

## 📋 목차

1. [아키텍처 개요](#아키텍처-개요)
2. [사전 준비 (서버 초기 세팅)](#사전-준비-서버-초기-세팅)
3. [Jenkins 설정](#jenkins-설정)
4. [배포 시나리오](#배포-시나리오)
5. [롤백 시나리오](#롤백-시나리오)
6. [트러블슈팅](#트러블슈팅)

---

## 🏗️ 아키텍처 개요

### 전체 구조

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              EC2 Server                                     │
│                                                                             │
│  ┌────────────────────────────────────────────────────────────────────┐     │
│  │                    Infra Stack (상시 기동)                          │     │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌──────────────┐  │     │
│  │  │  MySQL  │ │  Redis  │ │  MinIO  │ │ Jenkins │ │Grafana/Loki │  │     │
│  │  │  :3306  │ │  :6379  │ │  :9000  │ │  :8080  │ │    :8300    │  │     │
│  │  └────┬────┘ └────┬────┘ └────┬────┘ └─────────┘ └──────────────┘  │     │
│  │       └───────────┼──────────┘                                     │     │
│  │                   │ infra-net                                      │     │
│  └───────────────────┼────────────────────────────────────────────────┘     │
│                      │                                                      │
│  ┌───────────────────┼────────────────────────────────────────────────┐     │
│  │                   │    App Stack (배포 대상)                        │     │
│  │            ┌──────┴──────┐                                         │     │
│  │            │             │                                         │     │
│  │       ┌────┴────┐   ┌────┴────┐                                    │     │
│  │       │WAS Blue │   │WAS Green│                                    │     │
│  │       │  :8081  │   │  :8082  │  ◄── 배포 시 교체                   │     │
│  │       └────┬────┘   └────┬────┘                                    │     │
│  │            └──────┬──────┘                                         │     │
│  │                   │ app-network                                    │     │
│  └───────────────────┼────────────────────────────────────────────────┘     │
│                      │                                                      │
│                 ┌────┴────┐                                                 │
│                 │  Nginx  │ :80, :443                                       │
│                 └─────────┘                                                 │
│                      │                                                      │
└──────────────────────┼──────────────────────────────────────────────────────┘
                       │
                   Internet
```

### Blue-Green 배포 전략

```
┌─────────────────────────────────────────────────────────────────┐
│                    Blue-Green Deployment                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   [배포 전]                    [배포 후]                         │
│                                                                 │
│   Nginx ──► Blue (v1.0)       Nginx ──► Green (v1.1)           │
│             활성                         활성                   │
│                                                                 │
│             Green (대기)                 Blue (v1.0)            │
│                                          대기/롤백용            │
│                                                                 │
│   ◄──────────────────────────────────────────────────────────►  │
│         switch-upstream.sh로 트래픽 전환                         │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔧 사전 준비 (서버 초기 세팅)

### 1. EC2 서버 접속

```bash
ssh -i your-key.pem ubuntu@your-ec2-ip
```

### 2. 프로젝트 클론

```bash
cd /home/ubuntu
git clone https://lab.ssafy.com/your-team/S14P11E207.git
cd S14P11E207
```

### 3. 환경변수 설정

```bash
# Infra 환경변수
cd infra
cp .env.example .env
vim .env  # 실제 값으로 수정

# Backend 환경변수
cd ../backend
cp .env.example .env
vim .env  # 실제 값으로 수정 (SPRING_PROFILES_ACTIVE=prod)
```

### 4. Infra 스택 실행 (최초 1회)

```bash
# 프로젝트 루트에서
make infra-all-up

# 또는 단계별 실행
make infra-db-up        # MySQL, Redis, MinIO
make infra-jenkins-up   # Jenkins
make infra-monitoring-up # Grafana, Loki (선택)
```

### 5. 상태 확인

```bash
make infra-status

# 출력 예시:
# 📊 Infra Stack Status
# ==============================================
# 🗄️  DB Stack:
# NAME     STATUS          PORTS
# mysql    Up 2 hours      0.0.0.0:3306->3306/tcp
# redis    Up 2 hours      0.0.0.0:6379->6379/tcp
# minio    Up 2 hours      0.0.0.0:9000-9001->9000-9001/tcp
#
# 🔧 Jenkins:
# NAME      STATUS          PORTS
# jenkins   Up 2 hours      0.0.0.0:8080->8080/tcp
```

---

## ⚙️ Jenkins 설정

### 1. Jenkins 초기 접속

```bash
# 브라우저에서 접속
http://your-ec2-ip:8080

# 초기 비밀번호 확인
make jenkins-password
# 또는
docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword
```

### 2. 플러그인 설치

Jenkins 설치 마법사에서 **Install suggested plugins** 선택

추가로 필요한 플러그인:
- Docker Pipeline
- GitLab
- Slack Notification (선택)

### 3. Credentials 설정

**Jenkins 관리 → Credentials → System → Global credentials**

| ID | Type | 용도 |
|-----|------|------|
| `gitlab-credentials` | Username with password | GitLab 저장소 접근 |
| `gitlab-token` | Secret text | GitLab API 토큰 |

### 4. Pipeline 생성

1. **새로운 Item** → Pipeline 선택
2. 이름: `backend-deploy`
3. **Pipeline** 섹션:
   - Definition: `Pipeline script from SCM`
   - SCM: `Git`
   - Repository URL: `https://lab.ssafy.com/your-team/S14P11E207.git`
   - Credentials: `gitlab-credentials`
   - Branch: `*/develop` 또는 `*/main`
   - Script Path: `backend/Jenkinsfile`

### 5. GitLab Webhook 설정 (자동 배포)

**GitLab → Settings → Webhooks**

- URL: `http://your-ec2-ip:8080/project/backend-deploy`
- Secret Token: Jenkins에서 생성
- Trigger: Push events, Merge request events
- SSL verification: 비활성화 (HTTP인 경우)

---

## 🚀 배포 시나리오

### 시나리오 1: 자동 배포 (Jenkins CI/CD)

```
개발자 작업 흐름:

1. 로컬 개발
   └── make local-up으로 개발 환경 실행
   └── 코드 작성 및 테스트

2. Git Push
   └── git push origin feature/xxx

3. Merge Request
   └── GitLab에서 MR 생성
   └── 코드 리뷰

4. Merge to develop/main
   └── MR 승인 및 병합
   └── GitLab Webhook 트리거

5. Jenkins 자동 실행
   └── Checkout
   └── Build & Test
   └── Docker Build
   └── Deploy (Blue 또는 Green)
   └── Health Check
   └── Traffic Switch (자동)

6. 배포 완료
   └── Slack 알림 (설정 시)
```

### 시나리오 2: 수동 배포

```bash
# SSH로 서버 접속 후

# 1. 최신 코드 Pull
cd /home/ubuntu/S14P11E207
git pull origin main

# 2. Blue 배포
make deploy-blue
# 또는
./scripts/deploy-blue.sh

# 3. Health Check 확인 (자동으로 포함됨)

# 4. 트래픽 전환
make switch-blue
# 또는
./scripts/switch-upstream.sh blue

# 5. (선택) 이전 버전 유지 또는 중지
# 롤백 대비로 Green은 유지
```

### 시나리오 3: 처음 배포 (서버 초기화 후)

```bash
# 1. Infra 스택 실행
make infra-db-up
make infra-jenkins-up

# 2. Infra 상태 확인
make infra-status

# 3. 첫 배포 (Blue부터)
make deploy-blue

# 4. Nginx 실행 및 트래픽 전환
make prod-up   # Nginx + WAS
make switch-blue

# 5. 접속 테스트
curl http://your-ec2-ip/api/health
```

---

## ⏮️ 롤백 시나리오

### 빠른 롤백 (트래픽 전환만)

배포 후 문제 발생 시, 이전 버전으로 즉시 전환:

```bash
# 현재 Green이 활성 상태라면 Blue로 롤백
make switch-blue

# 현재 Blue가 활성 상태라면 Green으로 롤백
make switch-green
```

**롤백 소요 시간: ~1초** (Nginx reload만 수행)

### 전체 롤백 (컨테이너 재시작)

이전 버전 컨테이너가 중지된 경우:

```bash
# 1. 이전 버전 컨테이너 시작
cd backend
docker compose -f docker-compose.prod.yml start was-blue

# 2. Health Check 확인
docker exec prod-was-blue curl -f http://localhost:8081/actuator/health

# 3. 트래픽 전환
make switch-blue
```

### 데이터베이스 롤백

DB 스키마 변경이 있는 경우:

```bash
# 1. 백업에서 복원
./scripts/restore-db.sh backup/mysql/backup_20240129.sql

# 2. 애플리케이션 롤백
make switch-blue
```

---

## 🔍 배포 파이프라인 상세

### Jenkins Pipeline Stages

```
┌─────────────────────────────────────────────────────────────────┐
│                    Jenkins Pipeline Flow                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────┐   ┌──────────┐   ┌──────────┐   ┌──────────┐     │
│  │ Checkout │──►│Determine │──►│  Build   │──►│   Test   │     │
│  │          │   │  Target  │   │          │   │          │     │
│  └──────────┘   └──────────┘   └──────────┘   └────┬─────┘     │
│                                                     │           │
│                 ┌───────────────────────────────────┘           │
│                 ▼                                               │
│  ┌──────────┐   ┌──────────┐   ┌──────────┐   ┌──────────┐     │
│  │  Docker  │──►│  Deploy  │──►│  Health  │──►│  Switch  │     │
│  │  Build   │   │          │   │  Check   │   │ Traffic  │     │
│  └──────────┘   └──────────┘   └──────────┘   └────┬─────┘     │
│                                                     │           │
│                 ┌───────────────────────────────────┘           │
│                 ▼                                               │
│            ┌──────────┐                                         │
│            │ Cleanup  │                                         │
│            │ & Notify │                                         │
│            └──────────┘                                         │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 각 Stage 상세

| Stage | 설명 | 실패 시 동작 |
|-------|------|-------------|
| **Checkout** | Git에서 소스 코드 가져오기 | 파이프라인 중단 |
| **Determine Target** | Blue/Green 중 배포 대상 결정 | Blue로 기본 설정 |
| **Build** | Gradle 빌드 (테스트 제외) | 파이프라인 중단 |
| **Test** | 단위/통합 테스트 실행 | 파이프라인 중단 |
| **Docker Build** | Docker 이미지 빌드 | 파이프라인 중단 |
| **Deploy** | 컨테이너 교체 | 파이프라인 중단 |
| **Health Check** | /actuator/health 확인 | 파이프라인 중단, 알림 |
| **Switch Traffic** | Nginx upstream 전환 | 파이프라인 중단, 수동 롤백 필요 |
| **Cleanup** | 미사용 리소스 정리 | 경고만 출력 |

---

## 🔧 트러블슈팅

### 1. Health Check 실패

```bash
# 로그 확인
docker compose -f docker-compose.prod.yml logs was-blue

# 일반적인 원인:
# - DB 연결 실패 → infra-net 네트워크 확인
# - 포트 충돌 → docker ps로 포트 확인
# - 환경변수 누락 → .env 파일 확인
```

### 2. infra-net 네트워크 없음

```bash
# DB 스택이 먼저 실행되어야 함
make infra-db-up

# 네트워크 확인
docker network ls | grep infra-net
```

### 3. Jenkins에서 Docker 명령 실행 안됨

```bash
# Jenkins 컨테이너에서 docker.sock 권한 확인
docker exec jenkins ls -la /var/run/docker.sock

# 권한 문제 해결
sudo chmod 666 /var/run/docker.sock
```

### 4. Nginx upstream 전환 안됨

```bash
# Nginx 컨테이너 확인
docker ps | grep nginx

# 설정 파일 확인
cat infra/nginx-proxy/conf.d/upstream.conf

# Nginx 설정 테스트
docker exec nginx-prod nginx -t
```

### 5. 배포 후 502 Bad Gateway

```bash
# WAS 컨테이너 상태 확인
docker ps | grep was

# WAS 로그 확인
docker logs prod-was-blue --tail 100

# Nginx 에러 로그 확인
docker exec nginx-prod cat /var/log/nginx/error.log
```

---

## 📊 모니터링

### Grafana 대시보드

```
URL: http://your-ec2-ip:8300
ID: admin
PW: .env에서 설정한 GRAFANA_ADMIN_PASSWORD
```

### 로그 확인 (Loki)

Grafana → Explore → Loki 데이터소스 선택

```logql
# WAS 로그
{job="was"} |= "ERROR"

# 특정 컨테이너 로그
{container="prod-was-blue"}
```

---

## 📚 관련 문서

- [DOCKER_GUIDE.md](./DOCKER_GUIDE.md) - Docker Compose 환경별 가이드
- [infra/README.md](./infra/README.md) - 인프라 스택 상세
- [Makefile](./Makefile) - 전체 운영 명령어


