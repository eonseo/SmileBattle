# 실시간 웃음 감지 AI 모델

개그배틀 게임을 위한 실시간 웃음 감지 시스템

## 프로젝트 개요
실시간 화상통화 중 참가자의 얼굴을 추적하여 웃음 여부를 판별하는 딥러닝 기반 AI 모델

## 기술 스택
- **딥러닝 프레임워크**: PyTorch
- **컴퓨터 비전**: OpenCV, MediaPipe
- **웹 프레임워크**: FastAPI
- **모델 아키텍처**: CNN + LSTM Hybrid

## 프로젝트 구조
```
smile-detection-ai/
├── data/                   # 데이터셋
│   ├── raw/               # 원본 데이터
│   └── processed/         # 전처리된 데이터
├── models/                # 저장된 모델 파일
├── notebooks/             # Jupyter 노트북 (실험 및 분석)
├── src/                   # 소스 코드
│   ├── data/             # 데이터 전처리
│   ├── models/           # 모델 정의
│   ├── utils/            # 유틸리티 함수
│   └── api/              # FastAPI 서버
├── checkpoints/           # 학습 체크포인트
├── logs/                  # 학습 로그
└── docs/                  # 문서화
```

## 설치 방법
```bash
pip install -r requirements.txt
```

## 사용 방법
1. 데이터 전처리: `python src/data/preprocess.py`
2. 모델 학습: `python src/models/train.py`
3. API 서버 실행: `python src/api/server.py`

## 모델 아키텍처
- **Stage 1 (CNN)**: 공간적 특징 추출 (MobileNetV3 기반)
- **Stage 2 (LSTM)**: 시간적 패턴 학습
- **Output**: 웃음/비웃음 이진 분류

## 성능 목표
- **정확도**: 90% 이상
- **추론 속도**: 30 FPS 이상 (실시간 처리)
- **레이턴시**: 50ms 이하
