"""
Balanced Sampling 테스트
Mask 비율 확인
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

from data import (
    GENKI4KDataset,
    FER2013Dataset,
    SMILESDataset,
    create_balanced_dataloader,
    get_genki4k_transforms,
    get_fer2013_transforms,
    get_smiles_transforms
)

def test_balanced_sampling():
    """Balanced Sampling 테스트"""
    print("\n" + "=" * 60)
    print("Balanced Sampling 테스트")
    print("=" * 60)

    # 데이터셋 로드
    genki = GENKI4KDataset(
        root_dir="data/raw/genki4k",
        transform=get_genki4k_transforms(image_size=(224, 224), augment=False)
    )

    fer = FER2013Dataset(
        root_dir="data/raw/fer2013",
        split="train",
        transform=get_fer2013_transforms(image_size=(224, 224), augment=False)
    )

    smiles = SMILESDataset(
        root_dir="data/raw/smiles",
        transform=get_smiles_transforms(image_size=(224, 224), augment=False)
    )

    # Balanced DataLoader 생성
    loader = create_balanced_dataloader(
        genki4k_dataset=genki,
        fer2013_dataset=fer,
        smiles_dataset=smiles,
        batch_size=32,
        ratio=0.5,
        num_workers=0,
        pin_memory=False
    )

    # 처음 10개 배치 테스트
    print("\n" + "=" * 60)
    print("배치별 Mask 비율 확인 (처음 10개 배치)")
    print("=" * 60)

    head1_ratios = []
    head2_ratios = []

    for i, batch in enumerate(loader):
        if i >= 10:
            break

        head1_mask = batch['head1_masks']
        head2_mask = batch['head2_masks']

        head1_avg = head1_mask.mean().item()
        head2_avg = head2_mask.mean().item()

        head1_ratios.append(head1_avg)
        head2_ratios.append(head2_avg)

        print(f"Batch {i+1:2d}: "
              f"Head 1 mask avg = {head1_avg:.3f}, "
              f"Head 2 mask avg = {head2_avg:.3f}")

    # 전체 평균
    print("\n" + "=" * 60)
    print("전체 평균 (10개 배치)")
    print("=" * 60)
    avg_head1 = sum(head1_ratios) / len(head1_ratios)
    avg_head2 = sum(head2_ratios) / len(head2_ratios)

    print(f"Head 1 mask 평균: {avg_head1:.3f}")
    print(f"Head 2 mask 평균: {avg_head2:.3f}")

    # 검증
    if abs(avg_head1 - 0.5) < 0.1 and abs(avg_head2 - 0.5) < 0.1:
        print("\n✅ Balanced Sampling 성공! (~0.5 : 0.5)")
    else:
        print("\n⚠ Balanced Sampling 실패!")

    print("=" * 60)

if __name__ == "__main__":
    test_balanced_sampling()
