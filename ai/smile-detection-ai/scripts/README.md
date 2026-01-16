# Scripts 디렉토리

데이터 다운로드, 전처리, 학습을 위한 유틸리티 스크립트

---

## 📥 `download_datasets.py`

데이터셋 자동 다운로드 스크립트

### 사전 준비

1. Kaggle 계정 생성
2. Kaggle API 토큰 설치 (`~/.kaggle/kaggle.json`)
3. Kaggle API 설치: `pip install kaggle`

### 사용법

```bash
# venv 활성화
venv\Scripts\activate

# 스크립트 실행
python scripts/download_datasets.py
```

### 다운로드 가능한 데이터셋

- **GENKI-4K** (필수) - 웃음 감지 Binary Classification
- **FER2013** (필수) - 표정 분류 Multi-class Classification
- **SMILES** (선택) - 웃음 감지 보조
- **CelebA** (선택) - 대규모 웃음 감지

### 저장 위치

```
data/raw/
├── genki4k/
├── fer2013/
├── smiles/
└── celeba/
```

---

## 🔄 향후 추가될 스크립트

- `preprocess_data.py` - 데이터 전처리
- `train_dual_head.py` - Dual-Head 모델 학습
- `evaluate_model.py` - 모델 평가
- `export_model.py` - 모델 배포용 변환

---

**자세한 가이드**: [`docs/데이터셋_다운로드_가이드.md`](../docs/데이터셋_다운로드_가이드.md)
