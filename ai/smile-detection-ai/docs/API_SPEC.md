# Smile Detection API 명세서

## 개요

| 항목 | 내용 |
|------|------|
| 서비스명 | Smile Detection API |
| 버전 | v1.0.0 |
| Base URL | `http://localhost:8000/api/v1` |
| 프로토콜 | HTTP/HTTPS, WebSocket |

---

## 인증

현재 버전에서는 인증 없이 사용 가능. (추후 JWT 토큰 인증 추가 예정)

---

## 공통 응답 형식

### 성공 응답
```json
{
  "success": true,
  "data": { ... },
  "timestamp": "2025-01-16T12:00:00Z"
}
```

### 에러 응답
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "에러 메시지"
  },
  "timestamp": "2025-01-16T12:00:00Z"
}
```

### 에러 코드
| 코드 | HTTP Status | 설명 |
|------|-------------|------|
| `INVALID_IMAGE` | 400 | 유효하지 않은 이미지 형식 |
| `NO_FACE_DETECTED` | 400 | 얼굴이 탐지되지 않음 |
| `MODEL_ERROR` | 500 | 모델 추론 실패 |
| `SERVER_ERROR` | 500 | 서버 내부 오류 |

---

## REST API 엔드포인트

### 1. 헬스 체크

서버 상태 확인

```
GET /health
```

**응답**
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "model_loaded": true,
    "device": "cuda",
    "version": "1.0.0"
  }
}
```

---

### 2. 단일 이미지 분석

이미지에서 웃음/감정 분석

```
POST /analyze/image
```

**Request**
- Content-Type: `multipart/form-data`

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| `image` | file | O | 분석할 이미지 (JPEG, PNG) |
| `threshold` | float | X | 웃음 임계값 (기본: 0.18) |
| `return_faces` | bool | X | 크롭된 얼굴 이미지 반환 여부 (기본: false) |

**응답**
```json
{
  "success": true,
  "data": {
    "faces": [
      {
        "face_id": 0,
        "bbox": {
          "x1": 100,
          "y1": 50,
          "x2": 200,
          "y2": 180
        },
        "smile": {
          "probability": 0.85,
          "is_smiling": true
        },
        "emotion": {
          "label": "Happy",
          "confidence": 0.72,
          "all_scores": {
            "Neutral": 0.10,
            "Anger": 0.02,
            "Disgust": 0.01,
            "Fear": 0.03,
            "Happy": 0.72,
            "Sad": 0.05,
            "Surprise": 0.07
          }
        },
        "face_image": "base64_encoded_string..."  // return_faces=true일 때만
      }
    ],
    "total_faces": 1,
    "processing_time_ms": 45
  }
}
```

---

### 3. Base64 이미지 분석

Base64 인코딩된 이미지 분석

```
POST /analyze/base64
```

**Request**
- Content-Type: `application/json`

```json
{
  "image": "base64_encoded_image_string",
  "threshold": 0.18,
  "return_faces": false
}
```

**응답**: 단일 이미지 분석과 동일

---

### 4. 배치 이미지 분석

여러 이미지 동시 분석 (최대 10장)

```
POST /analyze/batch
```

**Request**
- Content-Type: `multipart/form-data`

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| `images` | file[] | O | 분석할 이미지들 (최대 10장) |
| `threshold` | float | X | 웃음 임계값 (기본: 0.18) |

**응답**
```json
{
  "success": true,
  "data": {
    "results": [
      {
        "image_index": 0,
        "faces": [ ... ]
      },
      {
        "image_index": 1,
        "faces": [ ... ]
      }
    ],
    "total_images": 2,
    "total_faces": 3,
    "processing_time_ms": 120
  }
}
```

---

### 5. 설정 조회/변경

#### 현재 설정 조회
```
GET /settings
```

**응답**
```json
{
  "success": true,
  "data": {
    "smile_threshold": 0.18,
    "smile_duration": 0.2,
    "max_faces": 4,
    "sequence_length": 4,
    "ema_alpha": 0.3
  }
}
```

#### 설정 변경
```
PATCH /settings
```

**Request**
```json
{
  "smile_threshold": 0.25,
  "smile_duration": 0.5
}
```

---

## WebSocket API

### 실시간 스트림 분석

게임에서 실시간 웃음 감지에 사용

```
WS /ws/stream
```

#### 연결
```javascript
const ws = new WebSocket('ws://localhost:8000/api/v1/ws/stream');
```

#### 클라이언트 → 서버 메시지

**프레임 전송**
```json
{
  "type": "frame",
  "data": {
    "image": "base64_encoded_frame",
    "timestamp": 1705401600000
  }
}
```

**설정 변경**
```json
{
  "type": "config",
  "data": {
    "threshold": 0.20,
    "duration": 0.3
  }
}
```

**연결 종료**
```json
{
  "type": "close"
}
```

#### 서버 → 클라이언트 메시지

**분석 결과**
```json
{
  "type": "result",
  "data": {
    "faces": [
      {
        "face_id": 0,
        "smile_probability": 0.85,
        "is_smiling": true,
        "is_confirmed": true,
        "smile_duration": 0.5,
        "emotion": "Happy",
        "bbox": [100, 50, 200, 180]
      },
      {
        "face_id": 1,
        "smile_probability": 0.12,
        "is_smiling": false,
        "is_confirmed": false,
        "smile_duration": 0,
        "emotion": "Neutral",
        "bbox": [300, 60, 400, 190]
      }
    ],
    "timestamp": 1705401600050,
    "latency_ms": 50
  }
}
```

**웃음 확정 이벤트 (패배)** (duration 충족 시 - 먼저 웃은 사람이 패배)
```json
{
  "type": "game_over",
  "data": {
    "loser_face_id": 0,
    "smile_probability": 0.85,
    "duration": 0.52,
    "timestamp": 1705401600500
  }
}
```

**에러**
```json
{
  "type": "error",
  "data": {
    "code": "NO_FACE_DETECTED",
    "message": "프레임에서 얼굴을 찾을 수 없습니다"
  }
}
```

---

## 게임 연동 시나리오

### 개그배틀 게임 흐름

```
1. 게임 시작
   └─ WS 연결: /ws/stream

2. 라운드 시작
   └─ 서버: 설정 초기화 (threshold, duration)

3. 실시간 분석 (30fps)
   ├─ 클라이언트: 프레임 전송 (type: frame)
   └─ 서버: 분석 결과 반환 (type: result)

4. 웃음 확정 (먼저 웃은 사람 패배)
   └─ 서버: game_over 이벤트 전송 (loser_face_id 포함)
   └─ 게임: 해당 face_id 플레이어 패배 처리

5. 라운드 종료 / 게임 종료
   └─ WS 연결 종료
```

### 프론트엔드 연동 예시

```javascript
// 웹캠 프레임을 WebSocket으로 전송
const ws = new WebSocket('ws://localhost:8000/api/v1/ws/stream');

ws.onopen = () => {
  console.log('연결됨');
};

ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);

  if (msg.type === 'result') {
    // UI 업데이트
    updateSmileGauge(msg.data.faces);
  } else if (msg.type === 'game_over') {
    // 먼저 웃은 사람 패배 처리
    handleGameOver(msg.data.loser_face_id);
  }
};

// 프레임 전송 (canvas에서 추출)
function sendFrame(canvas) {
  const base64 = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
  ws.send(JSON.stringify({
    type: 'frame',
    data: {
      image: base64,
      timestamp: Date.now()
    }
  }));
}
```

---

## 성능 사양

| 항목 | 값 |
|------|-----|
| 권장 프레임 크기 | 640x480 |
| 최대 프레임 크기 | 1920x1080 |
| 권장 전송 FPS | 10-15 fps |
| 평균 응답 시간 | 30-50ms (GPU) |
| 최대 동시 얼굴 | 4명 |
| WebSocket 타임아웃 | 30초 (무응답 시) |

---

## 버전 히스토리

| 버전 | 날짜 | 변경사항 |
|------|------|----------|
| 1.0.0 | 2025-01-16 | 초기 버전 |
