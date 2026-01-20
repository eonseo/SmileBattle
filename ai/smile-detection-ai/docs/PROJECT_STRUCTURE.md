# 프로젝트 구조

> Claude가 코드 읽기 전에 먼저 참조하는 파일

---

## 폴더 구조

```
ai/smile-detection-ai/
├── src/                    # 핵심 소스코드
│   ├── data/               # 데이터셋 로더
│   │   ├── dataset.py
│   │   ├── fer2013_dataset.py
│   │   ├── genki4k_dataset.py
│   │   ├── smiles_dataset.py
│   │   ├── multi_dataset.py
│   │   └── balanced_sampler.py
│   ├── models/             # 모델 정의
│   │   ├── smile_detector.py
│   │   └── smile_detector_dual.py
│   ├── training/           # 학습 관련
│   │   ├── trainer.py
│   │   └── loss.py
│   └── utils/              # 유틸리티
│       ├── config.py
│       └── metrics.py
│
├── scripts/                # 실행 스크립트
│   ├── download_datasets.py
│   ├── preprocess_video.py
│   ├── record_video.py
│   └── verify_smiles_dataset.py
│
├── docs/                   # 문서
├── data/                   # 데이터셋 (git 제외)
├── checkpoints/            # 학습된 모델 (git 제외)
├── models/                 # 배포용 모델
├── logs/                   # 학습 로그
├── notebooks/              # Jupyter 노트북
│
├── train.py                # 학습 진입점
├── config.yaml             # 설정 파일
├── requirements.txt        # 의존성
└── test_*.py               # 테스트 파일들
```

---

## 주요 파일 설명

| 파일 | 역할 |
|------|------|
| `train.py` | 모델 학습 메인 스크립트 |
| `config.yaml` | 하이퍼파라미터, 경로 설정 |
| `src/models/smile_detector.py` | 웃음 감지 모델 |
| `src/models/smile_detector_dual.py` | 듀얼 헤드 모델 |
| `src/training/trainer.py` | 학습 루프 |
| `src/data/multi_dataset.py` | 멀티 데이터셋 로더 |

---

## FastAPI 서버

```
ai/smile-detection-ai/
├── api/                        # FastAPI 서버
│   ├── main.py                 # 서버 진입점, CORS 설정
│   ├── routers/
│   │   ├── health.py           # GET /health
│   │   ├── analyze.py          # POST /analyze/image, /analyze/base64
│   │   └── settings.py         # GET, PATCH /settings
│   ├── schemas/
│   │   ├── common.py           # 공통 응답 형식
│   │   ├── analyze.py          # 분석 요청/응답 스키마
│   │   └── settings.py         # 설정 스키마
│   └── services/
│       └── model_service.py    # 모델 로딩/추론 (싱글톤)
```

### 서버 실행
```bash
cd ai/smile-detection-ai
uvicorn api.main:app --reload --host 0.0.0.0 --port 8000
```

### API 문서
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

---

*최종 수정: 2025-01-20*
