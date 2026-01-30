// VideoPreview.tsx (간소화된 버전)
import { useEffect, useRef, useState } from "react"
import { mediaDeviceStore } from "../stores/mediaDeviceStore"
import MicVisualizerOverlay from "./MicVisualizerOverlay"

interface videoPreviewProps {
    className?: string
    showControls?: boolean
}

function VideoPreview({
    className = 'w-[46vw] aspect-[4/3]',
    showControls = true
}: videoPreviewProps) {
    const videoRef = useRef<HTMLVideoElement | null>(null)

    const [showCameraList, setShowCameraList] = useState(false)
    const [showMicList, setShowMicList] = useState(false)
    const [showMicVisualizer, setShowMicVisualizer] = useState(false)
    const [previewMicId, setPreviewMicId] = useState<string | null>(null)

    const {
        cameras,
        cameraStream,
        currentCameraId,
        loadCameras,
        startCamera,
        mics,
        currentMicId,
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
        <div className={`relative bg-white rounded-lg flex items-center justify-center ${className}`}>
            {/* 비디오 화면 */}
            <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover rounded-lg scale-x-[-1]"
            />

            {/* 마이크 시각화 오버레이 - 분리된 컴포넌트 */}
            {showMicVisualizer && (
                <MicVisualizerOverlay
                    micStream={micStream}
                    onConfirm={handleMicConfirm}
                    onCancel={handleMicCancel}
                />
            )}

            {/* 컨트롤 버튼 */}
            {showControls && (
                <div className="absolute bottom-3 left-3 text-amber-50">
                    <button
                        className={`rounded-full px-2 py-1 text-[10px] mr-2 sm:px-2.5 sm:py-1.5 sm:text-[11px] ${cameraStream ? 'bg-[#00FF88] text-black' : 'bg-gray-600 text-gray-300'}`}
                        onClick={() => {
                            setShowCameraList(!showCameraList)
                            setShowMicList(false)
                            loadCameras()
                        }}
                    >
                        카메라 테스트
                    </button>
                    <button
                        className={`rounded-full px-2 py-1 text-[10px] sm:px-2.5 sm:py-1.5 sm:text-[11px] ${micStream ? 'bg-[#00FF88] text-black' : 'bg-gray-600 text-gray-300'}`}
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
