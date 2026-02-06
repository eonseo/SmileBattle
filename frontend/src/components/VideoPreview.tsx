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
    } = mediaDeviceStore()

    const { accessToken } = userStore()
    const { openModal } = useModalRouter()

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
            <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover rounded-lg scale-x-[-1]"
            />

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
