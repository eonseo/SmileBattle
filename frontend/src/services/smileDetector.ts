import * as ort from 'onnxruntime-web';

import { FaceDetector, FilesetResolver } from '@mediapipe/tasks-vision';

const SEQUENCE_LENGTH = 5; // AI 모델 입력 형태: (1, 5, 3, 224, 224) - 5프레임
const EMA_ALPHA = 0.3;
const FACE_PADDING = 0.3;
const IMAGE_SIZE = 224;
const SMILE_THRESHOLD = 0.85;
const SMILE_CONFIRM_DURATION = 0.2; // seconds


// [필수] ONNX Runtime이 Node.js로 오해하지 않게 완전히 속이기
if (typeof window !== 'undefined') {
    // 1. process 객체를 브라우저처럼 보이게 조작
    const win = window as any;
    if (win.process && win.process.versions) {
        // Node.js 버전을 없애버려서 브라우저 환경으로 인식하게 유도
        delete win.process.versions.node;
    }
}

export interface DetectionResult {
  id: number;
  box: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  };
  isSmiling: boolean;
  smileProb: number;
  emotion: string;
  status: string;
}

interface FaceTracker {
  id: number;
  emaSmile: number;
  smileStartTime: number | null;
  isConfirmedSmile: boolean;
  frameCount: number;
}

export class SmileDetector {
  private isRunning = false;
  private video: HTMLVideoElement | null = null;
  private faceDetector: FaceDetector | null = null;
  private session: ort.InferenceSession | null = null;
  private faceTrackers: Map<number, FaceTracker> = new Map();
  private nextTrackerId = 0;
  private onResultsCallback: (results: DetectionResult[]) => void = () => {};
  private processingCanvas: HTMLCanvasElement;
  private frameBuffer: ort.Tensor[] = [];
private lastTimestamp = -1;
  private isProcessing = false;

  constructor() {
    this.processingCanvas = document.createElement('canvas');
    this.processingCanvas.width = IMAGE_SIZE;
    this.processingCanvas.height = IMAGE_SIZE;
  }

  async initialize(): Promise<void> {
    // console.log('[SmileDetector] Initializing...');
    try {
      ort.env.wasm.proxy = false; 
      ort.env.wasm.numThreads = 1; 

      ort.env.wasm.wasmPaths = '/ort-wasm/';
      ort.env.logLevel = 'warning';

      // Load ONNX model
      const modelPath = '/models/smile_detector.onnx';
      this.session = await ort.InferenceSession.create(modelPath, {
        executionProviders: ['wasm'],
        graphOptimizationLevel: 'all',
        // --- 아래 5줄 추가 ---
        extra: {
          session: {
            num_threads: "1"
          }
        }
      });
      // console.log('[SmileDetector] ONNX model loaded');

      // Load MediaPipe Face Detector
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm'
      );
      this.faceDetector = await FaceDetector.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite',
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
      });
      // console.log('[SmileDetector] FaceDetector loaded');
    } catch (error) {
      console.error('[SmileDetector] Initialization failed:', error);
      throw error;
    }
  }

  start(videoElement: HTMLVideoElement, onResults: (results: DetectionResult[]) => void) {
    if (this.isRunning) {
      console.warn('[SmileDetector] Already running');
      return;
    }
    if (!this.session || !this.faceDetector) {
      throw new Error('[SmileDetector] Not initialized');
    }

    this.video = videoElement;
    this.onResultsCallback = onResults;
    this.isRunning = true;
    this.nextTrackerId = 0;
    this.faceTrackers.clear();
    this.frameBuffer = [];
    this.lastTimestamp = -1;
    // console.log('[SmileDetector] Started');
    requestAnimationFrame(this.runDetectionLoop);
  }

  stop() {
    this.isRunning = false;
    this.faceTrackers.clear();
    // 프레임 버퍼의 모든 텐서 정리 및 버퍼 비우기
    this.frameBuffer.forEach(tensor => tensor?.dispose());
    this.frameBuffer = []; // 확실하게 버퍼를 비웁니다.
    // console.log('[SmileDetector] Stopped');
  }

  dispose() {
    this.stop(); // 루프 중단 및 버퍼 비우기

    if (this.faceDetector) {
      this.faceDetector.close(); // MediaPipe 자원 해제
      this.faceDetector = null;
    }

    if (this.session) {
      // ONNX Runtime 세션은 별도의 dispose가 없으나 
      // 참조를 제거하여 가비지 컬렉션을 돕습니다.
      this.session = null;
    }
    
    // console.log('[SmileDetector] Disposed');
  }

  private runDetectionLoop = async (timestamp: number) => {


    // [수정] 기본 체크 및 비디오 크기 유효성 검사 추가
    if (
      !this.isRunning || 
      !this.video || 
      !this.faceDetector || 
      this.isProcessing ||
      this.video.videoWidth === 0 || // 비디오 가로가 0이면 스킵
      this.video.videoHeight === 0   // 비디오 세로가 0이면 스킵
    ) {
      if (this.isRunning) {
        requestAnimationFrame(this.runDetectionLoop);
      }
      return;
    }

    // 2. MediaPipe 타임스탬프 역전 방지 가드 추가
    if (timestamp <= this.lastTimestamp) {
      requestAnimationFrame(this.runDetectionLoop);
      return;
    }

    try {
      this.isProcessing = true; // [추가] 처리 시작 표시
      this.lastTimestamp = timestamp; // [추가] 마지막 타임스탬프 기록

      // 비디오 요소 자체의 상태도 한 번 더 확인 (안전빵)
      if (this.video.readyState < 2) { // HAVE_CURRENT_DATA 이상이어야 함
        return;
      }

      const detections = this.faceDetector.detectForVideo(this.video, timestamp);
      const results: DetectionResult[] = [];

      // Process each detected face
      for (const detection of detections.detections) {
        let tracker = this.findMatchingTracker(detection);
        if (!tracker) {
          tracker = this.createNewTracker(detection);
        }

        // Preprocess face and add to buffer
        const faceTensor = this.preprocessFace(detection);
        if (faceTensor) {
          // 버퍼 크기 유지: SEQUENCE_LENGTH에 도달하면 가장 오래된 프레임 제거
          if (this.frameBuffer.length >= SEQUENCE_LENGTH) {
            const oldTensor = this.frameBuffer.shift();
            oldTensor?.dispose();
          }
          this.frameBuffer.push(faceTensor);
        }

        // 버퍼가 정확히 SEQUENCE_LENGTH에 도달하면 추론 실행 (처음 도달 후 매 프레임)
        if (this.frameBuffer.length === SEQUENCE_LENGTH) {
          await this.runInference(tracker);
          // 다음 추론을 위해 가장 오래된 프레임 제거 (sliding window)
          const disposeTensor = this.frameBuffer.shift();
          disposeTensor?.dispose();
        }

        // Create result
        const bb = detection.boundingBox!;
        results.push({
          id: tracker.id,
          box: {
            x1: bb.originX,
            y1: bb.originY,
            x2: bb.originX + bb.width,
            y2: bb.originY + bb.height,
          },
          isSmiling: tracker.isConfirmedSmile,
          smileProb: tracker.emaSmile,
          emotion: 'Detecting...',
          status: tracker.isConfirmedSmile ? 'SMILE' : 'NEUTRAL',
        });
      }

      this.cleanupOldTrackers(detections.detections);
      this.onResultsCallback(results);
    } catch (error) {
      console.error('[SmileDetector] Detection error:', error);
    } finally {
      // 3. [추가] 처리가 끝났으므로 다음 프레임을 받을 준비 완료
      this.isProcessing = false; 
      
      if (this.isRunning) {
        requestAnimationFrame(this.runDetectionLoop);
      }
    }
  };

  private findMatchingTracker(detection: any): FaceTracker | undefined {
    let bestMatch: FaceTracker | undefined = undefined;
    let bestDistance = 50;

    const newCenter = {
      x: detection.boundingBox.originX + detection.boundingBox.width / 2,
      y: detection.boundingBox.originY + detection.boundingBox.height / 2,
    };

    for (const tracker of this.faceTrackers.values()) {
      const oldCenter = {
        x: (tracker as any).lastDetection.boundingBox.originX + (tracker as any).lastDetection.boundingBox.width / 2,
        y: (tracker as any).lastDetection.boundingBox.originY + (tracker as any).lastDetection.boundingBox.height / 2,
      };
      const distance = Math.sqrt(
        Math.pow(newCenter.x - oldCenter.x, 2) + Math.pow(newCenter.y - oldCenter.y, 2)
      );

      if (distance < bestDistance) {
        bestDistance = distance;
        bestMatch = tracker;
      }
    }
    return bestMatch;
  }

  private createNewTracker(detection: any): FaceTracker {
    const newId = this.nextTrackerId++;
    const newTracker: FaceTracker = {
      id: newId,
      emaSmile: 0,
      smileStartTime: null,
      isConfirmedSmile: false,
      frameCount: 0,
    };
    (newTracker as any).lastDetection = detection;
    this.faceTrackers.set(newId, newTracker);
    return newTracker;
  }

  private cleanupOldTrackers(currentDetections: any[]) {
    const idsToKeep = new Set<number>();
    for (const detection of currentDetections) {
      const tracker = this.findMatchingTracker(detection);
      if (tracker) idsToKeep.add(tracker.id);
    }

    for (const [id] of this.faceTrackers) {
      if (!idsToKeep.has(id)) {
        this.faceTrackers.delete(id);
      }
    }
  }

  private preprocessFace(detection: any): ort.Tensor | null {
    if (!this.video || !detection.boundingBox) return null; // boundingBox 체크 추가

    const { boundingBox } = detection;
    const h = this.video.videoHeight;
    const w = this.video.videoWidth;

    const padW = boundingBox.width * FACE_PADDING;
    const padH = boundingBox.height * FACE_PADDING;

    const x1 = Math.max(0, boundingBox.originX - padW);
    const y1 = Math.max(0, boundingBox.originY - padH);
    const x2 = Math.min(w, boundingBox.originX + boundingBox.width + padW);
    const y2 = Math.min(h, boundingBox.originY + boundingBox.height + padH);

    const faceWidth = x2 - x1;
    const faceHeight = y2 - y1;

    if (faceWidth <= 0 || faceHeight <= 0) return null;

    const ctx = this.processingCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(this.video, x1, y1, faceWidth, faceHeight, 0, 0, IMAGE_SIZE, IMAGE_SIZE);

    const imageData = ctx.getImageData(0, 0, IMAGE_SIZE, IMAGE_SIZE);
    const { data } = imageData;

    const float32Data = new Float32Array(3 * IMAGE_SIZE * IMAGE_SIZE);
    const mean = [0.485, 0.456, 0.406];
    const std = [0.229, 0.224, 0.225];

    for (let i = 0; i < IMAGE_SIZE * IMAGE_SIZE; i++) {
      const r = data[i * 4 + 0] / 255;
      const g = data[i * 4 + 1] / 255;
      const b = data[i * 4 + 2] / 255;

      float32Data[i] = (r - mean[0]) / std[0];
      float32Data[i + IMAGE_SIZE * IMAGE_SIZE] = (g - mean[1]) / std[1];
      float32Data[i + 2 * IMAGE_SIZE * IMAGE_SIZE] = (b - mean[2]) / std[2];
    }

    return new ort.Tensor('float32', float32Data, [1, 3, IMAGE_SIZE, IMAGE_SIZE]);
  }

  private async runInference(tracker: FaceTracker) {
    if (!this.session || this.frameBuffer.length < SEQUENCE_LENGTH) return;

    try {
      const sequenceTensor = this.stackTensors(this.frameBuffer);
      const feeds = { input: sequenceTensor };
      const results = await this.session.run(feeds);

      const smileProb = (results.smile_prob?.data?.[0] as number) ?? 0.5;

      // Apply EMA
      tracker.emaSmile = EMA_ALPHA * smileProb + (1 - EMA_ALPHA) * tracker.emaSmile;

      // Check smile confirmation
      const currentTime = performance.now() / 1000;
      const isAboveThreshold = tracker.emaSmile > SMILE_THRESHOLD;

      // console.log('[SmileDetector] Inference:', {
      //   trackerId: tracker.id,
      //   smileProb: smileProb.toFixed(4),
      //   emaSmile: tracker.emaSmile.toFixed(4),
      //   isAboveThreshold,
      //   wasConfirmed: tracker.isConfirmedSmile,
      // });

      if (isAboveThreshold) {
        if (tracker.smileStartTime === null) {
          tracker.smileStartTime = currentTime;
          // console.log('[SmileDetector] 웃음 시작 감지 (시간:', currentTime.toFixed(2), ')');
        }
        const elapsedTime = currentTime - (tracker.smileStartTime || 0);
        if (elapsedTime >= SMILE_CONFIRM_DURATION) {
          if (!tracker.isConfirmedSmile) {
            // console.log('[SmileDetector] ✅ 웃음 확정! (경과시간:', elapsedTime.toFixed(3), 's)');
            tracker.isConfirmedSmile = true;
          }
        }
      } else {
        // if (tracker.isConfirmedSmile) {
        //   console.log('[SmileDetector] 웃음 해제 (emaSmile:', tracker.emaSmile.toFixed(4), ')');
        // }
        tracker.smileStartTime = null;
        tracker.isConfirmedSmile = false;
      }
    } catch (error) {
      console.error('[SmileDetector] Inference error:', error);
    }
  }

  private stackTensors(tensors: ort.Tensor[]): ort.Tensor {
    const tensorData = Float32Array.from(
      tensors.flatMap((t) => Array.from(t.data as Float32Array))
    );
    return new ort.Tensor('float32', tensorData, [1, SEQUENCE_LENGTH, 3, IMAGE_SIZE, IMAGE_SIZE]);
  }
}
