# Fine-tuning 데이터 가이드

## 📂 디렉토리 구조

```
data/finetune/
├── videos/                    # 원본 비디오 저장 (녹화한 영상)
│   ├── smiling/              # 웃는 영상 넣는 곳 ✅
│   │   ├── session1.mp4
│   │   ├── session2.mp4
│   │   └── session3.mp4
│   └── not_smiling/          # 안 웃는 영상 넣는 곳 ✅
│       ├── neutral1.mp4
│       ├── neutral2.mp4
│       └── fake_smile1.mp4
│
├── clips/                     # 전처리된 10프레임 클립 (자동 생성)
│   ├── smiling/
│   │   ├── clip_0001/
│   │   │   ├── frame_000.jpg
│   │   │   ├── frame_001.jpg
│   │   │   ├── ...
│   │   │   └── frame_009.jpg
│   │   ├── clip_0002/
│   │   └── ...
│   └── not_smiling/
│       ├── clip_0001/
│       └── ...
│
└── README.md                  # 이 파일
```

## 🎥 영상 녹화 가이드

### 1. 웃는 영상 (data/finetune/videos/smiling/)

**촬영 방법:**
- 웃긴 영상 보면서 자연스럽게 웃기
- 친구와 대화하면서 웃기
- 게임하면서 웃기

**녹화 시간:**
- 최소: 2-3분
- 권장: 5-10분

**파일명 예시:**
- session1.mp4
- funny_video_reaction.mp4
- gaming_laugh.mp4

### 2. 안 웃는 영상 (data/finetune/videos/not_smiling/)

**촬영 내용:**
- 무표정 (중립): 평소 얼굴
- 억지 웃음: 일부러 웃는 표정
- 다른 표정: 슬픔, 분노, 놀람 등

**녹화 시간:**
- 최소: 2-3분
- 권장: 5-10분

**파일명 예시:**
- neutral1.mp4
- fake_smile1.mp4
- other_emotions.mp4

## 🛠️ 전처리 방법

영상을 녹화한 후:

```bash
# 1. 웃는 영상 전처리
python scripts/preprocess_video.py \
  --input data/finetune/videos/smiling/session1.mp4 \
  --output data/finetune/clips/smiling \
  --label smiling

# 2. 안 웃는 영상 전처리
python scripts/preprocess_video.py \
  --input data/finetune/videos/not_smiling/neutral1.mp4 \
  --output data/finetune/clips/not_smiling \
  --label not_smiling
```

## 📊 데이터 권장량

### Minimal (최소)
- 웃는 영상: 4분 → 약 360개 클립
- 안 웃는 영상: 4분 → 약 360개 클립
- **총: 720개 클립**

### Ideal (이상적)
- 웃는 영상: 15분 → 약 900개 클립
- 안 웃는 영상: 15분 → 약 900개 클립
- **총: 1,800개 클립**

## ✅ 체크리스트

- [ ] 웹캠 준비
- [ ] 웃는 영상 녹화 (5분 이상)
- [ ] 안 웃는 영상 녹화 (5분 이상)
- [ ] data/finetune/videos/smiling/ 에 복사
- [ ] data/finetune/videos/not_smiling/ 에 복사
- [ ] 전처리 스크립트 실행
- [ ] Fine-tuning 학습 시작
