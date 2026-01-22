# TODO & 이슈 정리

> 다음 세션에서 해결할 내용

---

## 현재 상태

- FastAPI 서버 기본 구조 완성
- `/analyze/batch` 엔드포인트 구현됨 (Base64 방식, 테스트용)
- `/analyze/binary-batch` 엔드포인트 구현됨 (Binary 방식, 프로덕션용) ✅

---

## 완료된 작업 (2025-01-21)

### Binary 배치 API 구현 완료

**프론트와 협의 결과:**
- 전송 방식: Binary (application/octet-stream)
- 텐서 shape: (1, 5, 3, 224, 224)
- 정규화: 0~1 (프론트에서 완료)
- 채널 순서: RGB
- 윈도우 설정: Window=5, Stride=4 (1프레임 오버랩)

**수정된 파일:**
- `api/schemas/analyze.py` - Binary 응답 스키마 추가
- `api/services/model_service.py` - `analyze_binary_batch()` 메서드 추가
- `api/routers/analyze.py` - `/analyze/binary-batch` 엔드포인트 추가
- `docs/API_SPEC.md` - API 문서 업데이트

---

## 다음 할 일

- [ ] 파인튜닝 성능 비교 실험
  - 평가 지표: Accuracy, Precision, Recall, F1, ROC/AUC, Optimal Threshold
  - 학습/평가 데이터셋 직접 수집 예정
- [ ] 프론트와 연동 테스트 (프레임 5, Stride 4로 변경)
- [ ] GPU 환경에서 성능 테스트
- [ ] 에러 핸들링 강화 (필요 시)

---

## 다음 세션 시작 명령

```
ai/smile-detection-ai/docs/CLAUDE_RULES.md 읽고,
ai/smile-detection-ai/docs/TODO_ISSUES.md 확인해서 이어서 작업해
```

---

*최종 수정: 2025-01-22*
