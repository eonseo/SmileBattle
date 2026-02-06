import { useEffect, useRef, useState } from "react"
import { mediaDeviceStore } from "../stores/mediaDeviceStore"
import { userStore } from "../stores/userStore"
import { useModalRouter } from "../hooks/useModalRouter"
import MicVisualizerOverlay from "./MicVisualizerOverlay"

interface VideoPreviewProps {
    className?: string
    showControls?: boolean
}

function VideoPreview({
    className = 'w-[46vw] aspect-[4/3]',
    showControls = true
}: VideoPreviewProps) {
    const videoRef = useRef<HTMLVideoElement | null>(null)

    const [showCameraList, setShowCameraList] = useState(false)
    const [showMicList, setShowMicList] = useState(false)
    const [showMicVisualizer, setShowMicVisualizer] = useState(false)
    const [previewMicId, setPreviewMicId] = useState<string | null>(null)

    const {
        cameras,
        cameraStream,
        currentCameraId,
        cameraError,
        loadCameras,
        startCamera,
        mics,
        currentMicId,
        micError,
        loadMics,
        startMic,
        stopMic,
        setMicId,
        micStream,
        initializeFromStorage,
    } = mediaDeviceStore()

    const { accessToken } = userStore()
    const { openModal } = useModalRouter()

    // 컴포넌트 마운트 시 저장된 장치로 자동 연결
    useEffect(() => {
        initializeFromStorage()
    }, [])

    useEffect(() => {
        if (videoRef.current && cameraStream) {
            videoRef.current.srcObject = cameraStream
        }
    }, [cameraStream])

    const handleMicPreview = (deviceId: string) => {
        setPreviewMicId(deviceId)
        setShowMicList(false)
        startMic(deviceId)
        setShowMicVisualizer(true)
    }

    const handleMicConfirm = () => {
        if (previewMicId) {
            setMicId(previewMicId)
        }
        setPreviewMicId(null)
        setShowMicVisualizer(false)
    }

    const handleMicCancel = () => {
        stopMic()
        setPreviewMicId(null)
        setShowMicVisualizer(false)
    }

    return (
        <div className={`relative bg-[#3a3a3a] rounded-lg flex items-center justify-center ${className}`}>
            {cameraStream ? (
                <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-cover rounded-lg scale-x-[-1]"
                />
            ) : (
                <div className="flex flex-col items-center justify-center text-gray-500">
                    <svg className="w-16 h-16 mb-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3l18 18" />
                    </svg>
                    <p
                        key={`${!currentCameraId}-${!currentMicId}`}
                        className="text-sm transition-opacity duration-300 animate-fadeIn"
                    >
                        {!currentCameraId && !currentMicId && '카메라 및 마이크가 연결되지 않았습니다'}
                        {!currentCameraId && currentMicId && '카메라가 연결되지 않았습니다'}
                        {currentCameraId && !currentMicId && '마이크가 연결되지 않았습니다'}
                    </p>
                    <p className="text-xs mt-1 text-gray-600">테스트를 진행해주세요</p>
                </div>
            )}

            {showMicVisualizer && (
                <MicVisualizerOverlay
                    micStream={micStream}
                    onConfirm={handleMicConfirm}
                    onCancel={handleMicCancel}
                />
            )}

            {showControls && (
                <div className="absolute bottom-3 left-3 text-amber-50">
                    <button
                        className={`rounded-full px-[clamp(16px,2.3vw,32px)] py-[clamp(6px,1vw,16px)] text-[clamp(14px,1.4vw,20px)] mr-2 ${cameraStream ? 'bg-[#00FF88] text-black' : 'bg-gray-600 text-gray-300'}`}
                        onClick={() => {
                            if (!accessToken) {
                                openModal('login')
                                return
                            }
                            setShowCameraList(!showCameraList)
                            setShowMicList(false)
                            loadCameras()
                        }}
                    >
                        카메라 테스트
                    </button>
                    <button
                        className={`rounded-full px-[clamp(16px,2.3vw,32px)] py-[clamp(6px,1vw,16px)] text-[clamp(14px,1.4vw,20px)] ${micStream ? 'bg-[#00FF88] text-black' : 'bg-gray-600 text-gray-300'}`}
                        onClick={() => {
                            if (!accessToken) {
                                openModal('login')
                                return
                            }
                            setShowCameraList(false)
                            setShowMicList(!showMicList)
                            loadMics()
                        }}
                    >
                        마이크 테스트
                    </button>
                </div>
            )}

            {showCameraList && (
                <div className='absolute bottom-12 left-3 bg-black/80 text-white rounded p-2 w-60'>
                    {cameraError && <p className="text-xs text-red-300">{cameraError}</p>}
                    {!cameraError && cameras.length === 0 && <p>카메라 없음</p>}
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

            {showMicList && (
                <div className='absolute bottom-12 left-3 bg-black/80 text-white rounded p-2 w-60'>
                    {micError && <p className="text-xs text-red-300">{micError}</p>}
                    {!micError && mics.length === 0 && <p>마이크 없음</p>}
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
