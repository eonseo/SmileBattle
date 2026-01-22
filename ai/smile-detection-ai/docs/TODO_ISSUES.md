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

## 완료된 작업 (2025-01-22)

### Baseline 성능 측정 완료

**데이터 수집:**
- 80개 시퀀스 (Smile 40, Non-smile 40)
- 촬영 프로토콜: 준비(3초) → 웃음(3초) → 멈춤(3초)
- 추출 구간: 1~2초(non-smile), 4~5초(smile)

**Baseline 결과 (threshold=0.5):**
| 지표 | 값 |
|------|-----|
| Accuracy | 65.00% |
| Precision | 62.50% |
| Recall | 75.00% |
| F1 Score | 68.18% |
| ROC AUC | 0.6606 |
| Optimal Threshold | 0.8659 |

**생성된 스크립트:**
- `scripts/collect_data.py` - 데이터 수집
- `scripts/visualize_data.py` - 시각화/검증
- `scripts/evaluate_baseline.py` - 평가

---

## 다음 할 일 (우선순위 순)

### 1. 파인튜닝 실행 (즉시)

**상황**: 학습용 데이터가 `data/collected/`에 수집 완료됨

**해야 할 것**:
1. 파인튜닝 스크립트 작성 (`scripts/finetune.py`)
   - 원본 PyTorch 모델 로드 (`src/models/smile_detector_dual.py` 참고)
   - `data/collected/` 데이터로 학습
   - Y자형 듀얼 헤드 구조 유지 (분류 + 회귀)
   - 입력: (batch, 5, 3, 224, 224)
2. 파인튜닝 실행
3. ONNX로 변환 (`models/smile_detector_finetuned.onnx`)
4. `data/eval/`로 평가 (`scripts/evaluate_baseline.py` 재사용, 모델 경로만 변경)
5. Baseline과 비교 리포트 작성 (`docs/FINETUNED_REPORT.md`)

**참고 파일**:
- Baseline 결과: `docs/BASELINE_REPORT.md`
- 모델 구조: `docs/NOTION_02_아키텍처_상세설계.md`
- 평가 스크립트: `scripts/evaluate_baseline.py`
- 기존 학습 코드: `src/training/trainer.py`

**Baseline 결과 (비교 기준)**:
| 지표 | Baseline | 목표 |
|------|----------|------|
| Accuracy | 65.00% | 85%+ |
| F1 Score | 68.18% | 87%+ |
| ROC AUC | 0.6606 | 0.90+ |

---

### 2. 이후 작업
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
