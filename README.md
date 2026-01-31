# 🎭 Smile Battle - 웃음 참기 챌린지

> 실시간 화상 웃음 참기 대결 서비스

## 📋 목차

- [프로젝트 소개](#-프로젝트-소개)
- [빠른 시작 (Quick Start)](#-빠른-시작-quick-start)
- [프로젝트 구조](#-프로젝트-구조)
- [환경별 가이드](#-환경별-가이드)
- [기술 스택](#-기술-스택)
- [팀원](#-팀원)

---

## 🚀 프로젝트 소개

'Smile Battle'은 사용자가 실시간으로 화상 대결을 통해 서로의 웃음을 참는 챌린지에 참여할 수 있는 서비스입니다. WebRTC 기술을 기반으로 하여 낮은 지연 시간과 높은 화질의 비디오 스트리밍을 제공합니다. AI를 활용한 웃음 감지 모델이 통합되어 있어, 공정하고 재미있는 대결을 지원합니다.

---

## 🚀 빠른 시작 (Quick Start)

### 사전 요구사항

- Docker & Docker Compose
- Git
- (로컬 개발 시) JDK 17+, Node.js 18+

### 1. 저장소 클론

```bash
git clone https://lab.ssafy.com/your-team/S14P11E207.git
cd S14P11E207
```

### 2. 환경변수 설정

```bash
cd backend
cp .env.example .env
# .env 파일을 열어 필요한 값 수정
```

### 3. 로컬 개발 환경 실행

```bash
# 프로젝트 루트에서
make local-up
```

### 4. 접속 확인

| 서비스 | URL |
|--------|-----|
| Backend API | http://localhost:8081 |
| MySQL | localhost:3307 |
| Redis | localhost:6380 |
| MinIO Console | http://localhost:9001 |

### 5. 개발 환경 중지

```bash
make local-down
```

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           production-network                            │
│                                                                         │
│   ┌─────────────┐      ┌─────────────┐      ┌─────────────┐             │
│   │    MySQL    │      │    Redis    │      │    MinIO    │             │
│   │   Primary   │      │   Cluster   │      │   Storage   │             │
│   └──────┬──────┘      └──────┬──────┘      └──────┬──────┘             │
│          │                    │                    │                    │
│          └──────────┬─────────┼────────────────────┘                    │
│                     │         │                                         │
│                     ▼         ▼                                         │
│              ┌───────────────────────┐                                  │
│              │      WAS Cluster      │                                  │
│              │   (Blue / Green)      │                                  │
│              └──────────┬────────────┘                                  │
│                         │                                               │
│                         ▼                                               │
│                  ┌─────────────┐                                        │
│                  │    Nginx    │◀──────────────User                    │
│                  │    Proxy    │               (Web)                    │
│                  └─────────────┘                                        │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 📁 프로젝트 구조

```
S14P11E207/
├── ai/                    # AI 서버 (웃음 감지 모델)
│   └── smile-detection-ai/
├── backend/               # Spring Boot 백엔드
│   ├── src/
│   ├── docker-compose.yml
│   ├── docker-compose.local.yml   # 로컬 개발
│   ├── docker-compose.dev.yml     # 개발 서버
│   ├── docker-compose.prod.yml    # 운영 서버
│   └── Jenkinsfile        # CI/CD 파이프라인
├── frontend/              # React 프론트엔드
├── infra/                 # 인프라 설정
│   ├── docker-compose.yml         # Jenkins / nginx
│   ├── docker-compose.data.dev.yml # MySQL, Redis, MinIO (Dev)
│   ├── docker-compose.data.prod.yml # MySQL, Redis, MinIO (Prod)
│   ├── docker-compose.monitoring.yml  # Grafana, Loki
│   ├── jenkins/
│   └── nginx-proxy/
├── scripts/               # 배포 스크립트
├── Makefile               # 운영 명령어
├── DOCKER_GUIDE.md        # Docker 환경 가이드
└── DEPLOYMENT_GUIDE.md    # 배포/Jenkins 가이드
```

---

## 📖 환경별 가이드

| 환경 | 용도 | 문서 |
|------|------|------|
| **Local** | 개발자 PC에서 개발 | `make local-up` |
| **Dev** | 팀 공유 개발 서버 | [DOCKER_GUIDE.md](./DOCKER_GUIDE.md) |
| **Prod** | 운영 서버 | [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) |

### 주요 Make 명령어

```bash
make help              # 전체 명령어 목록

# 로컬 개발
make local-up          # 로컬 환경 실행
make local-down        # 로컬 환경 중지
make local-logs        # WAS 로그 확인

# 서버 배포
make infra-all-up      # 인프라 스택 전체 실행
make deploy-blue       # Blue 배포
make switch-blue       # Blue로 트래픽 전환
```

---

## 🛠️ 기술 스택

### Backend
- Java 17, Spring Boot 3.x
- Spring Security, JWT
- Spring Data JPA, QueryDSL
- MySQL 8.0, Redis

### Frontend
- React 18, TypeScript
- Vite, TailwindCSS

### AI
- Python, FastAPI
- TensorFlow/PyTorch
- OpenCV

### Infra
- Docker, Docker Compose
- Jenkins CI/CD
- Nginx (Blue-Green Deployment)
- Grafana, Loki (Monitoring)
- OpenVidu (WebRTC)

---

## 📚 문서

| 문서 | 설명 |
|------|------|
| [DOCKER_GUIDE.md](./DOCKER_GUIDE.md) | Docker Compose 환경별 설정 |
| [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) | 배포 및 Jenkins CI/CD 가이드 |
| [infra/README.md](./infra/README.md) | 인프라 스택 상세 |

---

## 👥 팀원

| 이름 | 역할 |
|------|------|
| 김승철 | Frontend |
| 박세홍 | Frontend |
| 양한빈 | AI |
| 오언서 | Backend |
| 유준호 | Backend, DevOps |
| 이재호 | PM |
| 차경빈 | Backend |

---

## 📄 License

This project is for SSAFY educational purposes.

