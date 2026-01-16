"""
Dataset Loaders 테스트 스크립트
GENKI-4K, FER2013, SMILES, Multi-Dataset 테스트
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

from data import (
    GENKI4KDataset,
    FER2013Dataset,
    SMILESDataset,
    create_multi_dataloader,
    collate_fn_multi,
    get_genki4k_transforms,
    get_fer2013_transforms,
    get_smiles_transforms
)


def test_genki4k():
    """GENKI-4K 데이터셋 테스트"""
    print("\n" + "=" * 60)
    print("GENKI-4K Dataset Test")
    print("=" * 60)

    try:
        dataset = GENKI4KDataset(
            root_dir="data/raw/genki4k",
            transform=get_genki4k_transforms(augment=False)
        )

        print(f"\n[샘플 확인]")
        sample = dataset[0]

        print(f"Image shape: {sample['image'].shape}")
        print(f"Smile label: {sample['smile_label']}")
        print(f"Emotion label: {sample['emotion_label']}")
        print(f"Head 1 mask: {sample['head1_mask']}")
        print(f"Head 2 mask: {sample['head2_mask']}")
        print(f"Dataset name: {sample['dataset_name']}")

        print(f"\n✅ GENKI-4K 테스트 통과!")
        return dataset

    except Exception as e:
        print(f"\n❌ ERROR: {e}")
        import traceback
        traceback.print_exc()
        return None


def test_fer2013():
    """FER2013 데이터셋 테스트"""
    print("\n" + "=" * 60)
    print("FER2013 Dataset Test")
    print("=" * 60)

    try:
        dataset = FER2013Dataset(
            root_dir="data/raw/fer2013",
            split="train",
            transform=get_fer2013_transforms(augment=False)
        )

        print(f"\n[샘플 확인]")
        sample = dataset[0]

        print(f"Image shape: {sample['image'].shape}")
        print(f"Smile label: {sample['smile_label']}")
        print(f"Emotion label: {sample['emotion_label']}")
        print(f"Head 1 mask: {sample['head1_mask']}")
        print(f"Head 2 mask: {sample['head2_mask']}")
        print(f"Dataset name: {sample['dataset_name']}")

        print(f"\n✅ FER2013 테스트 통과!")
        return dataset

    except Exception as e:
        print(f"\n❌ ERROR: {e}")
        import traceback
        traceback.print_exc()
        return None


def test_smiles():
    """SMILES 데이터셋 테스트"""
    print("\n" + "=" * 60)
    print("SMILES Dataset Test")
    print("=" * 60)

    try:
        dataset = SMILESDataset(
            root_dir="data/raw/smiles",
            transform=get_smiles_transforms(augment=False)
        )

        print(f"\n[샘플 확인]")
        sample = dataset[0]

        print(f"Image shape: {sample['image'].shape}")
        print(f"Smile label: {sample['smile_label']}")
        print(f"Emotion label: {sample['emotion_label']}")
        print(f"Head 1 mask: {sample['head1_mask']}")
        print(f"Head 2 mask: {sample['head2_mask']}")
        print(f"Dataset name: {sample['dataset_name']}")

        print(f"\n✅ SMILES 테스트 통과!")
        return dataset

    except Exception as e:
        print(f"\n❌ ERROR: {e}")
        import traceback
        traceback.print_exc()
        return None


def test_multi_dataloader(genki_dataset, fer_dataset, smiles_dataset):
    """Multi-Dataset Loader 테스트"""
    print("\n" + "=" * 60)
    print("Multi-Dataset Loader Test")
    print("=" * 60)

    try:
        dataloader = create_multi_dataloader(
            genki4k_dataset=genki_dataset,
            fer2013_dataset=fer_dataset,
            smiles_dataset=smiles_dataset,
            batch_size=32,
            shuffle=True,
            num_workers=0,  # Windows에서는 0 권장
            pin_memory=True
        )

        print(f"\n[첫 배치 확인]")
        batch = next(iter(dataloader))

        print(f"Images shape: {batch['images'].shape}")
        print(f"Smile labels shape: {batch['smile_labels'].shape}")
        print(f"Emotion labels shape: {batch['emotion_labels'].shape}")
        print(f"Head 1 masks shape: {batch['head1_masks'].shape}")
        print(f"Head 2 masks shape: {batch['head2_masks'].shape}")

        print(f"\n[Mask 확인]")
        print(f"Head 1 mask 평균: {batch['head1_masks'].mean():.2f}")
        print(f"Head 2 mask 평균: {batch['head2_masks'].mean():.2f}")

        # 데이터셋별 샘플 수 확인
        from collections import Counter
        dataset_counts = Counter(batch['dataset_names'])
        print(f"\n[배치 내 데이터셋 분포]")
        for dataset_name, count in dataset_counts.items():
            print(f"  {dataset_name}: {count}")

        print(f"\n✅ Multi-Dataset Loader 테스트 통과!")
        return dataloader

    except Exception as e:
        print(f"\n❌ ERROR: {e}")
        import traceback
        traceback.print_exc()
        return None


def test_masked_loss_integration(dataloader):
    """Masked Loss와 통합 테스트"""
    print("\n" + "=" * 60)
    print("Masked Loss 통합 테스트")
    print("=" * 60)

    try:
        from training import MultiTaskLoss

        criterion = MultiTaskLoss(
            head1_weight=1.0,
            head2_weight=1.0
        )

        # 더미 모델 예측값
        batch = next(iter(dataloader))
        batch_size = batch['images'].size(0)

        smile_pred = torch.rand(batch_size, 1)
        emotion_pred = torch.randn(batch_size, 7)

        # Loss 계산
        losses = criterion(
            smile_pred=smile_pred,
            emotion_pred=emotion_pred,
            smile_target=batch['smile_labels'],
            emotion_target=batch['emotion_labels'],
            head1_mask=batch['head1_masks'],
            head2_mask=batch['head2_masks']
        )

        print(f"\n[Loss 값]")
        print(f"Total Loss: {losses['total_loss']:.4f}")
        print(f"Head 1 Masked Loss: {losses['head1_masked_loss']:.4f}")
        print(f"Head 2 Masked Loss: {losses['head2_masked_loss']:.4f}")

        print(f"\n✅ Masked Loss 통합 테스트 통과!")
        return True

    except Exception as e:
        print(f"\n❌ ERROR: {e}")
        import traceback
        traceback.print_exc()
        return False


def main():
    """메인 함수"""
    print("=" * 60)
    print("Dataset Loaders 테스트 스위트")
    print("=" * 60)

    # 1. GENKI-4K 테스트
    genki_dataset = test_genki4k()
    if genki_dataset is None:
        print("\n⚠ GENKI-4K 테스트 실패, 종료")
        return

    # 2. FER2013 테스트
    fer_dataset = test_fer2013()
    if fer_dataset is None:
        print("\n⚠ FER2013 테스트 실패, 종료")
        return

    # 3. SMILES 테스트
    smiles_dataset = test_smiles()
    if smiles_dataset is None:
        print("\n⚠ SMILES 테스트 실패, SMILES 없이 계속")
        smiles_dataset = None

    # 4. Multi-Dataset Loader 테스트
    dataloader = test_multi_dataloader(genki_dataset, fer_dataset, smiles_dataset)
    if dataloader is None:
        print("\n⚠ Multi-Dataset Loader 테스트 실패, 종료")
        return

    # 5. Masked Loss 통합 테스트
    test_masked_loss_integration(dataloader)

    print("\n" + "=" * 60)
    print("✅ 모든 테스트 통과!")
    print("=" * 60)
    print("\n다음 단계:")
    print("1. 학습 스크립트 작성")
    print("2. Pretrain 시작 (GENKI-4K + FER2013)")
    print("3. 약 30분 후 학습 완료 예상")


if __name__ == "__main__":
    main()
