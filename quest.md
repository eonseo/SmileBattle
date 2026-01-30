# 이미지 업로드 오류 분석 및 해결 방안

## 문제 현상
1. **회원가입 시 이미지 저장 후 다음 페이지 이동 불가** - 건너뛰기만 가능
2. **프로필 페이지에서 이미지 업로드 실패** - "이미지 업로드에 실패했습니다" 오류 메시지

---

## 원인 분석

### 핵심 원인: Presigned URL 서명과 호스트명 불일치 (Backend)

**S3/MinIO Presigned URL의 서명은 `host` 헤더를 포함하여 계산됩니다.**

현재 흐름:
1. 백엔드 MinioClient가 `http://minio:9000` (Docker 내부)으로 설정됨
2. Presigned URL 생성: `http://minio:9000/bucket/file.jpg?...Signature=xxx`
3. 서명은 `host: minio:9000`을 기준으로 계산됨
4. 브라우저가 `minio` 호스트명을 알 수 없어 접속 불가 (`ERR_NAME_NOT_RESOLVED`)
5. 호스트를 `localhost:9000`으로 변환하면 서명 불일치로 `403 Forbidden`

**즉, 프론트에서 URL만 바꾸는 것으로는 해결 불가. 반드시 백엔드에서 Presigned URL을 공개 호스트 기준으로 생성해야 합니다.**

### 확인된 에러 로그

```
# 1단계: Docker 내부 호스트명 → 브라우저 접근 불가
PUT http://minio:9000/profile-images/... net::ERR_NAME_NOT_RESOLVED

# 2단계: 호스트 변환 후 → 서명 불일치
PUT http://localhost:9000/profile-images/... 403 (Forbidden)
```

### 추가 원인: MinIO 설정값 누락

**파일 위치**: `backend/.env`, `backend/docker-compose.local.yml`

누락된 환경변수:
- `MINIO_BUCKET` - 버킷 이름
- `MINIO_PRESIGNED_URL_EXPIRY` - Presigned URL 유효시간
- `MINIO_PUBLIC_ENDPOINT` - 브라우저 접근용 공개 엔드포인트

> `application.yml`에 기본값으로 추가하여 일부 해결됨 (bucket: `profile-images`, expiry: `300`)

---

## 해결 방안

### Step 1: MinioConfig.java 수정 - 공개용 MinioClient 추가

**파일**: `backend/src/main/java/ssafy/E207/global/config/MinioConfig.java`

Presigned URL 생성 전용 공개 MinioClient를 추가해야 합니다.

```java
@Getter
@Setter
@Configuration
@ConfigurationProperties(prefix = "minio")
public class MinioConfig {

    private String endpoint;           // Docker 내부: http://minio:9000
    private String publicEndpoint;     // 브라우저용: http://localhost:9000
    private String accessKey;
    private String secretKey;
    private String bucket;
    private int presignedUrlExpiry;

    /**
     * 내부 통신용 MinioClient (stat, delete 등 백엔드→MinIO 직접 통신)
     */
    @Bean
    public MinioClient minioClient() {
        return MinioClient.builder()
                .endpoint(endpoint)
                .credentials(accessKey, secretKey)
                .build();
    }

    /**
     * Presigned URL 생성 전용 MinioClient
     * 브라우저가 접근 가능한 공개 엔드포인트를 사용하여
     * 서명에 올바른 host가 포함되도록 함
     */
    @Bean
    public MinioClient publicMinioClient() {
        String presignedEndpoint = (publicEndpoint != null && !publicEndpoint.isBlank())
                ? publicEndpoint
                : endpoint;
        return MinioClient.builder()
                .endpoint(presignedEndpoint)
                .credentials(accessKey, secretKey)
                .build();
    }
}
```

### Step 2: MinioService.java 수정 - publicMinioClient 사용

**파일**: `backend/src/main/java/ssafy/E207/domain/user/service/MinioService.java`

```java
@Slf4j
@Service
@RequiredArgsConstructor
public class MinioService {

    private final MinioClient minioClient;            // 내부 통신용 (stat, delete)
    private final MinioClient publicMinioClient;      // Presigned URL 생성용

    // ... 기존 필드 ...

    public UploadProfileImageResponse generatePresignedUrl(UserPrincipal principal, UploadProfileImageRequest request) {
        // ... 기존 검증 로직 ...

        try {
            // publicMinioClient로 Presigned URL 생성 (host: localhost:9000 기준 서명)
            String presignedUrl = publicMinioClient.getPresignedObjectUrl(
                    GetPresignedObjectUrlArgs.builder()
                            .method(Method.PUT)
                            .bucket(minioConfig.getBucket())
                            .object(objectKey)
                            .expiry(minioConfig.getPresignedUrlExpiry(), TimeUnit.SECONDS)
                            .build()
            );

            log.info("[MinIO] Presigned URL 생성 완료: userIdentifier={}, objectKey={}", userIdentifier, objectKey);
            return UploadProfileImageResponse.of(presignedUrl, objectKey);

        } catch (Exception e) {
            log.error("[MinIO] Presigned URL 생성 실패", e);
            throw MinioException.presignedUrlFailed();
        }
    }

    // checkObjectExists, deleteObject 등은 기존 minioClient (내부용) 그대로 사용
}
```

**주의**: `@RequiredArgsConstructor`로 두 개의 MinioClient를 주입받으면 스프링이 이름으로 매칭합니다. 만약 충돌하면 `@Qualifier` 사용:

```java
public MinioService(
    @Qualifier("minioClient") MinioClient minioClient,
    @Qualifier("publicMinioClient") MinioClient publicMinioClient,
    MinioConfig minioConfig,
    JwtTokenProvider jwtTokenProvider
) { ... }
```

### Step 3: application.yml에 publicEndpoint 추가

**파일**: `backend/src/main/resources/application.yml`

```yaml
minio:
  endpoint: ${MINIO_ENDPOINT:http://localhost:9000}
  public-endpoint: ${MINIO_PUBLIC_ENDPOINT:http://localhost:9000}
  access-key: ${MINIO_ACCESS_KEY:minioadmin}
  secret-key: ${MINIO_SECRET_KEY:minioadmin}
  bucket: ${MINIO_BUCKET:profile-images}
  presigned-url-expiry: 300
```

### Step 4: docker-compose.local.yml에 환경변수 추가

**파일**: `backend/docker-compose.local.yml`

```yaml
# MinIO (Docker MinIO 컨테이너로 접속)
- MINIO_ENDPOINT=http://minio:9000              # 백엔드 내부 통신용
- MINIO_PUBLIC_ENDPOINT=http://localhost:9000    # 브라우저용 Presigned URL
- MINIO_ACCESS_KEY=${MINIO_ROOT_USER}
- MINIO_SECRET_KEY=${MINIO_ROOT_PASSWORD}
- MINIO_BUCKET=${MINIO_BUCKET:-profile-images}
```

### Step 5: .env 파일 수정

**파일**: `backend/.env`

```env
# MinIO (Docker)
MINIO_ROOT_USER=admin
MINIO_ROOT_PASSWORD=admin123
MINIO_BUCKET=profile-images
MINIO_PUBLIC_ENDPOINT=http://localhost:9000
```

### Step 6: MinIO 버킷 생성

Docker 컨테이너 실행 후:
1. http://localhost:9001 접속 (MinIO Console)
2. admin / admin123 로그인
3. Buckets > Create Bucket > `profile-images` 생성
4. 버킷이 이미 있는지 확인 (application.yml 기본값이 `profile-images`)

---

## 프론트엔드 수정사항 (완료됨)

### 1. Presigned URL 호스트 변환
- **파일**: `frontend/src/lib/axios.ts` - `toPublicMinioUrl()` 함수
- **파일**: `frontend/.env.local` - `VITE_MINIO_PUBLIC_URL=http://localhost:9000`
- `SignupProfile.tsx`, `ProfilePage.tsx`에서 사용 중

> **참고**: 백엔드가 Step 1~4 수정을 완료하면 프론트의 `toPublicMinioUrl()` 변환은
> 자연스럽게 불필요해집니다 (URL이 이미 `localhost:9000` 기준으로 생성되므로).
> 하지만 안전장치로 유지해도 무방합니다.

### 2. 회원가입 요청 시 Authorization 헤더 제외
- **파일**: `frontend/src/lib/axios.ts`
- registerToken이 body에 있는 회원가입 관련 요청은 Authorization 헤더를 추가하지 않음

---

## 테스트 체크리스트

1. [ ] `MinioConfig.java`에 `publicEndpoint` 필드 + `publicMinioClient` Bean 추가
2. [ ] `MinioService.java`에서 Presigned URL 생성 시 `publicMinioClient` 사용
3. [ ] `application.yml`에 `public-endpoint` 추가
4. [ ] `docker-compose.local.yml`에 `MINIO_PUBLIC_ENDPOINT` 환경변수 추가
5. [ ] `.env`에 `MINIO_PUBLIC_ENDPOINT=http://localhost:9000` 추가
6. [ ] Docker 컨테이너 재시작: `docker-compose -f docker-compose.yml -f docker-compose.local.yml up -d --build`
7. [ ] MinIO 콘솔에서 `profile-images` 버킷 존재 확인
8. [ ] 회원가입 이미지 업로드 테스트
9. [ ] 프로필 페이지 이미지 업로드 테스트

---

## 참고 파일 경로

| 파일 | 수정 필요 | 설명 |
|------|-----------|------|
| `backend/src/main/java/ssafy/E207/global/config/MinioConfig.java` | **수정** | publicMinioClient Bean 추가 |
| `backend/src/main/java/ssafy/E207/domain/user/service/MinioService.java` | **수정** | publicMinioClient로 Presigned URL 생성 |
| `backend/src/main/resources/application.yml` | **수정** | public-endpoint 속성 추가 |
| `backend/docker-compose.local.yml` | **수정** | MINIO_PUBLIC_ENDPOINT 환경변수 추가 |
| `backend/.env` | **수정** | MINIO_PUBLIC_ENDPOINT 값 추가 |
| `frontend/src/lib/axios.ts` | 완료 | toPublicMinioUrl 함수 (안전장치) |
| `frontend/src/components/auth/SignupProfile.tsx` | 완료 | toPublicMinioUrl 적용 |
| `frontend/src/components/ProfilePage.tsx` | 완료 | toPublicMinioUrl 적용 |
