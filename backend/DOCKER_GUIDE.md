# Docker Compose 환경별 설정 가이드

## 📌 환경 개요

| 환경 | 용도 | MySQL/Redis | WAS | Nginx | 모니터링 |
|------|------|-------------|-----|-------|----------|
| **local** | 개발자 PC에서 코딩/디버깅 | 로컬 사용 | 1개 (Blue만) | ❌ | ❌ |
| **dev** | 팀 공유 개발 서버 | Docker | 2개 (Blue+Green) | ✅ | ❌ |
| **prod** | 실제 서비스 운영 | Docker | 2개 (Blue+Green) | ✅ (SSL) | ✅ |

---

## 🖥️ Local (로컬 개발 환경)

### 언제 사용?
- 내 PC에서 코드 작성하고 바로 테스트할 때
- IDE에서 디버깅할 때
- 빠른 개발 사이클이 필요할 때

### 특징
- ✅ 로컬에 이미 설치된 MySQL, Redis 사용 (Docker 외부)
- ✅ WAS 1개만 실행 (Blue-Green 불필요)
- ✅ `http://localhost:8080`으로 직접 접근
- ✅ MinIO만 Docker로 실행

### 실행 명령어
```powershell
docker-compose -f docker-compose.yml -f docker-compose.local.yml up -d
```

### 접근 URL
- API: `http://localhost:8080`
- MinIO Console: `http://localhost:9001`

### 아키텍처
```
┌─────────────────────────────────────────────────────┐
│                    로컬 PC                           │
│  ┌─────────┐                    ┌─────────────────┐ │
│  │ MySQL   │◄───────────────────│                 │ │
│  │ (로컬)   │  host.docker.      │  Docker         │ │
│  └─────────┘  .internal         │  ┌───────────┐  │ │
│  ┌─────────┐                    │  │ WAS       │  │ │
│  │ Redis   │◄───────────────────│  │ :8080     │  │ │
│  │ (로컬)   │                    │  └───────────┘  │ │
│  └─────────┘                    │  ┌───────────┐  │ │
│                                 │  │ MinIO     │  │ │
│                                 │  │ :9000/9001│  │ │
│                                 │  └───────────┘  │ │
│                                 └─────────────────┘ │
└─────────────────────────────────────────────────────┘
```

---

## 🧪 Dev (개발/테스트 서버)

### 언제 사용?
- 팀원들이 공유하는 개발 서버에 배포할 때
- 프론트엔드와 통합 테스트할 때
- QA 테스트할 때

### 특징
- ✅ 모든 서비스가 Docker 안에서 실행
- ✅ Blue/Green 둘 다 실행 (배포 연습 가능)
- ✅ Nginx 리버스 프록시 사용
- ✅ DEBUG 로그 레벨
- ✅ 적당한 리소스 제한

### 실행 명령어
```bash
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d
```

### 접근 URL
- API: `http://dev.your-domain.com` (Nginx 통해 접근)
- MinIO Console: `http://dev.your-domain.com:9001`

### 아키텍처
```
┌────────────────────────────────────────────────────────────────┐
│                      Docker Network                            │
│  ┌───────┐  ┌───────┐  ┌───────┐                               │
│  │ MySQL │  │ Redis │  │ MinIO │                               │
│  └───────┘  └───────┘  └───────┘                               │
│       ▲          ▲          ▲                                  │
│       └──────────┼──────────┘                                  │
│                  │                                             │
│         ┌───────┴───────┐                                      │
│         │               │                                      │
│    ┌────┴────┐    ┌────┴────┐                                  │
│    │WAS Blue │    │WAS Green│                                  │
│    │ :8081   │    │ :8082   │                                  │
│    └────┬────┘    └────┬────┘                                  │
│         │              │                                       │
│         └──────┬───────┘                                       │
│           ┌────┴────┐                                          │
│           │  Nginx  │ :80                                      │
│           └─────────┘                                          │
└────────────────────────────────────────────────────────────────┘
```

---

## 🚀 Prod (운영 환경)

### 언제 사용?
- 실제 사용자에게 서비스할 때
- 최종 배포할 때

### 특징
- ✅ CPU/메모리 리소스 제한 (안정성)
- ✅ SSL/HTTPS 지원
- ✅ Grafana/Loki 모니터링
- ✅ INFO 로그 레벨 (성능 최적화)
- ✅ 무중단 배포 (Blue-Green)
- ✅ 로그 파일 크기/개수 제한

### 실행 명령어
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### 접근 URL
- API: `https://your-domain.com` (SSL)
- Grafana: `http://your-domain.com:8300`

### 아키텍처
```
┌────────────────────────────────────────────────────────────────┐
│                      Docker Network                            │
│  ┌───────┐  ┌───────┐  ┌───────┐  ┌───────┐  ┌─────────┐       │
│  │ MySQL │  │ Redis │  │ MinIO │  │ Loki  │  │ Grafana │       │
│  │ 4GB   │  │ 2GB   │  │ 2GB   │  │       │  │ :8300   │       │
│  └───────┘  └───────┘  └───────┘  └───────┘  └─────────┘       │
│       ▲          ▲          ▲          ▲                       │
│       └──────────┼──────────┘          │                       │
│                  │                     │                       │
│         ┌───────┴───────┐              │                       │
│         │               │              │                       │
│    ┌────┴────┐    ┌────┴────┐         │                        │
│    │WAS Blue │    │WAS Green│─────────┘                        │
│    │ 3GB     │    │ 3GB     │  (로그 전송)                      │
│    └────┬────┘    └────┬────┘                                  │
│         │              │                                       │
│         └──────┬───────┘                                       │
│           ┌────┴────┐                                          │
│           │  Nginx  │ :80, :443 (SSL)                          │
│           └─────────┘                                          │
└────────────────────────────────────────────────────────────────┘
```

---

## 📁 환경변수 파일 (.env) 차이점

| 항목 | .env.local | .env.dev | .env.prod |
|------|------------|----------|-----------|
| **SPRING_PROFILES_ACTIVE** | local | dev | prod |
| **JWT_SECRET_KEY** | 개발용 키 | 개발용 키 | ⚠️ 강력한 운영 키 |
| **DB 비밀번호** | 로컬 설정 | 개발용 | ⚠️ 강력한 비밀번호 |
| **OAuth Redirect URL** | localhost | dev.domain.com | domain.com |
| **Grafana** | ❌ | 선택적 | ✅ |

### 보안 주의사항
- ⚠️ `.env.*` 파일들은 모두 `.gitignore`에 포함됨
- ⚠️ `.env.prod`는 절대 Git에 커밋하지 말 것
- ⚠️ 운영 환경에서는 강력한 비밀번호/시크릿 키 사용

---

## 🔄 개발 워크플로우

```
개발자 PC (local)     개발 서버 (dev)      운영 서버 (prod)
     │                     │                    │
     │  git push           │                    │
     ├────────────────────►│                    │
     │                     │  테스트 완료         │
     │                     ├───────────────────►│
     │                     │                    │
   코딩/디버깅          통합 테스트           실제 서비스
     ▼                     ▼                    ▼
 IDE 직접 실행         Blue-Green 배포      무중단 배포
 또는 Docker          Nginx 리버스 프록시   SSL + 모니터링
```

---

## 💡 팁

### Local에서 Docker 없이 개발하기
만약 더 빠른 개발이 필요하다면, Docker 없이 IDE에서 직접 Spring Boot를 실행하는 것도 좋습니다:
```bash
./gradlew bootRun --args='--spring.profiles.active=local'
```

### 컨테이너 로그 확인
```bash
# 특정 서비스 로그
docker-compose logs -f was-blue

# 모든 서비스 로그
docker-compose logs -f
```

### 컨테이너 재시작
```bash
# 특정 서비스만 재시작
docker-compose restart was-blue

# 전체 재시작
docker-compose down && docker-compose -f docker-compose.yml -f docker-compose.local.yml up -d
```

