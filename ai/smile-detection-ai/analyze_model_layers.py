"""
모델의 모든 레이어와 차원 변화를 추적하는 스크립트
입력 (B,3,224,224) → 출력까지 전 과정 분석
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
import torch.nn as nn
import yaml
from models import build_dual_head_model


def analyze_mobilenet_layers():
    """MobileNetV3-Small 레이어 상세 분석"""
    print("\n" + "=" * 80)
    print("📱 MobileNetV3-Small 레이어 상세 분석")
    print("=" * 80)

    from torchvision import models
    mobilenet = models.mobilenet_v3_small(weights=models.MobileNet_V3_Small_Weights.DEFAULT)

    # 입력 생성
    x = torch.randn(1, 3, 224, 224)
    print(f"\n입력: {tuple(x.shape)}")

    # 각 레이어 통과하면서 차원 추적
    layers_info = []

    # Features 단계별 분석
    for i, layer in enumerate(mobilenet.features):
        x = layer(x)
        layer_name = layer.__class__.__name__
        layers_info.append((f"features[{i}]", layer_name, tuple(x.shape)))

    # Avgpool
    x = mobilenet.avgpool(x)
    layers_info.append(("avgpool", "AdaptiveAvgPool2d", tuple(x.shape)))

    # Flatten
    x = torch.flatten(x, 1)
    layers_info.append(("flatten", "Flatten", tuple(x.shape)))

    # 출력
    print("\n" + "-" * 80)
    print(f"{'Stage':<20} {'Layer Type':<30} {'Output Shape':<20}")
    print("-" * 80)
    for stage, layer_type, shape in layers_info:
        print(f"{stage:<20} {layer_type:<30} {str(shape):<20}")

    print("\n최종 출력 차원:", layers_info[-1][2])
    return layers_info[-1][2][1]  # in_features


def analyze_full_forward_pass():
    """전체 Forward Pass 분석"""
    print("\n" + "=" * 80)
    print("🔍 전체 Forward Pass 완벽 분석")
    print("=" * 80)

    # Config 로드
    with open('config.yaml', 'r', encoding='utf-8') as f:
        config = yaml.safe_load(f)

    # 모델 생성
    model = build_dual_head_model(config['model'])
    model.eval()

    # 입력 생성 (Batch=2, Seq=1, C=3, H=224, W=224)
    batch_size = 2
    seq_len = 1
    x = torch.randn(batch_size, seq_len, 3, 224, 224)

    print(f"\n📥 입력:")
    print(f"   Shape: {tuple(x.shape)}")
    print(f"   의미: (Batch={batch_size}, Seq={seq_len}, Channels=3, Height=224, Width=224)")

    with torch.no_grad():
        # ========================================
        # Stage 1: Reshape for CNN
        # ========================================
        print("\n" + "=" * 80)
        print("Stage 1: Reshape for CNN")
        print("=" * 80)
        b, t, c, h, w = x.size()
        x_reshaped = x.view(b * t, c, h, w)
        print(f"   입력: {tuple(x.shape)}")
        print(f"   출력: {tuple(x_reshaped.shape)}")
        print(f"   설명: (B, T, C, H, W) → (B*T, C, H, W)")

        # ========================================
        # Stage 2: MobileNetV3 Backbone
        # ========================================
        print("\n" + "=" * 80)
        print("Stage 2: MobileNetV3 Backbone (Feature Extraction)")
        print("=" * 80)

        # 주요 레이어만 선택해서 추적
        x_cnn = x_reshaped
        key_stages = [
            (0, "Conv2dNormActivation (Initial)"),
            (1, "InvertedResidual Block 1"),
            (2, "InvertedResidual Block 2"),
            (3, "InvertedResidual Block 3"),
            (11, "Conv2dNormActivation (Final)"),
        ]

        for idx, name in key_stages:
            if idx < len(model.backbone.features):
                x_cnn = model.backbone.features[idx](x_cnn)
                print(f"   [{idx}] {name:<40} → {tuple(x_cnn.shape)}")

        # 나머지 레이어 통과
        for idx in range(len(key_stages[-1]) + 1, len(model.backbone.features)):
            x_cnn = model.backbone.features[idx](x_cnn)

        print(f"\n   최종 Features 출력: {tuple(x_cnn.shape)}")

        # Avgpool
        x_cnn = model.backbone.avgpool(x_cnn)
        print(f"   Avgpool 후: {tuple(x_cnn.shape)}")

        # Flatten
        x_cnn = torch.flatten(x_cnn, 1)
        print(f"   Flatten 후: {tuple(x_cnn.shape)}")
        print(f"   설명: 공간 차원(H, W) 제거 → 1차원 벡터")

        cnn_features = x_cnn

        # ========================================
        # Stage 3: Feature Projection
        # ========================================
        print("\n" + "=" * 80)
        print("Stage 3: Feature Projection (차원 축소)")
        print("=" * 80)
        print(f"   입력: {tuple(cnn_features.shape)}")

        x_proj = model.feature_projection(cnn_features)
        print(f"   Linear(576 → 256): {tuple(x_proj.shape)}")
        print(f"   ReLU 후: {tuple(x_proj.shape)}")
        print(f"   Dropout(0.3) 후: {tuple(x_proj.shape)}")
        print(f"   설명: 576차원 → 256차원 압축")

        # ========================================
        # Stage 4: Reshape for LSTM
        # ========================================
        print("\n" + "=" * 80)
        print("Stage 4: Reshape for LSTM")
        print("=" * 80)
        x_lstm_input = x_proj.view(batch_size, seq_len, -1)
        print(f"   입력: {tuple(x_proj.shape)}")
        print(f"   출력: {tuple(x_lstm_input.shape)}")
        print(f"   설명: (B*T, D) → (B, T, D)")

        # ========================================
        # Stage 5: LSTM (Temporal Learning)
        # ========================================
        print("\n" + "=" * 80)
        print("Stage 5: Bi-LSTM (시간적 패턴 학습)")
        print("=" * 80)
        print(f"   입력: {tuple(x_lstm_input.shape)}")
        print(f"   설정:")
        print(f"      - Hidden Size: 128")
        print(f"      - Num Layers: 2")
        print(f"      - Bidirectional: True")
        print(f"      - Dropout: 0.2")

        lstm_out, (h_n, c_n) = model.lstm(x_lstm_input)
        print(f"\n   LSTM 출력: {tuple(lstm_out.shape)}")
        print(f"   설명: (B, T, Hidden*2) = (B, T, 256)")

        # 마지막 타임스텝
        lstm_features = lstm_out[:, -1, :]
        print(f"\n   마지막 타임스텝: {tuple(lstm_features.shape)}")
        print(f"   설명: 마지막 프레임의 특징만 사용")

        # ========================================
        # Stage 6: Dual-Head Classification
        # ========================================
        print("\n" + "=" * 80)
        print("Stage 6: Dual-Head Classification")
        print("=" * 80)

        # Head 1: Smile Detection
        print("\n   🔵 Head 1: Smile Detection (Binary)")
        print("   " + "-" * 76)
        print(f"   입력: {tuple(lstm_features.shape)}")

        smile_h1 = lstm_features
        for i, layer in enumerate(model.smile_head):
            smile_h1 = layer(smile_h1)
            layer_name = layer.__class__.__name__
            if layer_name == "Linear":
                in_f = layer.in_features
                out_f = layer.out_features
                print(f"   [{i}] Linear({in_f} → {out_f}): {tuple(smile_h1.shape)}")
            elif layer_name == "Sigmoid":
                print(f"   [{i}] Sigmoid: {tuple(smile_h1.shape)}")
            elif layer_name in ["ReLU", "Dropout"]:
                print(f"   [{i}] {layer_name}: {tuple(smile_h1.shape)}")

        smile_prob = smile_h1
        print(f"\n   최종 출력: {tuple(smile_prob.shape)}")
        print(f"   의미: 웃음 확률 (0~1)")

        # Head 2: Emotion Classification
        print("\n   🟢 Head 2: Emotion Classification (7-class)")
        print("   " + "-" * 76)
        print(f"   입력: {tuple(lstm_features.shape)}")

        emotion_h2 = lstm_features
        for i, layer in enumerate(model.emotion_head):
            emotion_h2 = layer(emotion_h2)
            layer_name = layer.__class__.__name__
            if layer_name == "Linear":
                in_f = layer.in_features
                out_f = layer.out_features
                print(f"   [{i}] Linear({in_f} → {out_f}): {tuple(emotion_h2.shape)}")
            elif layer_name in ["ReLU", "Dropout"]:
                print(f"   [{i}] {layer_name}: {tuple(emotion_h2.shape)}")

        emotion_logits = emotion_h2
        print(f"\n   최종 출력: {tuple(emotion_logits.shape)}")
        print(f"   의미: 7가지 감정 로짓 (Softmax 전)")

        # ========================================
        # 최종 출력
        # ========================================
        print("\n" + "=" * 80)
        print("📤 최종 출력")
        print("=" * 80)
        print(f"   Smile 확률: {tuple(smile_prob.shape)} = (Batch={batch_size}, 1)")
        print(f"   Emotion 로짓: {tuple(emotion_logits.shape)} = (Batch={batch_size}, 7)")
        print(f"\n   예시 값:")
        print(f"      Smile: {smile_prob[0].item():.4f}")
        print(f"      Emotion: {torch.softmax(emotion_logits[0], dim=0).tolist()}")

        # ========================================
        # 파라미터 수
        # ========================================
        print("\n" + "=" * 80)
        print("📊 모델 파라미터 통계")
        print("=" * 80)
        param_info = model.get_num_params()
        print(f"   Backbone (MobileNetV3): {param_info['backbone']:,} params")
        print(f"   LSTM: {param_info['lstm']:,} params")
        print(f"   Smile Head: {param_info['smile_head']:,} params")
        print(f"   Emotion Head: {param_info['emotion_head']:,} params")
        print(f"   " + "-" * 76)
        print(f"   Total: {param_info['total']:,} params")
        print(f"   Trainable: {param_info['trainable']:,} params")


def create_summary_diagram():
    """요약 다이어그램 생성"""
    print("\n" + "=" * 80)
    print("📋 전체 아키텍처 요약")
    print("=" * 80)

    diagram = """
    입력 이미지
    (B, 1, 3, 224, 224)
         │
         │ Reshape
         ↓
    (B*1, 3, 224, 224)
         │
         │ MobileNetV3 Backbone
         │ ├─ Conv + BN + ReLU: (B, 16, 112, 112)
         │ ├─ InvertedResidual × 11 blocks
         │ ├─ Conv: (B, 576, 7, 7)
         │ └─ AvgPool: (B, 576, 1, 1)
         ↓
    (B, 576) ← Flatten
         │
         │ Feature Projection
         │ ├─ Linear: 576 → 256
         │ ├─ ReLU
         │ └─ Dropout(0.3)
         ↓
    (B, 256)
         │ Reshape
         ↓
    (B, 1, 256)
         │
         │ Bi-LSTM (2 layers)
         │ ├─ Hidden: 128
         │ ├─ Bidirectional: True
         │ └─ Output: (B, 1, 256)
         ↓
    (B, 256) ← Last timestep
         │
         ├─────────────┬─────────────┐
         │             │             │
    Head 1         Head 2
    (Smile)      (Emotion)
         │             │
    Linear(64)    Linear(128)
    ReLU          ReLU
    Dropout       Dropout
    Linear(1)     Linear(64)
    Sigmoid       ReLU
         │        Dropout
         │        Linear(7)
         │             │
         ↓             ↓
    (B, 1)        (B, 7)
    웃음 확률    감정 로짓
    """
    print(diagram)


if __name__ == "__main__":
    print("\n" + "=" * 80)
    print("🚀 모델 레이어 완벽 분석 시작")
    print("=" * 80)

    # 1. MobileNetV3 상세 분석
    in_features = analyze_mobilenet_layers()

    # 2. 전체 Forward Pass 분석
    analyze_full_forward_pass()

    # 3. 요약 다이어그램
    create_summary_diagram()

    print("\n" + "=" * 80)
    print("✅ 분석 완료!")
    print("=" * 80)
