# Infra - 인프라 설정 디렉토리

이 디렉토리는 CI/CD 파이프라인과 인프라 서비스를 위한 설정 파일을 관리합니다.

## 디렉토리 구조

```
infra/
├── docker-compose.yml        # Jenkins + Nginx Proxy 통합 Compose
├── README.md                 # 이 파일
│
├── jenkins/
│   ├── Dockerfile            # Jenkins 커스텀 이미지
│   ├── plugins.txt           # 자동 설치 플러그인 목록
│   └── jenkins.yaml          # JCasC 설정 (선택)
│
├── nginx-proxy/
│   ├── nginx.conf            # Nginx 메인 설정
│   ├── conf.d/
│   │   ├── default.conf      # 라우팅 규칙
│   │   └── upstream.conf     # Blue/Green upstream
│   └── ssl/                  # SSL 인증서
│
└── monitoring/               # PLG Stack (선택적)
    ├── promtail.yml
    ├── loki.yml
    └── grafana/
```

## 빠른 시작

### 1. Jenkins 실행

```bash
# 프로젝트 루트에서 실행
cd infra

# Jenkins 빌드 및 실행
docker compose up -d jenkins

# 로그 확인
docker compose logs -f jenkins
```

### 2. 초기 관리자 비밀번호 확인

```bash
docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword
```

### 3. Jenkins 접속

- URL: http://localhost:8080
- 초기 비밀번호 입력 후 설정 마법사 진행

## Jenkins 설정 가이드

### 필수 플러그인 (자동 설치됨)

- **Pipeline**: workflow-aggregator, pipeline-stage-view
- **Git**: git, gitlab-plugin
- **Docker**: docker-workflow, docker-plugin
- **Credentials**: credentials, credentials-binding

### Credentials 설정

Jenkins 관리 → Credentials 에서 다음 항목 추가:

1. **gitlab-credentials**: GitLab 접근용 (Username/Password 또는 Token)
2. **ec2-ssh-key**: EC2 SSH 접근용 (SSH Private Key)
3. **docker-registry**: Docker Registry 접근용 (필요시)

### 파이프라인 생성

1. 새 Item → Pipeline 선택
2. Pipeline script from SCM 선택
3. Repository URL, Credentials 설정
4. Script Path: `backend/Jenkinsfile` 또는 `frontend/Jenkinsfile`

## Blue/Green 배포

### upstream 전환 방법

```bash
# scripts/switch-upstream.sh 사용
../scripts/switch-upstream.sh green

# 또는 수동으로 upstream.conf 수정 후
docker exec nginx-proxy nginx -s reload
```

## 리소스 요구사항

| 서비스 | 메모리 제한 | 권장 |
|--------|------------|------|
| Jenkins | 2048 MB | 2-4 GB |
| Nginx Proxy | 128 MB | 128 MB |

## 문제 해결

### Jenkins 컨테이너가 시작되지 않음

```bash
# 로그 확인
docker compose logs jenkins

# 볼륨 권한 문제일 경우
docker compose down
docker volume rm jenkins_home
docker compose up -d
```

### Docker 명령이 Jenkins 내에서 실행되지 않음

```bash
# docker.sock 권한 확인
ls -la /var/run/docker.sock

# Jenkins 컨테이너 내에서 docker 그룹 확인
docker exec jenkins id
```

## 참고 자료

- [Jenkins Docker 공식 문서](https://www.jenkins.io/doc/book/installing/docker/)
- [Jenkins Configuration as Code](https://www.jenkins.io/projects/jcasc/)
- [Nginx Reverse Proxy](https://docs.nginx.com/nginx/admin-guide/web-server/reverse-proxy/)

