"""
웹캠으로 녹화하는 간단한 스크립트

사용법:
    python scripts/record_video.py --output data/finetune/videos/smiling/session1.mp4
"""
import argparse
import cv2
from pathlib import Path
from datetime import datetime


def record_video(output_path, fps=30, show_preview=True):
    """
    웹캠으로 비디오 녹화

    Args:
        output_path: 출력 비디오 경로
        fps: 프레임 레이트
        show_preview: 녹화 중 화면 표시 여부

    조작법:
        - 'q' 또는 'ESC': 녹화 종료
        - 'SPACE': 녹화 일시정지/재개
    """
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    # 웹캠 열기
    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        raise ValueError("웹캠을 열 수 없습니다!")

    # 웹캠 설정
    cap.set(cv2.CAP_PROP_FPS, fps)
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

    # 비디오 라이터 설정
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    out = cv2.VideoWriter(
        str(output_path),
        fourcc,
        fps,
        (width, height)
    )

    print("\n" + "=" * 60)
    print("웹캠 녹화 시작")
    print("=" * 60)
    print(f"출력: {output_path}")
    print(f"해상도: {width} x {height}")
    print(f"FPS: {fps}")
    print("\n조작법:")
    print("  - 'q' 또는 'ESC': 녹화 종료")
    print("  - 'SPACE': 일시정지/재개")
    print("=" * 60)
    print("\n녹화 중... (ESC 또는 'q'를 눌러 종료)\n")

    frame_count = 0
    is_paused = False
    start_time = datetime.now()

    while True:
        ret, frame = cap.read()
        if not ret:
            print("프레임을 읽을 수 없습니다!")
            break

        # 녹화 중이면 저장
        if not is_paused:
            out.write(frame)
            frame_count += 1

        # 화면 표시
        if show_preview:
            # 녹화 상태 표시
            status_text = "일시정지" if is_paused else "녹화 중"
            color = (0, 255, 255) if is_paused else (0, 0, 255)

            cv2.putText(
                frame,
                f"{status_text} | Frames: {frame_count}",
                (10, 30),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7,
                color,
                2
            )

            cv2.putText(
                frame,
                "ESC/Q: 종료 | SPACE: 일시정지/재개",
                (10, height - 10),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.5,
                (255, 255, 255),
                1
            )

            cv2.imshow('Recording', frame)

        # 키 입력 처리
        key = cv2.waitKey(1) & 0xFF

        if key == ord('q') or key == 27:  # 'q' 또는 ESC
            break
        elif key == ord(' '):  # SPACE
            is_paused = not is_paused
            status = "일시정지" if is_paused else "재개"
            print(f"  [{datetime.now().strftime('%H:%M:%S')}] {status}")

    # 정리
    duration = (datetime.now() - start_time).total_seconds()
    cap.release()
    out.release()
    cv2.destroyAllWindows()

    print("\n" + "=" * 60)
    print("✓ 녹화 완료!")
    print(f"  총 프레임: {frame_count}")
    print(f"  녹화 시간: {duration:.1f}초")
    print(f"  저장 위치: {output_path}")
    print("=" * 60)


def main():
    parser = argparse.ArgumentParser(
        description="웹캠으로 비디오 녹화"
    )
    parser.add_argument(
        '--output', '-o',
        type=str,
        required=True,
        help='출력 비디오 경로 (예: data/finetune/videos/smiling/session1.mp4)'
    )
    parser.add_argument(
        '--fps',
        type=int,
        default=30,
        help='프레임 레이트 (기본: 30)'
    )
    parser.add_argument(
        '--no-preview',
        action='store_true',
        help='녹화 중 화면 표시 안 함'
    )

    args = parser.parse_args()

    try:
        record_video(
            output_path=args.output,
            fps=args.fps,
            show_preview=not args.no_preview
        )
    except KeyboardInterrupt:
        print("\n\n녹화가 사용자에 의해 중단되었습니다.")
    except Exception as e:
        print(f"\n오류 발생: {e}")


if __name__ == "__main__":
    main()
