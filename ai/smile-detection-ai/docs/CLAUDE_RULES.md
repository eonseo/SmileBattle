# Claude 작업 규칙

## 최우선 원칙: 토큰 최소화

---

## 1. 스코프 제한

- **작업 폴더**: `ai/smile-detection-ai/` 만 접근
- **금지**: 백엔드, 프론트엔드 폴더 절대 접근 금지
- **작업 시작 시**: `cd ai/smile-detection-ai/`

---

## 2. 토큰 절약 전략

### 코드 읽기 최소화
- 전체 코드를 매번 읽지 않음
- **먼저** `docs/` 폴더의 md 파일 확인
- md 파일 기반으로 필요한 파일만 선택적 접근

### 참조 우선순위
1. `docs/PROJECT_STRUCTURE.md` - 프로젝트 구조
2. `docs/CHANGELOG.md` - 최근 변경사항
3. 해당 md에서 언급된 파일만 직접 확인

---

## 3. 문서화 규칙

### 변경 발생 시
- `docs/CHANGELOG.md`에 변경 내용 기록
- 구조 변경 시 `docs/PROJECT_STRUCTURE.md` 업데이트

### 문서 목록
| 파일 | 용도 |
|------|------|
| `CLAUDE_RULES.md` | 이 파일. Claude 작업 규칙 |
| `PROJECT_STRUCTURE.md` | 프로젝트 구조 요약 |
| `CHANGELOG.md` | 변경 이력 |
| `API_SPEC.md` | API 명세 (팀원에게 받으면 업데이트) |

---

## 4. FastAPI 서버 작업

- API 명세서는 팀원에게 별도 전달받음
- 프론트/백엔드 코드 참조 없이 명세서 기반 작업
- 명세서 받으면 `docs/API_SPEC.md` 업데이트

---

## 5. 세션 시작 시 Claude에게 전달할 내용

```
ai/smile-detection-ai/docs/CLAUDE_RULES.md 읽고 규칙 따라서 작업해
```

---

*최종 수정: 2025-01-20*
