"""
SMILES 데이터셋 검증 스크립트
다운로드된 데이터셋이 올바른지 확인
"""
import os
import sys
from pathlib import Path

# Windows 콘솔 인코딩 설정
if sys.platform == 'win32':
    os.system('chcp 65001 > nul')
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stderr.reconfigure(encoding='utf-8')


def verify_smiles_dataset():
    """SMILES 데이터셋 검증"""
    print("=" * 60)
    print("SMILES 데이터셋 검증")
    print("=" * 60)

    # 경로 설정
    project_root = Path(__file__).parent.parent
    smiles_root = project_root / "data" / "raw" / "smiles"

    label_dir = smiles_root / "Dataset for Smile Detection from Face Images" / "Dataset for Smile Detection from Face Images"
    images_dir = smiles_root / "lfwcrop_color" / "lfwcrop_color" / "faces"

    smile_label_file = label_dir / "SMILE_list.txt"
    nonsmile_label_file = label_dir / "NON-SMILE_list.txt"

    # 1. 디렉토리 존재 확인
    print("\n[1단계] 디렉토리 확인")
    if not smiles_root.exists():
        print(f"ERROR: SMILES 데이터셋이 없습니다: {smiles_root}")
        return False
    print(f"✓ 데이터셋 루트: {smiles_root}")

    if not images_dir.exists():
        print(f"ERROR: 이미지 폴더가 없습니다: {images_dir}")
        return False
    print(f"✓ 이미지 폴더: {images_dir}")

    # 2. 라벨 파일 확인
    print("\n[2단계] 라벨 파일 확인")
    if not smile_label_file.exists():
        print(f"ERROR: SMILE 라벨 파일이 없습니다: {smile_label_file}")
        return False

    if not nonsmile_label_file.exists():
        print(f"ERROR: NON-SMILE 라벨 파일이 없습니다: {nonsmile_label_file}")
        return False

    # 라벨 읽기
    with open(smile_label_file, 'r') as f:
        smile_labels = [line.strip().replace('.jpg', '.ppm') for line in f if line.strip()]

    with open(nonsmile_label_file, 'r') as f:
        nonsmile_labels = [line.strip().replace('.jpg', '.ppm') for line in f if line.strip()]

    print(f"✓ 웃음 라벨: {len(smile_labels)}개")
    print(f"✓ 비웃음 라벨: {len(nonsmile_labels)}개")
    print(f"✓ 총 라벨: {len(smile_labels) + len(nonsmile_labels)}개")

    # 3. 이미지 파일 확인
    print("\n[3단계] 이미지 파일 확인")
    all_images = list(images_dir.glob("*.ppm"))
    print(f"✓ 총 이미지 파일: {len(all_images):,}개")

    # 4. 라벨-이미지 매칭 확인
    print("\n[4단계] 라벨-이미지 매칭 확인")

    smile_found = 0
    smile_missing = []
    for label in smile_labels:
        img_path = images_dir / label
        if img_path.exists():
            smile_found += 1
        else:
            smile_missing.append(label)

    nonsmile_found = 0
    nonsmile_missing = []
    for label in nonsmile_labels:
        img_path = images_dir / label
        if img_path.exists():
            nonsmile_found += 1
        else:
            nonsmile_missing.append(label)

    print(f"웃음 이미지:     {smile_found}/{len(smile_labels)} 발견")
    print(f"비웃음 이미지:   {nonsmile_found}/{len(nonsmile_labels)} 발견")
    print(f"총 사용 가능:    {smile_found + nonsmile_found}개")

    if smile_missing:
        print(f"\n⚠ 누락된 웃음 이미지: {len(smile_missing)}개")
        if len(smile_missing) <= 5:
            for missing in smile_missing:
                print(f"  - {missing}")

    if nonsmile_missing:
        print(f"\n⚠ 누락된 비웃음 이미지: {len(nonsmile_missing)}개")
        if len(nonsmile_missing) <= 5:
            for missing in nonsmile_missing:
                print(f"  - {missing}")

    # 5. 샘플 이미지 확인
    print("\n[5단계] 샘플 이미지 확인")
    if smile_found > 0:
        sample_smile = images_dir / smile_labels[0]
        size = sample_smile.stat().st_size
        print(f"웃음 샘플: {smile_labels[0]} ({size:,} bytes)")

    if nonsmile_found > 0:
        sample_nonsmile = images_dir / nonsmile_labels[0]
        size = sample_nonsmile.stat().st_size
        print(f"비웃음 샘플: {nonsmile_labels[0]} ({size:,} bytes)")

    # 6. 요약
    print("\n" + "=" * 60)
    print("검증 결과")
    print("=" * 60)

    total_labeled = smile_found + nonsmile_found
    total_labels = len(smile_labels) + len(nonsmile_labels)

    print(f"\n총 이미지:       {len(all_images):,}개")
    print(f"라벨 있는 이미지: {total_labeled:,}개")
    print(f"  - 웃음:         {smile_found:,}개")
    print(f"  - 비웃음:       {nonsmile_found:,}개")
    print(f"라벨 없는 이미지: {len(all_images) - total_labeled:,}개 (사용 불가)")

    if total_labeled == total_labels:
        print("\n✅ 모든 라벨이 이미지와 매칭됩니다!")
        print(f"✅ {total_labeled:,}개 이미지를 학습에 사용할 수 있습니다.")
        return True
    else:
        print(f"\n⚠ {total_labels - total_labeled}개 라벨의 이미지가 누락되었습니다.")
        return False


if __name__ == "__main__":
    success = verify_smiles_dataset()
    sys.exit(0 if success else 1)
