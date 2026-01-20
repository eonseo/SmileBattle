# TODO & 이슈 정리

> 다음 세션에서 해결할 내용

---

## 현재 상태

- FastAPI 서버 기본 구조 완성
- `/analyze/batch` 엔드포인트 구현됨 (Base64 방식)

---

## 문제점

### 1. 프레임 전송 방식 미확정

**현재 구현:**
```
프론트 → Base64 문자열 10개 (JSON) → AI 서버
```

**문제:**
- 프론트팀이 **WebRTC** 사용 중
- Base64 인코딩은 비효율적 (33% 용량 증가, CPU 오버헤드)
- 실시간 화상회의에 적합하지 않을 수 있음

---

## 프론트팀에 확인할 것

1. WebRTC 영상에서 **어떻게 프레임 추출**하고 있어?
2. AI 서버에 **어떤 형식**으로 보낼 계획이야?
   - Base64 문자열? (현재 구현)
   - 바이너리 (Blob/File)?
   - multipart/form-data?

---

## 해결 방안 (프론트 답변에 따라 선택)

### A. Base64 유지 (현재 방식)
- 변경 없음
- 단점: 비효율적

### B. multipart/form-data로 변경
```python
@router.post("/analyze/batch")
async def analyze_batch(
    frames: List[UploadFile] = File(...)  # 파일 10개
):
```
- 바이너리 전송, Base64보다 효율적

### C. 바이너리 직접 전송
- 더 효율적이지만 구현 복잡

---

## 수정 필요 파일 (방식 변경 시)

| 파일 | 수정 내용 |
|------|----------|
| `api/schemas/analyze.py` | `BatchFramesRequest` 수정 또는 삭제 |
| `api/routers/analyze.py` | `/analyze/batch` 엔드포인트 수정 |
| `api/services/model_service.py` | 디코딩 로직 수정 |
| `docs/API_SPEC.md` | API 문서 업데이트 |

---

## 다음 세션 시작 명령

```
ai/smile-detection-ai/docs/CLAUDE_RULES.md 읽고,
ai/smile-detection-ai/docs/TODO_ISSUES.md 확인해서 이어서 작업해
```

---

*작성일: 2025-01-20*
