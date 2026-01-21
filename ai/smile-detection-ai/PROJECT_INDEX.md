# PROJECT INDEX - Smile Detection AI

> AI에게 이 파일 먼저 읽으라고 하면 토큰 절약됨
> "PROJECT_INDEX.md 읽고, [작업할 파일] 수정해줘"

---

## 프로젝트 개요
- **목적**: 개그배틀 게임용 실시간 웃음 감지
- **아키텍처**: CNN(MobileNetV3) + LSTM Hybrid, Dual Head
- **프레임워크**: PyTorch, FastAPI, OpenCV, MediaPipe

---

## 핵심 파일 위치

### 모델 정의
| 파일 | 설명 |
|------|------|
| `src/models/smile_detector.py` | 기본 웃음 감지 모델 |
| `src/models/smile_detector_dual.py` | Dual Head 모델 (웃음 + 표정) |
| `src/models/__init__.py` | 모델 export |

### 데이터셋
| 파일 | 설명 |
|------|------|
| `src/data/dataset.py` | 기본 데이터셋 클래스 |
| `src/data/fer2013_dataset.py` | FER2013 표정 데이터셋 |
| `src/data/genki4k_dataset.py` | GENKI-4K 웃음 데이터셋 |
| `src/data/smiles_dataset.py` | Smiles 데이터셋 |
| `src/data/multi_dataset.py` | 멀티 데이터셋 통합 |
| `src/data/balanced_sampler.py` | 균형 샘플링 |

### 학습
| 파일 | 설명 |
|------|------|
| `train.py` | 메인 학습 스크립트 |
| `src/training/trainer.py` | Trainer 클래스 |
| `src/training/loss.py` | Multi-task Loss 정의 |
| `config.yaml` | 학습/모델 설정 |

### 유틸리티
| 파일 | 설명 |
|------|------|
| `src/utils/config.py` | 설정 로더 |
| `src/utils/metrics.py` | 평가 지표 |

### 스크립트
| 파일 | 설명 |
|------|------|
| `scripts/download_datasets.py` | 데이터셋 다운로드 |
| `scripts/preprocess_video.py` | 비디오 전처리 |
| `scripts/record_video.py` | 비디오 녹화 |
| `scripts/verify_smiles_dataset.py` | 데이터셋 검증 |
| `scripts/export_onnx.py` | ONNX 변환 스크립트 |

### 테스트
| 파일 | 설명 |
|------|------|
| `test_model.py` | 모델 테스트 |
| `test_dual_head_model.py` | Dual Head 테스트 |
| `test_webcam.py` | 웹캠 실시간 테스트 |
| `test_dataloaders.py` | 데이터로더 테스트 |
| `test_multi_task_loss.py` | Loss 테스트 |
| `test_balanced_sampling.py` | 샘플링 테스트 |
| `test_validation_split.py` | 검증 분할 테스트 |

---

## 주요 클래스/함수

### 모델
```
DualHeadSmileCNN_LSTM  # src/models/smile_detector_dual.py
├── backbone: MobileNetV3
├── lstm: Bidirectional LSTM
├── head1: 웃음 감지 (Binary)
└── head2: 표정 분류 (7-class)
```

### 데이터셋 클래스
```
SmileDataset         # src/data/dataset.py - 기본
FER2013Dataset       # src/data/fer2013_dataset.py
GENKI4KDataset       # src/data/genki4k_dataset.py
SmilesDataset        # src/data/smiles_dataset.py
MultiDataset         # src/data/multi_dataset.py
```

### Loss
```
MultiTaskLoss        # src/training/loss.py
├── head1_loss: BCE (웃음)
├── head2_loss: CrossEntropy (표정)
└── adaptive weighting 지원
```

---

## 설정 (config.yaml 요약)

| 항목 | 값 |
|------|-----|
| backbone | mobilenet_v3_small |
| image_size | 224x224 |
| batch_size | 32 |
| epochs | 30 |
| lr | 0.001 |
| optimizer | adam |
| scheduler | cosine |
| early_stopping | patience=10 |

---

## 데이터 경로
```
data/
├── raw/                    # 원본 데이터
│   └── smiles/            # Smiles 데이터셋
├── processed/             # 전처리된 데이터
└── finetune/              # 파인튜닝용 데이터
```

---

## 현재 작업 컨텍스트
<!-- 작업할 때마다 여기 업데이트 -->

**현재 브랜치**: `fast-api-11`

**마지막 작업** (2025-01-21):
- Window=3, Stride=2로 변경 (10프레임에서 축소)
- HTTP 오버헤드 식별 (Server Time 12ms, HTTP Total이 병목)
- ONNX 변환 스크립트 작성 및 실행 (`scripts/export_onnx.py`)
- ONNX 모델 생성: `models/smile_detector.onnx` (7.36MB)
- 프론트엔드 직접 추론 가이드 작성 (`docs/FRONTEND_INFERENCE.md`)

**다음 할 일**:
- [ ] 프론트에서 ONNX Runtime Web으로 직접 추론 연동
- [ ] MediaPipe 얼굴 탐지 + ONNX 추론 통합
- [ ] 성능 비교 테스트 (서버 API vs 프론트 직접 추론)

---

## 자주 쓰는 명령어

```bash
# 환경 체크
python check_environment.py

# 학습 실행
python train.py

# 테스트 실행
python test_model.py
python test_dual_head_model.py

# 데이터셋 다운로드
python scripts/download_datasets.py
```

---

## Cline 비용 절약 설정

### API 키 전환 방법 (Cline)
1. VSCode 왼쪽 사이드바에서 **Cline 아이콘** 클릭 (로봇 모양)
2. Cline 채팅창 상단의 **톱니바퀴(설정)** 클릭
3. **API Provider** → `Anthropic` 선택
4. **API Key** 입력
   - https://console.anthropic.com/settings/keys 에서 발급
   - "Create Key" 클릭 → 복사 → 붙여넣기
5. **Model** → `claude-3-5-haiku-20241022` 선택
6. **Done** 클릭

### 모델 선택 가이드
| 작업 유형 | 모델 | 비용 |
|----------|------|------|
| 단순 코딩, 버그 수정, 바이브 코딩 | **Haiku 3.5** | $0.25/1M input |
| 아키텍처 설계, 복잡한 로직 | Sonnet 4 | $3/1M input |
| 코드 리뷰, 대규모 리팩토링 | Sonnet 4 | $3/1M input |

### 예상 월 비용
- Haiku 80% + Sonnet 20% 사용 시: **~$20-30/월**
- Pro 구독($20)과 비슷하지만 한도 없음

---

## 토큰 절약 팁

### 프롬프트 작성법
1. **파일 수정 요청 시**: "PROJECT_INDEX.md 읽고, src/models/smile_detector_dual.py 수정해줘"
2. **설명 생략**: "설명 없이 코드만"
3. **특정 함수만**: "DualHeadSmileCNN_LSTM의 forward() 수정해줘"
4. **파일 경로 직접 지정**: AI가 탐색하는 토큰 절약
5. **청크 단위 작업**: 한번에 전체 말고 파일 하나씩

### .clinerules 설정 (선택)
프로젝트 루트에 `.clinerules` 파일 만들기:
```
- 코드 설명 최소화
- 변경된 부분만 출력
- PROJECT_INDEX.md 항상 먼저 참조
- 불필요한 파일 탐색 금지
```

### 새 대화 시작 템플릿
```
PROJECT_INDEX.md 읽고 시작해줘.
현재 작업: [작업 내용]
수정할 파일: [파일 경로]
설명 없이 코드만.
```
