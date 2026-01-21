"""
웹캠 실시간 웃음 감지 테스트 (Binary API 버전)
서버에 Binary 텐서를 전송하여 테스트 (비동기)
MediaPipe 얼굴 탐지 포함
"""
import cv2
import numpy as np
import time
import requests
from collections import deque
from threading import Thread, Lock
from concurrent.futures import ThreadPoolExecutor
import mediapipe as mp

# 설정
WINDOW_SIZE = 3           # 프레임 윈도우 크기
STRIDE = 2                # 슬라이딩 스트라이드
IMAGE_SIZE = 224          # 모델 입력 크기
SERVER_URL = "http://localhost:8000/api/v1/analyze/binary-batch"

# 웃음 판별 설정
SMILE_THRESHOLD = 18      # 웃음 확률 임계값 (0-100)

# 얼굴 탐지 설정
FACE_PADDING = 0.3        # 얼굴 박스 패딩 (30%)

# 전역 상태 (쓰레드 간 공유)
result_lock = Lock()
latest_result = None
is_requesting = False


def extract_face(frame, detection, padding=FACE_PADDING):
    """MediaPipe 탐지 결과에서 얼굴 크롭 (패딩 포함)"""
    h, w = frame.shape[:2]
    bbox = detection.location_data.relative_bounding_box

    # 상대 좌표 -> 절대 좌표
    x = int(bbox.xmin * w)
    y = int(bbox.ymin * h)
    bw = int(bbox.width * w)
    bh = int(bbox.height * h)

    # 패딩 적용
    pad_w = int(bw * padding)
    pad_h = int(bh * padding)

    x1 = max(0, x - pad_w)
    y1 = max(0, y - pad_h)
    x2 = min(w, x + bw + pad_w)
    y2 = min(h, y + bh + pad_h)

    face_img = frame[y1:y2, x1:x2]
    return face_img, (x1, y1, x2, y2)


def preprocess_face(face_img):
    """얼굴 이미지 전처리 -> (3, 224, 224) numpy array (0~1 정규화)"""
    # 리사이즈
    resized = cv2.resize(face_img, (IMAGE_SIZE, IMAGE_SIZE))
    # 0~1 정규화, Channel-first
    normalized = resized.astype(np.float32) / 255.0
    transposed = normalized.transpose(2, 0, 1)  # (H, W, C) -> (C, H, W)
    return transposed


def create_batch_tensor(frames):
    """프레임 리스트 -> (1, N, 3, 224, 224) 텐서"""
    batch = np.stack(frames, axis=0)  # (N, 3, 224, 224)
    batch = np.expand_dims(batch, axis=0)  # (1, N, 3, 224, 224)
    return batch.astype(np.float32)


def send_to_server(tensor):
    """서버에 Binary 전송"""
    try:
        start = time.time()
        response = requests.post(
            SERVER_URL,
            headers={
                'Content-Type': 'application/octet-stream',
                'X-Tensor-Shape': f'1,{WINDOW_SIZE},3,224,224',
                'X-Tensor-Dtype': 'float32'
            },
            data=tensor.tobytes(),
            timeout=10
        )
        total_time = (time.time() - start) * 1000
        result = response.json()
        result["_total_request_time"] = total_time  # HTTP 전체 시간
        return result
    except Exception as e:
        return {"success": False, "error": str(e)}


def async_request(tensor):
    """백그라운드에서 서버 요청"""
    global latest_result, is_requesting

    result = send_to_server(tensor)

    with result_lock:
        latest_result = result
        is_requesting = False


def main():
    global latest_result, is_requesting

    print("=" * 50)
    print("웹캠 Binary API 테스트 (비동기 + 얼굴탐지)")
    print(f"서버: {SERVER_URL}")
    print(f"Window: {WINDOW_SIZE}, Stride: {STRIDE}")
    print("=" * 50)
    print("\n서버가 실행 중인지 확인하세요!")
    print("'q'를 누르면 종료됩니다.\n")

    # MediaPipe 얼굴 탐지 초기화
    face_detection = mp.solutions.face_detection.FaceDetection(
        model_selection=0,  # 0: 근거리(2m), 1: 원거리(5m)
        min_detection_confidence=0.5
    )

    # 웹캠 열기
    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        print("웹캠을 열 수 없습니다!")
        return

    # 윈도우 생성 및 트랙바
    window_name = 'Binary API Test (Face Detection)'
    cv2.namedWindow(window_name)
    cv2.createTrackbar('Threshold %', window_name, SMILE_THRESHOLD, 100, lambda _: None)

    # 프레임 버퍼
    frame_buffer = deque(maxlen=WINDOW_SIZE)

    # 얼굴 박스 저장용
    current_face_bbox = None

    # 상태 변수
    processing_times = deque(maxlen=10)
    frame_count = 0

    # 쓰레드 풀
    executor = ThreadPoolExecutor(max_workers=1)

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        # 트랙바에서 threshold 읽기
        threshold = cv2.getTrackbarPos('Threshold %', window_name) / 100.0

        # BGR -> RGB 변환 (MediaPipe 입력용)
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = face_detection.process(rgb_frame)

        # 얼굴 탐지 및 크롭
        face_detected = False
        if results.detections:
            detection = results.detections[0]  # 첫 번째 얼굴만
            face_img, bbox = extract_face(rgb_frame, detection)
            current_face_bbox = bbox

            if face_img.size > 0:
                face_detected = True
                # 얼굴 이미지 전처리 및 버퍼에 추가
                preprocessed = preprocess_face(face_img)
                frame_buffer.append(preprocessed)
                frame_count += 1

        # Stride마다 서버 요청 (버퍼가 가득 찼고, 이전 요청이 없을 때, 얼굴 탐지됨)
        if len(frame_buffer) == WINDOW_SIZE and frame_count % STRIDE == 0 and not is_requesting:
            tensor = create_batch_tensor(list(frame_buffer))
            is_requesting = True
            executor.submit(async_request, tensor)

        # 화면에 정보 표시
        display_frame = frame.copy()

        # 최신 결과 가져오기 (락 사용)
        with result_lock:
            current_result = latest_result

        # 얼굴 박스 그리기
        if current_face_bbox:
            x1, y1, x2, y2 = current_face_bbox
            box_color = (0, 255, 0) if face_detected else (128, 128, 128)
            cv2.rectangle(display_frame, (x1, y1), (x2, y2), box_color, 2)

        # 상태 표시
        if current_result and current_result.get("success"):
            confidence = current_result.get("confidence", 0)
            is_smiling = current_result.get("isSmiling", False)
            server_time = current_result.get("metadata", {}).get("processingTime", 0)

            if server_time > 0:
                processing_times.append(server_time)

            # 웃음 여부에 따라 색상
            color = (0, 255, 0) if is_smiling else (0, 0, 255)
            status = "SMILING!" if is_smiling else "Not Smiling"

            # 결과 표시
            cv2.putText(display_frame, f"Confidence: {confidence:.1%}", (10, 30),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.8, color, 2)
            cv2.putText(display_frame, status, (10, 65),
                        cv2.FONT_HERSHEY_SIMPLEX, 1.0, color, 2)

            # 처리 시간 표시
            if processing_times:
                avg_time = sum(processing_times) / len(processing_times)
                cv2.putText(display_frame, f"Server Time: {avg_time:.0f}ms", (10, 100),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)

            # HTTP 전체 시간 표시
            total_req_time = current_result.get("_total_request_time", 0)
            if total_req_time > 0:
                cv2.putText(display_frame, f"HTTP Total: {total_req_time:.0f}ms", (10, 125),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 200, 100), 2)

            # 요청 중 표시
            if is_requesting:
                cv2.putText(display_frame, "Requesting...", (10, 150),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 0), 1)

            # 프로그레스 바 (게이지)
            bar_width = 300
            bar_height = 20
            bar_x, bar_y = 10, 180

            # 배경
            cv2.rectangle(display_frame, (bar_x, bar_y),
                         (bar_x + bar_width, bar_y + bar_height), (50, 50, 50), -1)
            # 게이지
            fill_width = int(bar_width * confidence)
            cv2.rectangle(display_frame, (bar_x, bar_y),
                         (bar_x + fill_width, bar_y + bar_height), color, -1)
            # Threshold 라인
            thresh_x = bar_x + int(bar_width * threshold)
            cv2.line(display_frame, (thresh_x, bar_y - 5),
                    (thresh_x, bar_y + bar_height + 5), (255, 255, 0), 2)
        else:
            # 얼굴 탐지 상태 표시
            face_status = "Face detected" if face_detected else "No face"
            cv2.putText(display_frame, face_status, (10, 30),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 0) if face_detected else (0, 0, 255), 2)
            status_text = "Requesting..." if is_requesting else "Waiting for data..."
            cv2.putText(display_frame, status_text, (10, 60),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.6, (128, 128, 128), 2)
            cv2.putText(display_frame, f"Buffer: {len(frame_buffer)}/{WINDOW_SIZE}", (10, 90),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.6, (128, 128, 128), 2)

        # 설정 정보
        cv2.putText(display_frame, f"Threshold: {threshold:.0%}", (10, display_frame.shape[0] - 10),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (200, 200, 200), 1)

        cv2.imshow(window_name, display_frame)

        if cv2.waitKey(1) & 0xFF == ord('q'):
            break

    face_detection.close()
    executor.shutdown(wait=False)
    cap.release()
    cv2.destroyAllWindows()
    print("\n테스트 종료!")

    # 최종 통계
    if processing_times:
        avg = sum(processing_times) / len(processing_times)
        print(f"평균 서버 처리 시간: {avg:.1f}ms")


if __name__ == "__main__":
    main()
