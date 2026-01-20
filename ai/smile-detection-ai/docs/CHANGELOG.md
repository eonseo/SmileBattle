# 변경 이력 (Changelog)

> Claude가 이전 작업 내용 파악용으로 참조

---

## 2025-01-20

### FastAPI 서버 구현
- `api/` 폴더 생성 - FastAPI 서버 코드
- `api/main.py` - 서버 진입점, CORS 설정
- `api/routers/health.py` - GET /health 엔드포인트
- `api/routers/analyze.py` - POST /analyze/image, /analyze/base64, /analyze/batch 엔드포인트
- `api/routers/settings.py` - GET, PATCH /settings 엔드포인트
- `api/schemas/` - Pydantic 스키마 정의 (BatchFramesRequest 추가)
- `api/services/model_service.py` - 모델 로딩 및 추론 서비스 (싱글톤, analyze_sequence 추가)

### 배치 API 추가 (Y자형 듀얼헤드)
- `POST /analyze/batch` - 10프레임 시퀀스 배치 분석
- 입력: `(1, seq_len, C, H, W)` 형태로 LSTM에 전달
- Smile Head: 시퀀스 전체의 시간적 패턴으로 웃음 판단
- Emotion Head: 마지막 프레임 기준 감정 분류

### 아키텍처 결정
- HTTP 전용 (WebSocket 제외)
- 구조: `AI 서버 ←─HTTP─→ 프론트 ←─WS─→ 백엔드`

### 문서 추가
- `CLAUDE_RULES.md` 생성 - Claude 작업 규칙 정의
- `PROJECT_STRUCTURE.md` 생성 - 프로젝트 구조 요약
- `CHANGELOG.md` 생성 - 변경 이력 추적
- `API_SPEC.md` 업데이트 - v1.1.0, HTTP 전용

### 규칙 정의
- 토큰 최소화 원칙 수립
- 작업 스코프: `ai/smile-detection-ai/` 만 접근
- 백엔드/프론트엔드 폴더 접근 금지

---

## 형식 가이드

```markdown
## YYYY-MM-DD

### 카테고리 (추가/수정/삭제/버그수정)
- 변경 내용
- 관련 파일: `파일경로`
```

---

*FastAPI 서버 작업 시작하면 여기에 기록*
