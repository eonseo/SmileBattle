"""
Multi-task Loss 테스트 스크립트
Masked Loss 동작 확인
"""
import torch
import sys
import os
from pathlib import Path

# Windows 콘솔 인코딩 설정
if sys.platform == 'win32':
    os.system('chcp 65001 > nul')
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stderr.reconfigure(encoding='utf-8')

# 프로젝트 루트를 Python 경로에 추가
sys.path.insert(0, str(Path(__file__).parent / 'src'))

from training import MultiTaskLoss, AdaptiveMultiTaskLoss


def test_masked_loss():
    """Masked Loss 동작 테스트"""
    print("=" * 60)
    print("Multi-task Masked Loss 테스트")
    print("=" * 60)

    # Loss function 생성
    criterion = MultiTaskLoss(
        head1_weight=1.0,
        head2_weight=1.0,
        focal_loss=False,
        label_smoothing=0.1
    )

    print("\n[시나리오 1] GENKI-4K 데이터 (Head 1만 학습)")
    print("-" * 60)

    batch_size = 4

    # 더미 예측값
    smile_pred = torch.rand(batch_size, 1)  # Head 1 예측
    emotion_pred = torch.randn(batch_size, 7)  # Head 2 예측 (사용 안 함)

    # 더미 타겟
    smile_target = torch.randint(0, 2, (batch_size, 1)).float()  # 0 or 1
    emotion_target = torch.randint(0, 7, (batch_size,))  # 0~6

    # 마스크 설정: GENKI-4K는 Head 1만 학습
    head1_mask = torch.ones(batch_size)  # 모두 1 (계산)
    head2_mask = torch.zeros(batch_size)  # 모두 0 (무시)

    # Loss 계산
    losses = criterion(
        smile_pred, emotion_pred,
        smile_target, emotion_target,
        head1_mask, head2_mask
    )

    print(f"Head 1 Masked Loss: {losses['head1_masked_loss']:.4f} ✅ (계산됨)")
    print(f"Head 2 Masked Loss: {losses['head2_masked_loss']:.4f} ⚠️ (0이어야 함)")
    print(f"Total Loss: {losses['total_loss']:.4f}")

    assert losses['head2_masked_loss'].item() == 0.0, "Head 2 Loss가 0이 아님!"

    # ========================================

    print("\n[시나리오 2] FER2013 데이터 (Head 2만 학습)")
    print("-" * 60)

    # 마스크 설정: FER2013은 Head 2만 학습
    head1_mask = torch.zeros(batch_size)  # 모두 0 (무시)
    head2_mask = torch.ones(batch_size)  # 모두 1 (계산)

    losses = criterion(
        smile_pred, emotion_pred,
        smile_target, emotion_target,
        head1_mask, head2_mask
    )

    print(f"Head 1 Masked Loss: {losses['head1_masked_loss']:.4f} ⚠️ (0이어야 함)")
    print(f"Head 2 Masked Loss: {losses['head2_masked_loss']:.4f} ✅ (계산됨)")
    print(f"Total Loss: {losses['total_loss']:.4f}")

    assert losses['head1_masked_loss'].item() == 0.0, "Head 1 Loss가 0이 아님!"

    # ========================================

    print("\n[시나리오 3] 한국인 데이터셋 (두 Head 모두 학습)")
    print("-" * 60)

    # 마스크 설정: 한국인 데이터셋은 모두 학습
    head1_mask = torch.ones(batch_size)  # 모두 1
    head2_mask = torch.ones(batch_size)  # 모두 1

    losses = criterion(
        smile_pred, emotion_pred,
        smile_target, emotion_target,
        head1_mask, head2_mask
    )

    print(f"Head 1 Masked Loss: {losses['head1_masked_loss']:.4f} ✅")
    print(f"Head 2 Masked Loss: {losses['head2_masked_loss']:.4f} ✅")
    print(f"Total Loss: {losses['total_loss']:.4f}")

    assert losses['head1_masked_loss'].item() > 0.0, "Head 1 Loss가 0임!"
    assert losses['head2_masked_loss'].item() > 0.0, "Head 2 Loss가 0임!"

    # ========================================

    print("\n[시나리오 4] 혼합 배치 (GENKI-4K 2개 + FER2013 2개)")
    print("-" * 60)

    # 마스크 설정: 앞 2개는 Head 1, 뒤 2개는 Head 2
    head1_mask = torch.tensor([1.0, 1.0, 0.0, 0.0])
    head2_mask = torch.tensor([0.0, 0.0, 1.0, 1.0])

    losses = criterion(
        smile_pred, emotion_pred,
        smile_target, emotion_target,
        head1_mask, head2_mask
    )

    print(f"Head 1 Masked Loss: {losses['head1_masked_loss']:.4f} (앞 2개만)")
    print(f"Head 2 Masked Loss: {losses['head2_masked_loss']:.4f} (뒤 2개만)")
    print(f"Total Loss: {losses['total_loss']:.4f}")

    print("\n✅ 모든 Masked Loss 테스트 통과!")


def test_adaptive_loss():
    """적응형 Multi-task Loss 테스트"""
    print("\n" + "=" * 60)
    print("적응형 Multi-task Loss 테스트")
    print("=" * 60)

    criterion = AdaptiveMultiTaskLoss()

    print("\n초기 가중치:")
    print(f"  Head 1 weight: {torch.exp(-criterion.log_var_head1).item():.4f}")
    print(f"  Head 2 weight: {torch.exp(-criterion.log_var_head2).item():.4f}")

    batch_size = 4

    # 더미 데이터
    smile_pred = torch.rand(batch_size, 1, requires_grad=True)
    emotion_pred = torch.randn(batch_size, 7, requires_grad=True)
    smile_target = torch.randint(0, 2, (batch_size, 1)).float()
    emotion_target = torch.randint(0, 7, (batch_size,))
    head1_mask = torch.ones(batch_size)
    head2_mask = torch.ones(batch_size)

    # Optimizer 설정
    optimizer = torch.optim.Adam(criterion.parameters(), lr=0.01)

    print("\n학습 시뮬레이션 (5 step):")
    for step in range(5):
        optimizer.zero_grad()

        losses = criterion(
            smile_pred, emotion_pred,
            smile_target, emotion_target,
            head1_mask, head2_mask
        )

        losses['total_loss'].backward(retain_graph=True)
        optimizer.step()

        w1 = losses['head1_weight']
        w2 = losses['head2_weight']
        total = losses['total_loss'].item()
        print(f"  Step {step+1}: Total Loss={total:.4f}, "
              f"w1={w1:.4f}, w2={w2:.4f}")

    print("\n✅ 적응형 Loss 테스트 통과! (가중치가 자동 조정됨)")


def main():
    """메인 함수"""
    print("\n" + "=" * 60)
    print("Multi-task Loss 테스트 스위트")
    print("=" * 60)

    test_masked_loss()
    test_adaptive_loss()

    print("\n" + "=" * 60)
    print("모든 테스트 완료!")
    print("=" * 60)
    print("\n다음 단계:")
    print("1. 데이터 로더 구현 (GENKI-4K, FER2013)")
    print("2. 학습 스크립트 작성 (Masked Loss 적용)")
    print("3. 한국인 데이터셋 라벨링 가이드 작성")


if __name__ == "__main__":
    main()
