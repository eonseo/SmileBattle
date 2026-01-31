# 🦅 Jenkins CI/CD 가이드 (JENKINS_GUIDE.md)

본 문서는 프로젝트의 CI/CD 파이프라인(Jenkins)을 설정하고 운영하는 방법을 상세히 설명합니다.
`feat/jenkins-50` 브랜치 작업을 통해 **Dev/Prod 망분리** 및 **보안 강화(Credentials)**가 적용되었습니다.

---

## 🏗️ 1. 아키텍처 개요
- **Multi-Branch Pipeline**: Git Branch에 따라 배포 전략이 자동 분기됩니다.
    - `develop` 브랜치 ➔ **Dev Network** (개발 환경) 배포
    - `main` 브랜치 ➔ **Prod Network** (운영 환경 + Blue/Green) 배포
- **Security First**: 
    - 민감 정보(Password, Token)는 파일이나 환경변수가 아닌 **Jenkins Credentials**로 관리됩니다.
    - Jenkins 컨테이너는 호스트의 Docker Socket을 안전하게 마운트(GID 매핑)하여 사용합니다.

---

## 🚀 2. 초기 설정 (Getting Started)

### 2.1 호스트 Docker GID 확인 (Linux 환경)
Jenkins 컨테이너가 호스트의 Docker 데몬을 제어하려면 GID가 일치해야 합니다.
```bash
# 호스트 터미널에서 실행
grep docker /etc/group
# 출력 예: docker:x:999:user  -> GID는 999
```
만약 GID가 999가 아니라면, `.env` 파일에 아래 내용을 추가하세요.
```ini
DOCKER_GID=호스트_DOCKER_GID
```

### 2.2 Jenkins 실행
```bash
make infra-up
# 또는
cd infra && docker compose up -d jenkins
```

### 2.3 초기 비밀번호 확인
최초 실행 시 로그에서 비밀번호를 확인하거나 아래 명령어로 확인합니다.
```bash
docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword
```
접속 주소: `http://localhost:8080` (또는 설정한 도메인/jenkins)

---

## 🔐 3. 필수 Credentials 등록
Jenkins 관리자 페이지(`Manage Jenkins` > `Credentials`)에서 다음 ID로 Secret을 등록해야 파이프라인이 정상 동작합니다.

### 3.1 소스코드 및 레지스트리 접근
| ID | Type | 설명 |
| :--- | :--- | :--- |
| `gitlab-credentials` | Username with password | GitLab ID / Access Token |
| `docker-hub-credentials` | Username with password | (선택) Docker Hub ID / Access Token |

### 3.2 환경변수 파일 (`.env`) 등록 🌟
보안을 위해 `.env` 파일 내용은 Git에 포함되지 않으므로, Jenkins에 **Secret File** 형태로 등록해야 합니다.

1. `Add Credentials` 클릭.
2. **Kind**: `Secret file` 선택.
3. **File**: 
    - `env-dev`: 로컬의 `.env.dev` 파일 업로드 (+ `DOCKER_GID` 확인)
    - `env-prod`: 로컬의 `.env.prod` 파일 업로드 (+ `DOCKER_GID` 확인)
4. **ID**: 각각 `env-dev`, `env-prod` 입력.

> **Note**: `.env` 파일 내용이 변경되면 Jenkins에서 해당 Credential을 업데이트(재업로드) 해야 합니다.

---

## 🛠️ 4. 파이프라인 생성 (Blue Ocean 권장)

1. **New Item** 클릭 -> **Multibranch Pipeline** 선택.
2. **Branch Sources** -> **Git** 선택.
3. **Project Repository**: GitLab 리포지토리 URL 입력.
4. **Credentials**: 위에서 등록한 `gitlab-credentials` 선택.
5. **Scan Multibranch Pipeline Triggers**: `1 minute` 등 주기 설정 (또는 Webhook 연동).
6. 저장하면 자동으로 브랜치(`develop`, `main`)를 스캔하여 파이프라인을 생성합니다.

---

## 📝 5. 파이프라인 동작 방식 (`Jenkinsfile`)

### Develop Stage (`develop`)
1. **Checkout**: `develop` 브랜치 코드 다운로드.
2. **Build**: `./gradlew build -Pprofile=dev` 실행.
3. **Deploy**: `make dev-app-up`을 호출하여 **Backend(`dev-was`)와 Frontend**를 모두 배포합니다. (`.env.dev` 주입)

### Production Stage (`main`)
1. **Checkout**: `main` 브랜치 코드 다운로드.
2. **Build (Prod)**: Backend(`dev-was`)를 테스트 없이 빌드합니다. (테스트는 Develop 단계에서 완료 가정)
3. **Deploy Frontend**: `make deploy-frontend`를 호출하여 프론트엔드를 배포합니다. (`.env.prod` 주입)
4. **Deploy Backend**: `make deploy-prod` 명령어를 호출하여 **Blue/Green 무중단 배포** 수행.
   - Nginx 설정을 확인하고 Traffic을 전환합니다.

---

## ⚠️ 6. 주의사항 및 트러블슈팅
- **Git CRLF**: `scripts/*.sh` 파일은 반드시 LF로 저장되어야 합니다. `.gitattributes` 파일이 이를 강제하지만, 로컬에서 파일이 깨져 보일 경우 `git add --renormalize .`를 실행하세요.
- **Rollback (긴급 복구)**: 배포 직후 문제가 발생하면, 이전 버전(반대쪽 Traffic)으로 즉시 전환할 수 있습니다.
    ```bash
    # 현재 Blue에 배포했다가 문제가 생긴 경우 -> Green으로 복구
    ./scripts/switch-upstream.sh green
    ```
- **Gradle 권한**: 리포지토리의 `gradlew` 파일에 실행 권한(`chmod +x`)이 있어야 합니다.
