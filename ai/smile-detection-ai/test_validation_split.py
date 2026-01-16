"""
Validation Split 테스트
GENKI val에서 H1 Loss가 제대로 계산되는지 확인
"""
import sys
import os
from pathlib import Path

# Windows 콘솔 인코딩 설정
if sys.platform == 'win32':
    os.system('chcp 65001 > nul')
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stderr.reconfigure(encoding='utf-8')

sys.path.insert(0, str(Path(__file__).parent / 'src'))

import torch
from torch.utils.data import random_split, ConcatDataset, DataLoader

from data import (
    GENKI4KDataset,
    FER2013Dataset,
    get_genki4k_transforms,
    get_fer2013_transforms,
    collate_fn_multi
)


def test_validation_split():
    """Validation Split 테스트"""
    print("\n" + "=" * 60)
    print("Validation Split 테스트")
    print("=" * 60)

    # GENKI-4K (Train/Val split)
    print("\n[1/2] GENKI-4K 로딩 및 분할...")
    genki_full = GENKI4KDataset(
        root_dir="data/raw/genki4k",
        transform=get_genki4k_transforms(image_size=(224, 224), augment=False)
    )

    genki_train_size = int(0.8 * len(genki_full))
    genki_val_size = len(genki_full) - genki_train_size
    genki_train, genki_val = random_split(
        genki_full,
        [genki_train_size, genki_val_size],
        generator=torch.manual_seed(42)
    )

    print(f"✓ GENKI Train: {len(genki_train):,} samples")
    print(f"✓ GENKI Val: {len(genki_val):,} samples")

    # FER2013 Test
    print("\n[2/2] FER2013 Test 로딩...")
    fer_test = FER2013Dataset(
        root_dir="data/raw/fer2013",
        split="test",
        transform=get_fer2013_transforms(image_size=(224, 224), augment=False)
    )
    print(f"✓ FER2013 Test: {len(fer_test):,} samples")

    # Validation 결합
    print("\n" + "=" * 60)
    print("Validation Loader 생성")
    print("=" * 60)
    val_dataset = ConcatDataset([genki_val, fer_test])
    val_loader = DataLoader(
        val_dataset,
        batch_size=32,
        shuffle=False,
        collate_fn=collate_fn_multi
    )

    print(f"✓ GENKI Val: {len(genki_val):,}")
    print(f"✓ FER2013 Test: {len(fer_test):,}")
    print(f"✓ Total: {len(val_dataset):,}")
    print(f"✓ Batches: {len(val_loader):,}")

    # 첫 배치 확인
    print("\n" + "=" * 60)
    print("배치 샘플 확인 (처음 5개)")
    print("=" * 60)

    head1_masks = []
    head2_masks = []

    for i, batch in enumerate(val_loader):
        if i >= 5:
            break

        head1_mask = batch['head1_masks']
        head2_mask = batch['head2_masks']

        head1_avg = head1_mask.mean().item()
        head2_avg = head2_mask.mean().item()

        head1_masks.append(head1_avg)
        head2_masks.append(head2_avg)

        print(f"Batch {i+1}: H1 mask={head1_avg:.3f}, H2 mask={head2_avg:.3f}")

    # 전체 평균
    print("\n" + "=" * 60)
    print("전체 평균 (5개 배치)")
    print("=" * 60)
    avg_h1 = sum(head1_masks) / len(head1_masks)
    avg_h2 = sum(head2_masks) / len(head2_masks)

    print(f"H1 mask 평균: {avg_h1:.3f}")
    print(f"H2 mask 평균: {avg_h2:.3f}")

    # 검증
    print("\n" + "=" * 60)
    if avg_h1 > 0.05:
        print("✅ 성공! H1 Loss가 계산될 것입니다.")
        print(f"   예상 GENKI 비율: ~{len(genki_val) / len(val_dataset) * 100:.1f}%")
    else:
        print("⚠ 경고: H1 mask가 여전히 낮습니다.")
        print("   GENKI 데이터가 제대로 섞이지 않았을 수 있습니다.")

    print("=" * 60)


if __name__ == "__main__":
    test_validation_split()
