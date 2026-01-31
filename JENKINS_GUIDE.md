# 🚀 Jenkins CI/CD 설정 가이드

> **버전**: v2.0 (2026-01-31)
> **대상**: Smile Battle 프로젝트

---

## 📋 개요

이 가이드는 Jenkins를 사용하여 Smile Battle 프로젝트의 CI/CD 파이프라인을 설정하는 방법을 설명합니다.

### 파이프라인 흐름

```
┌─────────────────────────────────────────────────────────────────────┐
│                        DEVELOP 브랜치                                │
├─────────────────────────────────────────────────────────────────────┤
│ Checkout → Prepare → Build Backend → Build Frontend → Deploy       │
│         → Health Check → Smoke Test → 🔔 Mattermost 알림           │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                         MAIN 브랜치                                  │
├─────────────────────────────────────────────────────────────────────┤
│ Checkout → Prepare → Determine Target (Blue/Green)                  │
│         → Build Backend → Build Frontend → Deploy                   │
│         → Health Check → Switch Traffic → Smoke Test                │
│         → 🔔 Mattermost 알림 (실패 시 자동 롤백)                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 🔧 사전 준비

### 1. EC2 서버 확인사항

```bash
# Docker GID 확인 (Jenkins Dockerfile에서 사용)
getent group docker | cut -d: -f3
# 결과가 999가 아니면 infra/docker-compose.yml 수정 필요

# 네트워크 생성 확인
docker network ls | grep -E "(prod-net|dev-net)"
```

### 2. 필요한 파일

| 파일 | 위치 | 용도 |
| :--- | :--- | :--- |
| `.env.dev` | 프로젝트 루트 | 개발 환경변수 (Backend) |
| `.env.prod` | 프로젝트 루트 | 운영 환경변수 (Backend) |
| `frontend/.env.dev` | frontend 폴더 | 개발 환경변수 (Frontend) |
| `frontend/.env.prod` | frontend 폴더 | 운영 환경변수 (Frontend) |
| `Jenkinsfile` | 프로젝트 루트 | 파이프라인 정의 |

---

## 📝 Jenkins Credentials 등록

Jenkins 관리 → Manage Credentials → Global → Add Credentials

### Credential 1: env-dev (Secret File)

```
Kind: Secret file
ID: env-dev
Description: Development environment variables
File: .env.dev 파일 업로드
```

### Credential 2: env-prod (Secret File)

```
Kind: Secret file
ID: env-prod
Description: Production environment variables
File: .env.prod 파일 업로드
```

### Credential 3: frontend-env-dev (Secret File)

```
Kind: Secret file
ID: frontend-env-dev
Description: Frontend development environment variables
File: frontend/.env.dev 파일 업로드
```

### Credential 4: frontend-env-prod (Secret File)

```
Kind: Secret file
ID: frontend-env-prod
Description: Frontend production environment variables
File: frontend/.env.prod 파일 업로드
```

### Credential 5: mattermost-webhook (Secret Text)

```
Kind: Secret text
ID: mattermost-webhook
Description: Mattermost Incoming Webhook URL
Secret: https://meeting.ssafy.com/hooks/cx11yhhmxpgh8mbmgw8dzt51hr
```

---

## 🔨 Multi-Branch Pipeline 생성

### Step 1: 새 아이템 생성

```
Dashboard → New Item
  - Item name: smile-battle
  - Type: Multibranch Pipeline
  → OK
```

### Step 2: Branch Sources 설정

```
Branch Sources → Add source → Git
  - Project Repository: https://lab.ssafy.com/s14-webmobile1-sub1/S14P11E207.git
  - Credentials: (GitLab 계정 추가)
  
Behaviours:
  - Discover branches: All branches
  - Filter by name: develop, main
```

### Step 3: Build Configuration

```
Build Configuration:
  - Mode: by Jenkinsfile
  - Script Path: Jenkinsfile
```

### Step 4: Scan Repository Triggers

```
☑ Periodically if not otherwise run
  - Interval: 1 minute (or configure webhook)
```

### Step 5: Save & Scan

```
Save → Scan Multibranch Pipeline Now
```

---

## 🔔 Mattermost 알림 타이밍

### Develop 브랜치

| 시점 | 알림 내용 | 색상 |
| :--- | :--- | :---: |
| 빌드 시작 | 🚀 빌드 시작 | 🔵 파랑 |
| Backend 빌드 중 | 🔨 Backend 빌드 중 (테스트 포함) | 🟠 주황 |
| Frontend 빌드 중 | 🔨 Frontend 빌드 중 | 🟠 주황 |
| 배포 중 | 🚀 배포 중 | 🟠 주황 |
| 빌드/배포 실패 | ❌ 실패 + 로그 링크 | 🔴 빨강 |
| Health Check 실패 | ❌ 서버 응답 없음 | 🔴 빨강 |
| 성공 | ✅ 배포 성공 + URL | 🟢 초록 |

### Main 브랜치 (추가 알림)

| 시점 | 알림 내용 | 색상 |
| :--- | :--- | :---: |
| 배포 대상 결정 | 🎯 배포 대상: BLUE/GREEN | 🔵 파랑 |
| 트래픽 전환 완료 | 🔄 트래픽 전환 완료 | 🟢 초록 |
| Smoke Test 통과 | ✅ Smoke Test 통과 | 🟢 초록 |
| **배포 실패 시** | 🔄 **자동 롤백** 수행 | 🟠 주황 |

---

## 🏗️ 파이프라인 스테이지 상세

### Develop Pipeline

```groovy
1. Checkout        - 소스 코드 체크아웃
2. Prepare         - gradlew, scripts 실행 권한 부여
3. Build Backend   - ./gradlew build -Pprofile=dev (테스트 포함)
4. Build Frontend  - npm ci && npm run build
5. Deploy          - make dev-app-up
6. Health Check    - docker exec dev-was curl actuator/health
7. Smoke Test      - curl https://i14e207.p.ssafy.io/dev/api/actuator/health
```

### Production Pipeline

```groovy
1. Checkout        - 소스 코드 체크아웃
2. Prepare         - gradlew, scripts 실행 권한 부여
3. Determine Target- Blue/Green 중 비활성 서버 선택
4. Build Backend   - ./gradlew build -Pprofile=prod -x test
5. Build Frontend  - npm ci && npm run build
6. Deploy          - make prod-app-up
7. Health Check    - docker exec prod-was-{target} curl actuator/health
8. Switch Traffic  - ./scripts/switch-upstream.sh {target}
9. Smoke Test      - curl https://i14e207.p.ssafy.io/api/actuator/health
```

---

## 🔄 자동 롤백

Production 배포 실패 시 자동으로 이전 버전으로 롤백됩니다.

```
배포 실패 감지
    ↓
이전 활성 서버 확인 (blue → green, green → blue)
    ↓
switch-upstream.sh 실행
    ↓
Mattermost 롤백 완료 알림
```

### 수동 롤백

```bash
# Blue로 롤백
make switch-blue

# Green으로 롤백
make switch-green
```

---

## 🔍 트러블슈팅

### 1. Credential을 찾을 수 없음

```
Error: CredentialNotFoundException: env-dev
```

**해결**: Jenkins Credentials에 `env-dev` ID로 등록되어 있는지 확인

### 2. make 명령어 not found

```
Error: make: command not found
```

**해결**: Jenkins 컨테이너에 make 설치 필요
```bash
docker exec -it jenkins apt-get update && apt-get install -y make
```

### 3. Docker 권한 오류

```
Error: permission denied while trying to connect to Docker daemon
```

**해결**: Jenkins 사용자가 docker 그룹에 포함되어 있는지 확인
```bash
# EC2에서 Docker GID 확인
getent group docker | cut -d: -f3

# infra/docker-compose.yml에서 DOCKER_GID 수정
args:
  - DOCKER_GID=<확인된 GID>
```

### 4. Health Check 실패

```
Error: Health check failed after 30 attempts
```

**원인 가능성**:
- 컨테이너가 시작되지 않음 → `docker logs dev-was` 확인
- 포트 충돌 → `docker ps -a` 확인
- 환경변수 누락 → `.env.dev` 파일 확인

### 5. Mattermost 알림이 오지 않음

**확인사항**:
1. Credential ID가 `mattermost-webhook`인지 확인
2. Webhook URL이 유효한지 확인
3. Jenkins 콘솔 로그에서 curl 오류 확인

---

## 📊 대시보드 확인

### Jenkins Blue Ocean (권장)

```
http://i14e207.p.ssafy.io/jenkins/blue/organizations/jenkins/smile-battle/activity
```

### 기본 대시보드

```
http://i14e207.p.ssafy.io/jenkins/job/smile-battle/
```

---

## ✅ 설정 완료 체크리스트

- [ ] Docker GID 확인 및 적용
- [ ] Credentials 등록 (3개)
  - [ ] env-dev (Secret File)
  - [ ] env-prod (Secret File)
  - [ ] mattermost-webhook (Secret Text)
- [ ] Multi-Branch Pipeline 생성
- [ ] 첫 번째 빌드 실행
- [ ] Mattermost 알림 수신 확인
- [ ] develop 브랜치 배포 테스트
- [ ] main 브랜치 배포 테스트 (Blue/Green)

---

## 📚 관련 파일

| 파일 | 설명 |
| :--- | :--- |
| [Jenkinsfile](file:///C:/Users/ryuwo/Desktop/Project/S14P11E207/Jenkinsfile) | 파이프라인 정의 |
| [Makefile](file:///C:/Users/ryuwo/Desktop/Project/S14P11E207/Makefile) | 배포 명령어 집합 |
| [switch-upstream.sh](file:///C:/Users/ryuwo/Desktop/Project/S14P11E207/scripts/switch-upstream.sh) | Blue/Green 전환 스크립트 |
| [docker-compose.yml](file:///C:/Users/ryuwo/Desktop/Project/S14P11E207/infra/docker-compose.yml) | Jenkins 컨테이너 설정 |

