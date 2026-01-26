# 파인튜닝 A/B 테스트 - 실험 2: 30 Epochs

**실험일**: 2026-01-26
**목적**: 에폭 수를 줄여 과적합 완화 (50 → 30)

---

## 🔧 실험 설정

### 학습 파라미터
- **에폭 수**: **30 epochs** (이전: 50)
- **Early Stopping**: Patience 10 (적용됨)
- **배치 크기**: 4
- **학습률**: 5e-5
- **Train/Val Split**: 9:1 (Train: 170, Val: 19)
- **디바이스**: CPU
- **소요 시간**: 약 4.2분

### 데이터셋
- **학습 데이터**: 170개 시퀀스
- **검증 데이터**: 19개 시퀀스
- **평가 데이터**: 80개 시퀀스 (Smile: 40, Non-smile: 40)

### 학습 결과
- **Best Val Loss**: 0.0011
- **Final Train Loss**: ~0.7
- **Early Stopping**: 발동 안 함 (30 epochs 완주)

---

## 📊 성능 평가 결과

### 정량적 지표 (Threshold = 0.5)

| 지표 | 값 | Baseline 대비 | 목표 |
|------|-----|---------------|------|
| **Accuracy** | 65.00% | ±0% | 85%+ |
| **Precision** | 68.75% | **+6.25%p** ✅ | 85%+ |
| **Recall** | 55.00% | **-20.0%p** ❌ | 90%+ |
| **F1 Score** | 61.11% | -7.07%p | 87%+ |
| **ROC AUC** | 0.7325 | +0.0719 ✅ | 0.90+ |
| **Optimal Threshold** | 0.0004 | - | - |

### Confusion Matrix

```
                 Predicted
                 Non-Smile  Smile
Actual Non-Smile      30      10
Actual Smile          18      22
```

### 에러 분석

| 에러 유형 | 개수 | 비율 | 설명 |
|-----------|------|------|------|
| **False Positive (FP)** | 10 | 25.0% | 안 웃었는데 웃었다고 판정 |
| **False Negative (FN)** | 18 | 45.0% | **웃었는데 못 찾음** ⚠️ |
| True Positive (TP) | 22 | 55.0% | 웃음 정확히 탐지 |
| True Negative (TN) | 30 | 75.0% | 무표정 정확히 탐지 |

---

## 📈 비교 분석

### Baseline vs 30 Epochs

| 지표 | Baseline | **30 Epochs** | 변화 |
|------|----------|---------------|------|
| Accuracy | 65.00% | **65.00%** | ±0% |
| Precision | 62.50% | **68.75%** | ⬆️ +6.25%p ✅ |
| Recall | 75.00% | **55.00%** | ⬇️ -20.0%p ❌ |
| F1 Score | 68.18% | **61.11%** | ⬇️ -7.07%p |
| ROC AUC | 0.6606 | **0.7325** | ⬆️ +0.0719 ✅ |

### 50 Epochs vs 30 Epochs

| 지표 | 50 Epochs | **30 Epochs** | 변화 |
|------|-----------|---------------|------|
| Accuracy | 62.50% | **65.00%** | ⬆️ +2.5%p |
| Precision | 61.36% | **68.75%** | ⬆️ +7.39%p |
| Recall | 67.50% | **55.00%** | ⬇️ -12.5%p |
| F1 Score | 64.29% | **61.11%** | ⬇️ -3.18%p |
| ROC AUC | 0.7347 | **0.7325** | ⬇️ -0.0022 |
| Val Loss | 0.0003 | **0.0011** | ⬆️ (덜 과적합) |

---

## 🔍 결과 분석

### ✅ 개선된 점

1. **과적합 완화**
   - Val Loss: 0.0003 (50ep) → 0.0011 (30ep)
   - 학습 데이터 암기 정도 감소

2. **Accuracy 회복**
   - 62.5% (50ep) → 65.0% (30ep)
   - Baseline과 동일한 수준 달성

3. **Precision 향상**
   - 61.36% (50ep) → 68.75% (30ep)
   - False Positive 감소: 17개 → 10개

4. **ROC AUC 개선**
   - 0.6606 (Baseline) → 0.7325 (30ep)
   - 전반적인 분류 성능 향상

### ❌ 문제점

1. **Recall 심각한 하락**
   - 75.0% (Baseline) → 55.0% (30ep)
   - **False Negative 증가**: 10개 → 18개
   - **웃은 사람의 45%를 놓침**

2. **F1 Score 하락**
   - 68.18% (Baseline) → 61.11% (30ep)
   - Precision-Recall 균형 악화

3. **Optimal Threshold 이상**
   - 0.0004 (거의 0에 가까움)
   - 모델이 매우 낮은 확률값만 출력
   - 학습/평가 데이터 분포 불일치 의심

### 해석

**30 epochs는 50 epochs보다 과적합이 덜하지만:**
- **보수적 예측 경향**: Precision ↑, Recall ↓
- **웃음 탐지 능력 저하**: FN 18개 (45%)
- **Trade-off 불균형**: Precision 향상이 Recall 희생을 정당화하지 못함

---

## 💡 원인 가설

### 1️⃣ 데이터 부족 (근본 원인)
- **현재**: 170개 학습 샘플
- **권장**: 최소 1,000~10,000개
- **결과**: 일반화 능력 부족, 패턴 학습 불충분

### 2️⃣ 학습/평가 데이터 분포 불일치
- **학습 데이터**: `data/collected` (특정 환경/시점)
- **평가 데이터**: `data/eval` (다른 환경/시점)
- **Optimal Threshold 0.0004**: 심각한 분포 차이 시사

### 3️⃣ 학습 부족
- **30 epochs**: 과적합은 줄었으나 학습이 불충분
- **증거**: Recall 하락 (웃음 패턴 학습 미흡)
- **필요**: 적절한 균형점 찾기 (35~40 epochs?)

### 4️⃣ Threshold 최적화 필요
- **현재**: Threshold 0.5 사용
- **Optimal**: 0.0004 (모델 출력 분포 참고)
- **개선 가능성**: Threshold 조정으로 Recall 개선 가능

---

## 🎯 결론 및 다음 단계

### 결론

> **30 epochs 파인튜닝은 50 epochs보다 과적합이 덜하나,**
> **Baseline 대비 의미있는 성능 개선 실패**

**주요 발견:**
- Precision만 개선 (+6.25%p)
- Recall 심각한 하락 (-20.0%p)
- 전반적으로 Baseline과 비슷하거나 일부 악화

**핵심 문제:**
1. **데이터 부족** (170개)
2. **학습/평가 분포 불일치**
3. **모델 출력 분포 이상**

### 다음 실험 계획

#### 단기 실험
- [ ] **10 Epochs 재학습**: 

#### 중기 계획
- [ ] **데이터 추가 수집**: 최소 500개 목표
- [ ] **Data Augmentation**: 회전, 밝기, 노이즈 등
- [ ] **Cross-validation**: Robust 평가

#### 장기 계획
- [ ] **모델 아키텍처 재검토**
- [ ] **Transfer Learning 개선**
- [ ] **Ensemble 방법 검토**

---

## 📁 결과 파일

### 평가 결과
- `data/evaluation/baseline_results_20260126_113738.json`
- `data/evaluation/baseline_roc_20260126_113738.png`

### 학습 체크포인트
- `checkpoints/finetune_20260126_113040/best_model.pth`
- `models/smile_detector_finetuned.onnx` (30 epochs 버전)

---

**이전**: [50 Epochs 실험](./FINETUNING_AB_TEST_50EPOCHS.md)
**다음**: 최종 비교 보고서
