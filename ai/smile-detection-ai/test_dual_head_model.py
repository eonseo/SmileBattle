"""
Dual-Head 모델 테스트 스크립트
웃음 감지 + 표정 분류 모델 테스트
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

from models import build_dual_head_model, EMOTION_LABELS
from utils import load_config


def test_model_creation():
    """모델 생성 테스트"""
    print("=" * 60)
    print("Dual-Head 모델 생성 테스트")
    print("=" * 60)

    try:
        # 설정 로드
        config = load_config('config.yaml')
        model_config = config.model

        print(f"\n[설정]")
        print(f"Model: {model_config.get('name')}")
        print(f"Backbone: {model_config.get('backbone')}")
        print(f"Head1 (웃음 감지): Binary Classification")
        print(f"Head2 (표정 분류): {model_config.get('head2', {}).get('num_classes', 7)} classes")

        # 모델 생성
        model = build_dual_head_model(model_config)
        print(f"\n[모델 생성 성공]")

        # 파라미터 수 확인
        params = model.get_num_params()
        print(f"\n[파라미터 수]")
        print(f"Total:        {params['total']:,}")
        print(f"Trainable:    {params['trainable']:,}")
        print(f"├─ Backbone:  {params['backbone']:,}")
        print(f"├─ LSTM:      {params['lstm']:,}")
        print(f"├─ Head1 (웃음): {params['smile_head']:,}")
        print(f"└─ Head2 (표정): {params['emotion_head']:,}")

        return model, config

    except Exception as e:
        print(f"\nERROR: 모델 생성 실패: {e}")
        import traceback
        traceback.print_exc()
        return None, None


def test_forward_pass(model, config):
    """순전파 테스트"""
    print("\n" + "=" * 60)
    print("순전파 테스트")
    print("=" * 60)

    try:
        # 더미 입력 생성
        batch_size = 2
        seq_len = 10
        dummy_input = torch.randn(batch_size, seq_len, 3, 224, 224)

        print(f"\n[입력 크기]")
        print(f"Shape: {dummy_input.shape}")
        print(f"Size: {dummy_input.numel() * 4 / 1024 / 1024:.2f} MB")

        # 순전파
        model.eval()
        with torch.no_grad():
            smile_prob, emotion_logits = model(dummy_input)

        print(f"\n[Head 1: 웃음 감지]")
        print(f"Output Shape: {smile_prob.shape}")
        print(f"Smile Probabilities: {smile_prob.squeeze().tolist()}")

        # Softmax for emotion
        emotion_probs = torch.softmax(emotion_logits, dim=1)

        print(f"\n[Head 2: 표정 분류]")
        print(f"Output Shape: {emotion_logits.shape}")
        print(f"\nBatch 0 표정 확률:")
        class_names = config.model.get('head2', {}).get('class_names', list(EMOTION_LABELS.values()))
        for i, (name, prob) in enumerate(zip(class_names, emotion_probs[0])):
            bar = '█' * int(prob * 20)
            print(f"  {name:20s} {prob:.4f} {bar}")

        # 검증
        assert smile_prob.min() >= 0 and smile_prob.max() <= 1, "웃음 확률이 [0, 1] 범위를 벗어남"
        assert torch.allclose(emotion_probs.sum(dim=1), torch.ones(batch_size)), "표정 확률 합이 1이 아님"

        print(f"\nOK 순전파 테스트 통과!")
        return True

    except Exception as e:
        print(f"\nERROR: 순전파 실패: {e}")
        import traceback
        traceback.print_exc()
        return False


def test_predict_function(model, config):
    """predict 함수 테스트"""
    print("\n" + "=" * 60)
    print("Predict 함수 테스트")
    print("=" * 60)

    try:
        # 더미 입력
        dummy_input = torch.randn(1, 10, 3, 224, 224)

        # 예측
        result = model.predict(dummy_input, emotion_threshold=0.5)

        print(f"\n[예측 결과]")
        print(f"Smile Probability: {result['smile_prob']:.4f}")
        print(f"Is Smiling: {result['is_smiling']}")
        print(f"\nEmotion Probabilities:")

        class_names = config.model.get('head2', {}).get('class_names', list(EMOTION_LABELS.values()))
        for name, prob in zip(class_names, result['emotion_probs']):
            bar = '█' * int(prob * 20)
            print(f"  {name:20s} {prob:.4f} {bar}")

        pred_idx = result['emotion_pred']
        print(f"\nPredicted Emotion: {class_names[pred_idx]}")

        print(f"\nOK Predict 함수 테스트 통과!")
        return True

    except Exception as e:
        print(f"\nERROR: Predict 함수 실패: {e}")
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
                smile_prob, emotion_logits = model(dummy_input)

        torch.cuda.synchronize()
        elapsed = time.time() - start

        print(f"\n[추론 속도]")
        print(f"10회 평균: {elapsed / 10 * 1000:.2f} ms")
        print(f"처리량: {batch_size * 10 / elapsed:.2f} sequences/sec")
        print(f"FPS (batch=1 기준): {10 / elapsed:.2f} fps")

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


def test_threshold_adjustment(model, config):
    """임계값 조절 시뮬레이션"""
    print("\n" + "=" * 60)
    print("임계값 조절 시뮬레이션 (게임 난이도)")
    print("=" * 60)

    try:
        # 모델을 CPU로 이동 (GPU 테스트 후 남아있을 수 있음)
        model = model.cpu()

        # 고정된 입력 (재현 가능하도록)
        torch.manual_seed(42)
        dummy_input = torch.randn(1, 10, 3, 224, 224)

        model.eval()
        with torch.no_grad():
            smile_prob, _ = model(dummy_input)
            smile_value = smile_prob.squeeze().item()

        print(f"\n[웃음 확률: {smile_value:.4f}]")
        print(f"\n난이도별 판정:")

        thresholds = {
            "매우 쉬움": 0.3,
            "쉬움":     0.5,
            "보통":     0.7,
            "어려움":   0.85,
            "매우 어려움": 0.95
        }

        for difficulty, threshold in thresholds.items():
            is_smile = smile_value >= threshold
            status = "OUT! 😆" if is_smile else "SAFE ✓"
            bar = '█' * int(threshold * 20)
            print(f"  {difficulty:10s} (임계값 {threshold:.2f}) {bar:20s} → {status}")

        print(f"\nOK 임계값 조절 테스트 통과!")
        return True

    except Exception as e:
        print(f"\nERROR: 임계값 테스트 실패: {e}")
        import traceback
        traceback.print_exc()
        return False


def main():
    """메인 함수"""
    print("\n" + "=" * 60)
    print("Dual-Head 웃음 감지 + 표정 분류 모델 테스트")
    print("=" * 60)

    # 1. 모델 생성 테스트
    model, config = test_model_creation()
    if model is None:
        print("\nERROR: 모델 생성 실패. 테스트 중단")
        return

    # 2. 순전파 테스트
    if not test_forward_pass(model, config):
        print("\nERROR: 순전파 실패")
        return

    # 3. Predict 함수 테스트
    if not test_predict_function(model, config):
        print("\nERROR: Predict 함수 실패")
        return

    # 4. GPU 추론 테스트
    test_gpu_inference(model)

    # 5. 임계값 조절 테스트
    test_threshold_adjustment(model, config)

    print("\n" + "=" * 60)
    print("모든 테스트 완료!")
    print("=" * 60)
    print("\n다음 단계:")
    print("1. 데이터셋 다운로드 (GENKI-4K, FER2013)")
    print("2. 데이터 전처리 파이프라인 구축")
    print("3. 학습 스크립트 작성")
    print("=" * 60)


if __name__ == "__main__":
    main()
