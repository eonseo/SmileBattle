"""
데이터셋 다운로드 스크립트

Kaggle 데이터셋 자동 다운로드
- GENKI-4K (웃음 감지)
- FER2013 (표정 분류)
- SMILES (웃음 감지 보조)
- CelebA (옵션)
"""
import os
import sys
import zipfile
import subprocess
from pathlib import Path


def check_kaggle_api():
    """Kaggle API 설치 및 인증 확인"""
    try:
        import kaggle
        print("✓ Kaggle API 설치됨")
        return True
    except ImportError:
        print("ERROR: Kaggle API가 설치되지 않았습니다.")
        print("\n설치 방법:")
        print("  pip install kaggle")
        return False


def check_kaggle_credentials():
    """Kaggle 인증 정보 확인"""
    kaggle_config = Path.home() / '.kaggle' / 'kaggle.json'

    if not kaggle_config.exists():
        print("ERROR: Kaggle 인증 정보가 없습니다.")
        print("\n설정 방법:")
        print("1. https://www.kaggle.com/settings/account 접속")
        print("2. 'Create New API Token' 클릭")
        print("3. 다운로드된 kaggle.json을 다음 위치에 복사:")
        print(f"   {kaggle_config.parent}")
        print("\n4. 권한 설정 (Windows는 불필요):")
        print("   chmod 600 ~/.kaggle/kaggle.json")
        return False

    print(f"✓ Kaggle 인증 정보 확인: {kaggle_config}")
    return True


def download_genki4k(data_dir: Path):
    """GENKI-4K 다운로드"""
    print("\n" + "=" * 60)
    print("GENKI-4K 다운로드 (웃음 감지 전용)")
    print("=" * 60)

    dataset_name = "talhasar/genki4k"
    output_dir = data_dir / "raw" / "genki4k"
    output_dir.mkdir(parents=True, exist_ok=True)

    print(f"데이터셋: {dataset_name}")
    print(f"저장 위치: {output_dir}")

    try:
        # Kaggle API로 다운로드
        cmd = f"kaggle datasets download -d {dataset_name} -p {output_dir}"
        subprocess.run(cmd, shell=True, check=True)

        # ZIP 압축 해제
        zip_files = list(output_dir.glob("*.zip"))
        if zip_files:
            print(f"\n압축 해제 중: {zip_files[0].name}")
            with zipfile.ZipFile(zip_files[0], 'r') as zip_ref:
                zip_ref.extractall(output_dir)

            # ZIP 파일 삭제
            zip_files[0].unlink()
            print("✓ 압축 해제 완료")

        # 다운로드 확인
        files = list(output_dir.rglob("*"))
        print(f"✓ GENKI-4K 다운로드 완료 ({len(files)} 파일)")
        return True

    except Exception as e:
        print(f"ERROR: 다운로드 실패: {e}")
        return False


def download_fer2013(data_dir: Path):
    """FER2013 다운로드"""
    print("\n" + "=" * 60)
    print("FER2013 다운로드 (표정 분류)")
    print("=" * 60)

    dataset_name = "msambare/fer2013"
    output_dir = data_dir / "raw" / "fer2013"
    output_dir.mkdir(parents=True, exist_ok=True)

    print(f"데이터셋: {dataset_name}")
    print(f"저장 위치: {output_dir}")

    try:
        # Kaggle API로 다운로드
        cmd = f"kaggle datasets download -d {dataset_name} -p {output_dir}"
        subprocess.run(cmd, shell=True, check=True)

        # ZIP 압축 해제
        zip_files = list(output_dir.glob("*.zip"))
        if zip_files:
            print(f"\n압축 해제 중: {zip_files[0].name}")
            with zipfile.ZipFile(zip_files[0], 'r') as zip_ref:
                zip_ref.extractall(output_dir)

            # ZIP 파일 삭제
            zip_files[0].unlink()
            print("✓ 압축 해제 완료")

        # 다운로드 확인
        files = list(output_dir.rglob("*"))
        print(f"✓ FER2013 다운로드 완료 ({len(files)} 파일)")
        return True

    except Exception as e:
        print(f"ERROR: 다운로드 실패: {e}")
        return False


def download_smiles(data_dir: Path):
    """SMILES 데이터셋 다운로드 (수동)"""
    print("\n" + "=" * 60)
    print("SMILES 데이터셋 (수동 다운로드 필요)")
    print("=" * 60)

    output_dir = data_dir / "raw" / "smiles"
    output_dir.mkdir(parents=True, exist_ok=True)

    print("\nSMILES 데이터셋은 수동으로 다운로드해야 합니다:")
    print("1. 다음 링크 접속:")
    print("   https://data.mendeley.com/datasets/yz4v8tb3tp/5")
    print("2. 'Download All' 클릭")
    print("3. 다운로드한 파일을 다음 위치에 압축 해제:")
    print(f"   {output_dir.absolute()}")
    print("\n또는 Kaggle에서 검색:")
    print("   https://www.kaggle.com/search?q=smiling+dataset")


def download_celeba(data_dir: Path):
    """CelebA 다운로드 (옵션)"""
    print("\n" + "=" * 60)
    print("CelebA 다운로드 (선택 사항)")
    print("=" * 60)

    dataset_name = "jessicali9530/celeba-dataset"
    output_dir = data_dir / "raw" / "celeba"

    print(f"데이터셋: {dataset_name}")
    print(f"저장 위치: {output_dir}")
    print("\n주의: CelebA는 매우 큽니다 (약 1.4GB)")
    print("      비상업적 연구 목적만 사용 가능합니다.")

    response = input("\n다운로드하시겠습니까? (y/N): ").strip().lower()
    if response != 'y':
        print("건너뜀")
        return False

    output_dir.mkdir(parents=True, exist_ok=True)

    try:
        # Kaggle API로 다운로드
        cmd = f"kaggle datasets download -d {dataset_name} -p {output_dir}"
        subprocess.run(cmd, shell=True, check=True)

        # ZIP 압축 해제
        zip_files = list(output_dir.glob("*.zip"))
        if zip_files:
            print(f"\n압축 해제 중: {zip_files[0].name}")
            with zipfile.ZipFile(zip_files[0], 'r') as zip_ref:
                zip_ref.extractall(output_dir)

            # ZIP 파일 삭제
            zip_files[0].unlink()
            print("✓ 압축 해제 완료")

        # 다운로드 확인
        files = list(output_dir.rglob("*"))
        print(f"✓ CelebA 다운로드 완료 ({len(files)} 파일)")
        return True

    except Exception as e:
        print(f"ERROR: 다운로드 실패: {e}")
        return False


def main():
    """메인 함수"""
    print("=" * 60)
    print("웃음 감지 AI - 데이터셋 다운로드")
    print("=" * 60)

    # 프로젝트 루트 확인
    project_root = Path(__file__).parent.parent
    data_dir = project_root / "data"

    print(f"\n프로젝트 루트: {project_root}")
    print(f"데이터 디렉토리: {data_dir}")

    # Kaggle API 확인
    if not check_kaggle_api():
        print("\nKaggle API를 먼저 설치하세요:")
        print("  pip install kaggle")
        return

    # Kaggle 인증 확인
    if not check_kaggle_credentials():
        return

    # 다운로드 시작
    print("\n" + "=" * 60)
    print("다운로드할 데이터셋 선택")
    print("=" * 60)
    print("1. GENKI-4K (필수) - 웃음 감지")
    print("2. FER2013 (필수) - 표정 분류")
    print("3. SMILES (선택) - 웃음 감지 보조")
    print("4. CelebA (선택) - 웃음 감지 대규모")
    print("5. 전체 다운로드 (GENKI-4K + FER2013)")

    choice = input("\n선택 (1-5): ").strip()

    if choice == '1':
        download_genki4k(data_dir)
    elif choice == '2':
        download_fer2013(data_dir)
    elif choice == '3':
        download_smiles(data_dir)
    elif choice == '4':
        download_celeba(data_dir)
    elif choice == '5':
        download_genki4k(data_dir)
        download_fer2013(data_dir)
    else:
        print("잘못된 선택입니다.")
        return

    print("\n" + "=" * 60)
    print("다운로드 완료!")
    print("=" * 60)
    print("\n다음 단계:")
    print("1. 데이터 전처리 파이프라인 구축")
    print("2. 학습 스크립트 작성")
    print("3. 모델 학습 시작")


if __name__ == "__main__":
    main()
