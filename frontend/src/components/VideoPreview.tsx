import { useEffect, useRef, useState } from "react";
import { mediaDeviceStore } from "../stores/mediaDeviceStore";

interface videoPreviewProps {
    className?: string
    showControls?: boolean
}

function VideoPreview({
    className = 'w-[46vw] aspect-[4/3]',
    showControls = true
}: videoPreviewProps) {
    const videoRef = useRef<HTMLVideoElement | null>(null)
    const canvasRef = useRef<HTMLCanvasElement | null>(null)
    const audioContextRef = useRef<AudioContext | null>(null)
    const analyserRef = useRef<AnalyserNode | null>(null)
    const animationIdRef = useRef<number | null>(null)

    const [showCameraList, setShowCameraList] = useState(false)
    const [showMicList, setShowMicList] = useState(false)
    const [showMicVisualizer, setShowMicVisualizer] = useState(false)
    const [previewMicId, setPreviewMicId] = useState<string | null>(null) // 미리보기 중인 마이크 ID

    const {
        cameras,
        cameraStream,
        loadCameras,
        startCamera,
        mics,
        loadMics,
        startMic,
        stopMic,
        setMicId,
        micStream,
    } = mediaDeviceStore()


    useEffect(() => {
        if (videoRef.current && cameraStream) {
            videoRef.current.srcObject = cameraStream
        }
    }, [cameraStream])

    // 마이크 시각화
    useEffect(() => {
        if (micStream && showMicVisualizer && canvasRef.current) {
            // AudioContext 생성
            if (!audioContextRef.current) {
                audioContextRef.current = new AudioContext()
            }
            
            const audioContext = audioContextRef.current
            const analyser = audioContext.createAnalyser()
            analyser.fftSize = 2048
            
            const source = audioContext.createMediaStreamSource(micStream)
            source.connect(analyser)
            
            analyserRef.current = analyser
            
            // 시각화 시작
            visualize()
        } else {
            // 시각화 중지
            if (animationIdRef.current) {
                cancelAnimationFrame(animationIdRef.current)
                animationIdRef.current = null
            }
        }

        return () => {
            if (animationIdRef.current) {
                cancelAnimationFrame(animationIdRef.current)
            }
        }
    }, [micStream, showMicVisualizer])

    const visualize = () => {
        if (!analyserRef.current || !canvasRef.current) return

        const canvas = canvasRef.current
        const canvasCtx = canvas.getContext('2d')
        if (!canvasCtx) return

        const analyser = analyserRef.current
        const bufferLength = analyser.frequencyBinCount
        const dataArray = new Uint8Array(bufferLength)

        const draw = () => {
            animationIdRef.current = requestAnimationFrame(draw)

            analyser.getByteTimeDomainData(dataArray)

            canvasCtx.fillStyle = 'rgb(0, 0, 0)'
            canvasCtx.fillRect(0, 0, canvas.width, canvas.height)

            canvasCtx.lineWidth = 2
            canvasCtx.strokeStyle = 'rgb(16, 185, 129)' // emerald-500
            canvasCtx.beginPath()

            const sliceWidth = canvas.width / bufferLength
            let x = 0

            for (let i = 0; i < bufferLength; i++) {
                const v = dataArray[i] / 128.0
                const y = (v * canvas.height) / 2

                if (i === 0) {
                    canvasCtx.moveTo(x, y)
                } else {
                    canvasCtx.lineTo(x, y)
                }

                x += sliceWidth
            }

            canvasCtx.lineTo(canvas.width, canvas.height / 2)
            canvasCtx.stroke()
        }

        draw()
    }

    // 마이크 미리보기 시작
    const handleMicPreview = (deviceId: string) => {
        setPreviewMicId(deviceId)
        setShowMicList(false)
        startMic(deviceId)
        setShowMicVisualizer(true)
    }

    // 마이크 선택 확정
    const handleMicConfirm = () => {
        // previewMicId가 이미 startMic으로 설정되어 있으므로
        // 추가 작업이 필요하다면 여기서 처리
        if (previewMicId) {
          setMicId(previewMicId)
        }
        setPreviewMicId(null)
        setShowMicVisualizer(false)
    }

    // 마이크 선택 취소
    const handleMicCancel = () => {
        // 마이크 스트림 중지
        if (stopMic) {
            stopMic()
        }
        setPreviewMicId(null)
        setShowMicVisualizer(false)
    }

    return (
        <div className={`relative bg-white rounded-lg flex items-center justify-center ${className}`}>
      {/* 비디오 화면 */}
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="w-full h-full object-cover rounded-lg scale-x-[-1]" 
      />
      
      {/* 마이크 시각화 오버레이 */}
      {showMicVisualizer && (
        <div className="absolute inset-0 bg-black/50 rounded-lg flex flex-col items-center justify-center p-4">
          <div className="bg-black rounded-lg p-4 w-full max-w-md">
            <h3 className="text-white text-center mb-2">마이크 테스트</h3>
            <canvas
              ref={canvasRef}
              width={400}
              height={100}
              className="w-full rounded bg-black"
            />
            <p className="text-white text-sm text-center mt-2">
              말을 해보세요. 파형이 움직이면 마이크가 정상 작동 중입니다.
            </p>
            <div className="flex gap-2 mt-3">
              <button
                className="flex-1 bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
                onClick={handleMicCancel}
              >
                취소
              </button>
              <button
                className="flex-1 bg-[#00d9a3] text-white px-4 py-2 rounded hover:bg-[#00c090]"
                onClick={handleMicConfirm}
              >
                선택
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* 컨트롤 버튼 */}
      {showControls && (
        <div className="absolute bottom-3 left-3 text-amber-50">
          <button
            className='bg-emerald-400 rounded p-1 mr-2'
            onClick={() => {
              setShowCameraList(!showCameraList)
              setShowMicList(false)
              loadCameras()
            }}
          >
            카메라 테스트
          </button>
          <button
            className='bg-emerald-400 rounded p-1'
            onClick={() => {
              setShowCameraList(false)
              setShowMicList(!showMicList)
              loadMics()
            }}
          >
            마이크 테스트
          </button>
        </div>
      )}
      
      {/* 카메라 목록 */}
      {showCameraList && (
        <div className='absolute bottom-12 left-3 bg-black/80 text-white rounded p-2 w-60'>
          {cameras.length === 0 && <p>카메라 없음</p>}
          {cameras.map((camera, index) => (
            <button
              key={camera.deviceId}
              className='block bg-gray-200 text-black px-2 py-1 rounded mb-1 w-full text-left hover:bg-gray-300'
              onClick={() => {
                startCamera(camera.deviceId)
                setShowCameraList(false)
              }}
            >
              {camera.label || `카메라 ${index + 1}`}
            </button>
          ))}
        </div>
      )}
      
      {/* 마이크 목록 */}
      {showMicList && (
        <div className='absolute bottom-12 left-3 bg-black/80 text-white rounded p-2 w-60'>
          {mics.length === 0 && <p>마이크 없음</p>}
          {mics.map((mic, index) => (
            <button
              key={mic.deviceId}
              className='block bg-gray-200 text-black px-2 py-1 rounded mb-1 w-full text-left hover:bg-gray-300'
              onClick={() => handleMicPreview(mic.deviceId)}
            >
              {mic.label || `마이크 ${index + 1}`}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default VideoPreview