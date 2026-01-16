"""
비디오를 10프레임 클립으로 전처리하는 스크립트

사용법:
    python scripts/preprocess_video.py \
        --input data/finetune/videos/smiling/session1.mp4 \
        --output data/finetune/clips/smiling \
        --clip-length 10 \
        --stride 10
"""
import argparse
import cv2
from pathlib import Path
from tqdm import tqdm


def extract_clips(
    video_path,
    output_dir,
    clip_length=10,
    stride=10,
    min_face_size=50,
    verbose=True
):
    """
    긴 비디오를 여러 개의 짧은 클립으로 자르기

    Args:
        video_path: 입력 비디오 경로
        output_dir: 출력 디렉토리
        clip_length: 클립 길이 (프레임 수)
        stride: 슬라이딩 윈도우 간격 (프레임 수)
        min_face_size: 최소 얼굴 크기 (픽셀) - 얼굴이 너무 작으면 제외
        verbose: 진행 상황 출력 여부

    Returns:
        생성된 클립 수
    """
    video_path = Path(video_path)
    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    # 비디오 열기
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise ValueError(f"비디오를 열 수 없습니다: {video_path}")

    # 비디오 정보
    fps = cap.get(cv2.CAP_PROP_FPS)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

    if verbose:
        print("\n" + "=" * 60)
        print("비디오 전처리 시작")
        print("=" * 60)
        print(f"입력: {video_path.name}")
        print(f"  - FPS: {fps:.2f}")
        print(f"  - 해상도: {width} x {height}")
        print(f"  - 총 프레임: {total_frames}")
        print(f"  - 예상 클립 수: {(total_frames - clip_length) // stride + 1}")
        print(f"\n클립 설정:")
        print(f"  - 클립 길이: {clip_length} 프레임")
        print(f"  - Stride: {stride} 프레임")
        print(f"  - 출력 디렉토리: {output_dir}")
        print("=" * 60)

    clip_idx = 0
    frame_buffer = []
    frame_count = 0

    # 얼굴 감지기 (옵션: 얼굴 없는 프레임 필터링)
    face_cascade = cv2.CascadeClassifier(
        cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
    )

    # 프레임 읽기
    pbar = tqdm(total=total_frames, desc="프레임 처리 중") if verbose else None

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        frame_buffer.append(frame)
        frame_count += 1

        if pbar:
            pbar.update(1)

        # 버퍼가 clip_length에 도달하면 클립 저장
        if len(frame_buffer) == clip_length:
            # 얼굴 감지 (첫 프레임에서만 체크)
            gray = cv2.cvtColor(frame_buffer[0], cv2.COLOR_BGR2GRAY)
            faces = face_cascade.detectMultiScale(
                gray, scaleFactor=1.1, minNeighbors=5, minSize=(min_face_size, min_face_size)
            )

            # 얼굴이 감지되면 클립 저장
            if len(faces) > 0:
                clip_dir = output_dir / f"clip_{clip_idx:04d}"
                clip_dir.mkdir(parents=True, exist_ok=True)

                for i, frame in enumerate(frame_buffer):
                    frame_path = clip_dir / f"frame_{i:03d}.jpg"
                    cv2.imwrite(str(frame_path), frame)

                clip_idx += 1

            # Stride만큼 버퍼 이동
            frame_buffer = frame_buffer[stride:]

    if pbar:
        pbar.close()

    cap.release()

    if verbose:
        print("\n" + "=" * 60)
        print(f"✓ 전처리 완료!")
        print(f"  생성된 클립: {clip_idx}개")
        print(f"  저장 위치: {output_dir}")
        print("=" * 60)

    return clip_idx


def main():
    parser = argparse.ArgumentParser(
        description="비디오를 10프레임 클립으로 전처리"
    )
    parser.add_argument(
        '--input', '-i',
        type=str,
        required=True,
        help='입력 비디오 경로 (예: data/finetune/videos/smiling/session1.mp4)'
    )
    parser.add_argument(
        '--output', '-o',
        type=str,
        required=True,
        help='출력 디렉토리 (예: data/finetune/clips/smiling)'
    )
    parser.add_argument(
        '--clip-length',
        type=int,
        default=10,
        help='클립 길이 (프레임 수, 기본: 10)'
    )
    parser.add_argument(
        '--stride',
        type=int,
        default=10,
        help='슬라이딩 윈도우 간격 (프레임 수, 기본: 10)'
    )
    parser.add_argument(
        '--min-face-size',
        type=int,
        default=50,
        help='최소 얼굴 크기 (픽셀, 기본: 50)'
    )

    args = parser.parse_args()

    # 전처리 실행
    num_clips = extract_clips(
        video_path=args.input,
        output_dir=args.output,
        clip_length=args.clip_length,
        stride=args.stride,
        min_face_size=args.min_face_size,
        verbose=True
    )

    print(f"\n✅ 전처리 완료! {num_clips}개 클립 생성됨")


if __name__ == "__main__":
    main()
