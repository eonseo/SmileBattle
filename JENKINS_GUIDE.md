# 👔 Jenkins Guide

본 문서는 프로젝트의 CI/CD를 담당하는 **Jenkins Pipeline**의 구조와 설정, 운영 방법을 상세히 설명합니다.

---

## 🏗️ Pipeline Overview

Jenkins는 Git Repository(`develop`, `main`)의 변화를 감지하여 자동으로 빌드 및 배포를 수행합니다.

### Multi-Branch Pipeline
- **`develop` Branch**: Dev 환경 배포 (매 Push 마다 수행)
- **`main` Branch**: Prod 환경 배포 (배포 승인 또는 Push 시 수행)

```
┌────────────────────────────────────────────────────────────────────────┐
│                        CI/CD Pipeline Flow                             │
│                                                                        │
│   [Git Push] ─────► [Branch Check]                                     │
│                            │                                           │
│          ┌─────────────────┴───────────────────┐                       │
│          ▼                                     ▼                       │
│  ┌─────────────────┐                 ┌────────────────────┐            │
│  │ Develop Pipeline│                 │ Production Pipeline│            │
│  │                 │                 │                    │            │
│  │ 1. Checkout     │                 │ 1. Checkout        │            │
│  │ 2. Build        │                 │ 2. Determine Target│            │
│  │ 3. Deploy (Dev) │                 │    (Blue / Green)  │            │
│  │ 4. Health Check │                 │ 3. Build (Prod)    │            │
│  │ 5. Notify       │                 │ 4. Deploy New Ver. │            │
│  └─────────────────┘                 │ 5. Health Check    │            │
│                                      │ 6. Switch Traffic  │            │
│                                      │ 7. Smoke Test      │            │
│                                      │ 8. Notify          │            │
│                                      └────────────────────┘            │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 📜 Stages Breakdown

### 1. Checkout
- Git Repository에서 최신 코드를 내려받습니다.
- `Jenkinsfile`이 프로젝트 루트에 존재해야 합니다.

### 2. Prepare
- 빌드에 필요한 스크립트(`scripts/*.sh`)와 Gradle Wrapper(`gradlew`)에 실행 권한(`chmod +x`)을 부여합니다.
- `env-dev`, `env-prod` 등 Secret File을 Workspace로 복원합니다.

### 3. Build (Backend & Frontend)
- **Backend**: `gradle build -Pprofile=dev/prod -x test`
  - 테스트는 별도 Stage로 분리하거나 빌드 시 포함할 수 있습니다.
- **Frontend**: `npm ci && npm run build`
  - `dev-frontend`는 Dockerfile 내부에서 빌드를 수행하기도 합니다 (설정에 따라 다름).

### 4. Deploy (Docker Compose)
- **Dev**: `make dev-app-up` 명령어로 기존 컨테이너를 재생성합니다.
- **Prod**: Blue/Green 전략을 사용하여 무중단 배포를 진행합니다.
  - 현재 실행 중이지 않은 Color(예: Green)에 배포합니다.

### 5. Health Check
- 배포된 컨테이너가 정상적으로 요청을 받을 수 있는지 확인합니다.
- **Command**: `curl localhost:${PORT}/actuator/health` (컨테이너 내부)
  - Dev: 8080
  - Prod: 8081 (Blue) / 8082 (Green)
- **Retry**: 최대 30회, 2~3초 간격으로 시도합니다.

### 6. Switch Traffic (Prod Only)
- Health Check가 통과하면 Nginx의 Upstream 설정을 변경하여 트래픽을 신규 버전으로 전환합니다.
- 실패 시 이 단계는 실행되지 않으므로 기존 서비스는 안전합니다.

### 7. Post Actions (Notifications)
- **성공(Success)**: Mattermost 채널에 ✅ 성공 메시지와 접속 URL을 전송합니다.
- **실패(Failure)**: ❌ 실패 메시지와 Jenkins Log URL을 전송합니다.

---

## 🔑 Credentials & Environment Variables

프로젝트의 보안 정보는 Jenkins의 **Manage Credentials**에서 관리됩니다.

### Required Credentials
| ID | Type | Description |
|---|---|---|
| `gitlab-credentials` | Username with Password | Git Repository 접근용 |
| `env-dev` | Secret File | Dev 환경변수 (`.env.dev` 내용 전체) |
| `env-prod` | Secret File | Prod 환경변수 (`.env.prod` 내용 전체) |
| `app-yml` | Secret File | `application.yml` (Spring 설정) |
| `mattermost-webhook` | Secret Text | 배포 알림용 Webhook URL |

---

## 🚨 Troubleshooting

### 1. 배포 중 "Health Check Failed" 발생
- **원인**: Spring Boot가 늦게 떴거나, DB 연결 실패 등으로 인해 `/actuator/health`가 `UP` 상태를 반환하지 않음.
- **해결**: Jenkins 로그에서 `docker logs dev-was` 출력을 확인하여 에러 원인 분석.

### 2. "NullPointerException" in Determine Target
- **원인**: `docker ps` 명령어가 예상치 못한 출력을 뱉거나, Groovy 스크립트에서 변수 할당이 꼬임.
- **해결**: 최신 `Jenkinsfile` (Blue/Green 로직 개선 버전)이 적용되었는지 확인.

### 3. Webhook 알림이 오지 않음
- **원인**: Mattermost URL이 변경되었거나 Jenkins credential이 만료됨.
- **해결**: `curl` 명령어로 Webhook URL이 유효한지 서버에서 직접 테스트.

---

## 📝 Script Reference

주요 배포 스크립트는 `scripts/` 디렉토리에 위치합니다.

- `deploy-prod.sh`: Prod 배포 메인 로직
- `switch-upstream.sh`: Nginx 설정 변경 (Blue <-> Green)
- `health-check.sh`: 서비스 상태 확인
