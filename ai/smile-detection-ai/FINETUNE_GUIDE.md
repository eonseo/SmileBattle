# 🎬 Fine-tuning 데이터 수집 가이드

Pre-training이 완료되면 이 가이드를 따라 Fine-tuning 데이터를 준비하세요.

---

## 📂 Step 1: 디렉토리 구조 확인

```
data/finetune/
├── videos/
│   ├── smiling/              ← 웃는 영상 여기에!
│   └── not_smiling/          ← 안 웃는 영상 여기에!
└── clips/
    ├── smiling/              ← 자동 생성됨
    └── not_smiling/          ← 자동 생성됨
```

---

## 🎥 Step 2: 영상 녹화

### 방법 1: 우리 스크립트 사용 (추천)

#### 웃는 영상 녹화
```bash
python scripts/record_video.py --output data/finetune/videos/smiling/session1.mp4
```

**녹화 내용:**
- 웃긴 유튜브 영상 보면서 자연스럽게 웃기
- 친구와 화상 통화하면서 웃기
- 게임하면서 웃기

**녹화 시간:** 최소 3분, 권장 5-10분

#### 안 웃는 영상 녹화
```bash
python scripts/record_video.py --output data/finetune/videos/not_smiling/neutral1.mp4
```

**녹화 내용:**
- 무표정으로 카메라 보기 (1-2분)
- 억지로 웃기 (1-2분)
- 다른 표정 짓기: 슬픔, 분노, 놀람 (1-2분)

**녹화 시간:** 최소 3분, 권장 5-10분

**조작법:**
- `SPACE`: 일시정지/재개
- `q` 또는 `ESC`: 녹화 종료

---

### 방법 2: 다른 프로그램 사용

**Windows 카메라 앱:**
1. Windows 검색 → "카메라"
2. 비디오 모드로 녹화
3. 녹화 완료 후 파일을 해당 폴더로 이동

**OBS Studio (무료):**
1. https://obsproject.com/ 다운로드
2. 웹캠 소스 추가
3. 녹화 시작
4. 녹화 완료 후 파일을 해당 폴더로 이동

---

## 🛠️ Step 3: 영상 전처리 (자동)

녹화한 영상을 10프레임 클립으로 자동 변환합니다.

### 웃는 영상 전처리
```bash
# session1.mp4 전처리
python scripts/preprocess_video.py \
  --input data/finetune/videos/smiling/session1.mp4 \
  --output data/finetune/clips/smiling

# session2.mp4가 있다면
python scripts/preprocess_video.py \
  --input data/finetune/videos/smiling/session2.mp4 \
  --output data/finetune/clips/smiling
```

### 안 웃는 영상 전처리
```bash
# neutral1.mp4 전처리
python scripts/preprocess_video.py \
  --input data/finetune/videos/not_smiling/neutral1.mp4 \
  --output data/finetune/clips/not_smiling

# fake_smile1.mp4가 있다면
python scripts/preprocess_video.py \
  --input data/finetune/videos/not_smiling/fake_smile1.mp4 \
  --output data/finetune/clips/not_smiling
```

**출력 예시:**
```
✓ 전처리 완료!
  생성된 클립: 450개
  저장 위치: data/finetune/clips/smiling
```

---

## 📊 Step 4: 데이터 확인

### 클립 수 확인
```bash
# Windows PowerShell
(Get-ChildItem -Path "data\finetune\clips\smiling" -Directory).Count
(Get-ChildItem -Path "data\finetune\clips\not_smiling" -Directory).Count

# Git Bash
ls data/finetune/clips/smiling | wc -l
ls data/finetune/clips/not_smiling | wc -l
```

### 권장 데이터량
- **Minimal**: 각각 300개 이상 (총 600개)
- **Good**: 각각 500개 이상 (총 1,000개)
- **Ideal**: 각각 900개 이상 (총 1,800개)

---

## 🎯 Step 5: Fine-tuning 실행

클립이 충분히 생성되면 Fine-tuning을 시작합니다.

```bash
python finetune.py \
  --pretrained checkpoints/best_model.pth \
  --epochs 20 \
  --batch-size 16 \
  --lr 0.0001
```

*(finetune.py는 Pre-training 완료 후 작성 예정)*

---

## 💡 팁

### 더 많은 클립 생성하기
Stride를 줄이면 겹치는 클립이 생성되어 데이터 증강 효과:

```bash
python scripts/preprocess_video.py \
  --input data/finetune/videos/smiling/session1.mp4 \
  --output data/finetune/clips/smiling \
  --stride 5  # 기본 10 → 5로 변경 (2배 증가)
```

### 다양한 상황 녹화
- 다양한 조명 (밝은 곳, 어두운 곳)
- 다양한 각도 (정면, 약간 옆)
- 다양한 배경
- 다양한 표정 강도 (살짝 웃음, 크게 웃음)

### 품질 체크
가끔씩 생성된 클립을 확인:
```bash
# 클립 폴더 열기
explorer data\finetune\clips\smiling\clip_0001
```

---

## ✅ 체크리스트

### 녹화 단계
- [ ] 웃는 영상 녹화 (최소 3분)
- [ ] 안 웃는 영상 녹화 (최소 3분)
- [ ] 파일이 올바른 폴더에 저장됨

### 전처리 단계
- [ ] 웃는 영상 전처리 완료
- [ ] 안 웃는 영상 전처리 완료
- [ ] 클립 수 확인 (각각 300개 이상)

### Fine-tuning 단계
- [ ] Pre-training 완료됨 (checkpoints/best_model.pth 존재)
- [ ] Fine-tuning 스크립트 실행
- [ ] 모델 성능 평가

---

## ❓ FAQ

**Q: 몇 분 녹화해야 하나요?**
- Minimal: 각 3분 (총 6분 녹화)
- 권장: 각 5-10분 (총 10-20분 녹화)

**Q: 억지 웃음도 "안 웃는" 카테고리인가요?**
- 네! "안 웃는" 카테고리는:
  - 무표정
  - 억지 웃음
  - 다른 표정 (슬픔, 분노 등)

**Q: 클립이 너무 적게 생성됐어요.**
- Stride를 5로 줄이세요 (기본 10)
- 더 긴 영상을 녹화하세요
- 여러 세션을 녹화하세요

**Q: 얼굴이 안 잡혀요.**
- 조명을 밝게 하세요
- 카메라와의 거리를 조정하세요
- `--min-face-size` 값을 낮추세요 (기본 50 → 30)

---

## 🚀 빠른 시작 (5분 테스트)

테스트용으로 빠르게 시작하려면:

```bash
# 1. 웃는 영상 30초 녹화
python scripts/record_video.py --output data/finetune/videos/smiling/test.mp4

# 2. 안 웃는 영상 30초 녹화
python scripts/record_video.py --output data/finetune/videos/not_smiling/test.mp4

# 3. 전처리
python scripts/preprocess_video.py \
  --input data/finetune/videos/smiling/test.mp4 \
  --output data/finetune/clips/smiling

python scripts/preprocess_video.py \
  --input data/finetune/videos/not_smiling/test.mp4 \
  --output data/finetune/clips/not_smiling

# 4. 클립 수 확인
ls data/finetune/clips/smiling | wc -l
ls data/finetune/clips/not_smiling | wc -l
```

30초 영상이면 약 90개 클립 생성됩니다.
