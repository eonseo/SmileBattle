"""
모델 테스트 스크립트
모델 생성 및 순전파 테스트
"""
import torch
import sys
import os
from pathlib import Path

# Windows 콘솔 인코딩 설정
if sys.platform == 'win32':
    os.system('chcp 65001 > nul')

# 프로젝트 루트를 Python 경로에 추가
sys.path.insert(0, str(Path(__file__).parent / 'src'))

from models import build_model
from utils import load_config


def test_model_creation():
    """모델 생성 테스트"""
    print("=" * 60)
    print("모델 생성 테스트")
    print("=" * 60)

    try:
        # 설정 로드
        config = load_config('config.yaml')
        model_config = config.model

        print(f"\n[설정]")
        print(f"Backbone: {model_config.get('backbone')}")
        print(f"Pretrained: {model_config.get('pretrained')}")
        print(f"Freeze Backbone: {model_config.get('freeze_backbone')}")

        # 모델 생성
        model = build_model(model_config)
        print(f"\n[모델 생성 성공]")

        # 파라미터 수 확인
        params = model.get_num_params()
        print(f"\n[파라미터 수]")
        print(f"Total: {params['total']:,}")
        print(f"Trainable: {params['trainable']:,}")

        return model

    except Exception as e:
        print(f"\nERROR: 모델 생성 실패: {e}")
        import traceback
        traceback.print_exc()
        return None


def test_forward_pass(model):
    """순전파 테스트"""
    print("\n" + "=" * 60)
    print("순전파 테스트")
    print("=" * 60)

    try:
        # 더미 입력 생성 (batch_size=2, seq_len=10, channels=3, H=224, W=224)
        batch_size = 2
        seq_len = 10
        dummy_input = torch.randn(batch_size, seq_len, 3, 224, 224)

        print(f"\n[입력 크기]")
        print(f"Shape: {dummy_input.shape}")
        print(f"Size: {dummy_input.numel() * 4 / 1024 / 1024:.2f} MB")

        # 순전파
        model.eval()
        with torch.no_grad():
            output = model(dummy_input)

        print(f"\n[출력]")
        print(f"Shape: {output.shape}")
        print(f"Values: {output.squeeze().tolist()}")

        # 출력 범위 확인 (Sigmoid이므로 0~1)
        assert output.min() >= 0 and output.max() <= 1, "출력이 [0, 1] 범위를 벗어남"
        print(f"\nOK 순전파 테스트 통과!")

        return True

    except Exception as e:
        print(f"\nERROR: 순전파 실패: {e}")
        import traceback
        traceback.print_exc()
        return False


def test_gpu_inference(model):
    """GPU 추론 테스트"""
    print("\n" + "=" * 60)
    print("GPU 추론 테스트")
    print("=" * 60)

    if not torch.cuda.is_available():
        print("\nWARNING: CUDA를 사용할 수 없습니다. GPU 테스트 건너뜀")
        return False

    try:
        device = torch.device('cuda')
        print(f"\n[GPU 정보]")
        print(f"Device: {torch.cuda.get_device_name(0)}")
        print(f"Memory: {torch.cuda.get_device_properties(0).total_memory / 1024**3:.2f} GB")

        # 모델을 GPU로 이동
        model = model.to(device)
        print(f"\n[모델 GPU 이동 완료]")

        # 더미 입력 생성 및 GPU 이동
        batch_size = 4
        seq_len = 10
        dummy_input = torch.randn(batch_size, seq_len, 3, 224, 224).to(device)

        # 추론 속도 측정
        import time
        model.eval()

        # Warmup
        with torch.no_grad():
            _ = model(dummy_input)

        # 실제 측정
        torch.cuda.synchronize()
        start = time.time()

        with torch.no_grad():
            for _ in range(10):
                output = model(dummy_input)

        torch.cuda.synchronize()
        elapsed = time.time() - start

        print(f"\n[추론 속도]")
        print(f"10회 평균: {elapsed / 10 * 1000:.2f} ms")
        print(f"처리량: {batch_size * 10 / elapsed:.2f} sequences/sec")

        # GPU 메모리 사용량
        print(f"\n[GPU 메모리 사용량]")
        print(f"Allocated: {torch.cuda.memory_allocated(0) / 1024**2:.2f} MB")
        print(f"Cached: {torch.cuda.memory_reserved(0) / 1024**2:.2f} MB")

        print(f"\nOK GPU 추론 테스트 통과!")
        return True

    except Exception as e:
        print(f"\nERROR: GPU 추론 실패: {e}")
        import traceback
        traceback.print_exc()
        return False


def test_freeze_unfreeze(model):
    """Freeze/Unfreeze 테스트"""
    print("\n" + "=" * 60)
    print("Freeze/Unfreeze 테스트")
    print("=" * 60)

    try:
        # Freeze
        model.freeze_backbone()
        params_frozen = model.get_num_params()
        print(f"\n[Backbone Frozen]")
        print(f"Trainable: {params_frozen['trainable']:,}")

        # Unfreeze
        model.unfreeze_backbone()
        params_unfrozen = model.get_num_params()
        print(f"\n[Backbone Unfrozen]")
        print(f"Trainable: {params_unfrozen['trainable']:,}")

        assert params_unfrozen['trainable'] > params_frozen['trainable'], \
            "Unfreeze 후 trainable 파라미터가 증가해야 함"

        print(f"\nOK Freeze/Unfreeze 테스트 통과!")
        return True

    except Exception as e:
        print(f"\nERROR: Freeze/Unfreeze 실패: {e}")
        import traceback
        traceback.print_exc()
        return False


def main():
    """메인 함수"""
    print("\n" + "=" * 60)
    print("웃음 감지 모델 테스트 시작")
    print("=" * 60)

    # 1. 모델 생성 테스트
    model = test_model_creation()
    if model is None:
        print("\nERROR: 모델 생성 실패. 테스트 중단")
        return

    # 2. 순전파 테스트
    if not test_forward_pass(model):
        print("\nERROR: 순전파 실패")
        return

    # 3. GPU 추론 테스트
    test_gpu_inference(model)

    # 4. Freeze/Unfreeze 테스트
    test_freeze_unfreeze(model)

    print("\n" + "=" * 60)
    print("모든 테스트 완료!")
    print("=" * 60)


if __name__ == "__main__":
    main()
