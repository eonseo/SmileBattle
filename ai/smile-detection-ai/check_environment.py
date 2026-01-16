"""
개발 환경 체크 스크립트
PyTorch, CUDA, 기타 패키지들의 설치 상태를 확인합니다.
"""
import sys
import os

# Windows 콘솔 인코딩 설정
if sys.platform == 'win32':
    os.system('chcp 65001 > nul')

def check_environment():
    print("=" * 60)
    print("웃음 감지 AI - 개발 환경 체크")
    print("=" * 60)

    # Python 버전
    print(f"\n[Python]")
    print(f"버전: {sys.version}")

    # PyTorch
    try:
        import torch
        print(f"\n[PyTorch]")
        print(f"버전: {torch.__version__}")
        print(f"CUDA 사용 가능: {torch.cuda.is_available()}")

        if torch.cuda.is_available():
            print(f"CUDA 버전: {torch.version.cuda}")
            print(f"GPU 개수: {torch.cuda.device_count()}")
            print(f"현재 GPU: {torch.cuda.get_device_name(0)}")
            print(f"GPU 메모리: {torch.cuda.get_device_properties(0).total_memory / 1024**3:.2f} GB")

            # GPU 테스트
            print(f"\n[GPU 테스트]")
            x = torch.randn(1000, 1000).cuda()
            y = torch.randn(1000, 1000).cuda()
            z = torch.matmul(x, y)
            print(f"GPU 연산 테스트: 성공 OK")
        else:
            print("WARNING: CUDA를 사용할 수 없습니다. CPU 모드로 동작합니다.")
    except Exception as e:
        print(f"ERROR: PyTorch 확인 실패: {e}")
        return False

    # TorchVision
    try:
        import torchvision
        print(f"\n[TorchVision]")
        print(f"버전: {torchvision.__version__}")
    except Exception as e:
        print(f"ERROR: TorchVision 확인 실패: {e}")
        return False

    # OpenCV
    try:
        import cv2
        print(f"\n[OpenCV]")
        print(f"버전: {cv2.__version__}")
    except Exception as e:
        print(f"ERROR: OpenCV 확인 실패: {e}")
        return False

    # MediaPipe
    try:
        import mediapipe
        print(f"\n[MediaPipe]")
        print(f"버전: {mediapipe.__version__}")
    except Exception as e:
        print(f"ERROR: MediaPipe 확인 실패: {e}")
        return False

    # NumPy
    try:
        import numpy as np
        print(f"\n[NumPy]")
        print(f"버전: {np.__version__}")
    except Exception as e:
        print(f"ERROR: NumPy 확인 실패: {e}")
        return False

    # Pandas
    try:
        import pandas as pd
        print(f"\n[Pandas]")
        print(f"버전: {pd.__version__}")
    except Exception as e:
        print(f"ERROR: Pandas 확인 실패: {e}")
        return False

    # FastAPI
    try:
        import fastapi
        print(f"\n[FastAPI]")
        print(f"버전: {fastapi.__version__}")
    except Exception as e:
        print(f"ERROR: FastAPI 확인 실패: {e}")
        return False

    # Albumentations
    try:
        import albumentations
        print(f"\n[Albumentations]")
        print(f"버전: {albumentations.__version__}")
    except Exception as e:
        print(f"ERROR: Albumentations 확인 실패: {e}")
        return False

    print("\n" + "=" * 60)
    print("OK 모든 패키지가 정상적으로 설치되었습니다!")
    print("=" * 60)

    return True

if __name__ == "__main__":
    success = check_environment()
    sys.exit(0 if success else 1)
