import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/axios'
import { mediaDeviceStore } from '../stores/mediaDeviceStore'
import { userStore } from '../stores/userStore'
import { useModalRouter } from '../hooks/useModalRouter'

interface JoinByCodeResponse {
    id: number;
    name: string;
    token: string;
    participants: {
        userId: string;
        nickname: string;
        ready: boolean;
        host: boolean;
        profileImageUrl?: string | null;
        electron?: boolean;
    }[];
}

function Room() {
    const {
        currentCameraId,
        currentMicId,
    } = mediaDeviceStore()

    const {
        accessToken,
        nickname,
    } = userStore()

    const { openModal } = useModalRouter()
    const navigate = useNavigate()
    const [isCreating, setIsCreating] = useState(false)

    // State for Join Room Logic
    const [isEnteringCode, setIsEnteringCode] = useState(false)
    const [roomCode, setRoomCode] = useState('')
    const [isJoining, setIsJoining] = useState(false)

    const handleCreateRoom = async () => {
        if (!currentCameraId || !currentMicId) return
        if (isCreating) return
        setIsCreating(true)
        try {
            const roomName = nickname ? `${nickname}의 방` : '친구 초대 방'
            const createRes = await api.post('/room/create', {
                name: roomName,
                password: '',
                isElectronNeeded: false,
            })
            const created = createRes.data.data as { id: number; name: string; token: string }

            const joinRes = await api.post('/room/join', {
                id: created.id,
                password: '',
            })
            const joined = joinRes.data.data as {
                id: number
                name: string
                token: string
                participants: { userId: string; nickname: string; ready: boolean; host: boolean; profileImageUrl?: string | null }[]
            }

            const codeRes = await api.get(`/room/${created.id}/code`)
            const code = codeRes.data.data.roomCode as string

            navigate(`/room/matching/${joined.id}`, {
                state: {
                    token: joined.token,
                    roomName: joined.name || created.name,
                    participants: joined.participants,
                    roomCode: code,
                },
            })
        } catch (error) {
            console.error('방 생성 실패:', error)
            alert('방을 만들 수 없습니다.')
        } finally {
            setIsCreating(false)
        }
    }

    const handleJoinByCode = async () => {
        if (!roomCode.trim()) return
        if (isJoining) return
        setIsJoining(true)
        try {
            const res = await api.post('/room/join-by-code', { roomCode })
            const payload = res.data?.data as JoinByCodeResponse | undefined

            if (!payload?.id || !payload?.token) {
                throw new Error('방 정보를 불러올 수 없습니다.')
            }

            navigate(`/room/matching/${payload.id}`, {
                state: {
                    token: payload.token,
                    roomName: payload.name,
                    participants: payload.participants,
                    roomCode,
                },
                replace: true,
            })
        } catch (error) {
            console.error('입장 실패:', error)
            alert('입장에 실패했습니다. 코드를 확인해주세요.')
        } finally {
            setIsJoining(false)
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleJoinByCode()
        }
    }

    return (
        <div className="w-full h-full flex flex-col justify-center p-4">
            {accessToken !== null ? (
                <div className={`w-full transition-all duration-300 ease-in-out flex flex-col gap-3 ${isEnteringCode ? 'h-[80%]' : 'h-[70%]'}`}>
                    {/* Create Room Section */}
                    <button
                        onClick={handleCreateRoom}
                        disabled={!currentCameraId || !currentMicId || isCreating}
                        className={`group relative flex-1 flex flex-col items-center justify-center rounded-3xl transition-all duration-300 border border-white/5 overflow-hidden
                        ${currentCameraId && currentMicId
                                ? 'bg-[#2b2b2b] hover:bg-[#383838] hover:scale-[1.02] hover:border-white/20 cursor-pointer'
                                : 'bg-[#1a1a1a] opacity-70 cursor-not-allowed'}`}
                    >
                        <div className={`text-[48px] mb-2 transition-transform duration-300 ${currentCameraId && currentMicId ? 'group-hover:scale-110 group-hover:rotate-3' : 'grayscale'}`}>
                            🏠
                        </div>
                        <h2 className="text-white text-2xl font-bold mb-1">방 만들기</h2>
                        <p className="text-gray-400 text-sm font-medium">
                            {isCreating ? '방을 생성하는 중...' :
                                (!currentCameraId || !currentMicId) ? '카메라/마이크 연결이 필요합니다' : '새로운 게임 방을 개설합니다'}
                        </p>
                    </button>

                    {/* Enter Room Code Section */}
                    {!isEnteringCode ? (
                        <button
                            onClick={() => setIsEnteringCode(true)}
                            disabled={!currentCameraId || !currentMicId}
                            className={`group relative flex-1 flex flex-col items-center justify-center rounded-3xl transition-all duration-300 border border-white/5 overflow-hidden
                            ${currentCameraId && currentMicId
                                    ? 'bg-[#2b2b2b] hover:bg-[#383838] hover:scale-[1.02] hover:border-white/20 cursor-pointer'
                                    : 'bg-[#1a1a1a] opacity-70 cursor-not-allowed'}`}
                        >
                            <div className={`text-[48px] mb-2 transition-transform duration-300 ${currentCameraId && currentMicId ? 'group-hover:scale-110 group-hover:-rotate-3' : 'grayscale'}`}>
                                ⌨️
                            </div>
                            <h2 className="text-white text-2xl font-bold mb-1">방 코드 입력하기</h2>
                            <p className="text-gray-400 text-sm font-medium">
                                {(!currentCameraId || !currentMicId) ? '카메라/마이크 연결이 필요합니다' : '공유받은 코드로 입장합니다'}
                            </p>
                        </button>
                    ) : (
                        <div className="flex-[1.3] flex flex-col items-center justify-center bg-[#2b2b2b] rounded-3xl border border-white/5 p-4 animate-fadeIn overflow-hidden transition-all duration-300">
                            <div className="w-full max-w-sm flex flex-col items-center space-y-3">
                                <span className="text-4xl mb-1">🔑</span>
                                <h3 className="text-xl font-bold text-white">코드 입력</h3>

                                <input
                                    autoFocus
                                    value={roomCode}
                                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                                    onKeyDown={handleKeyDown}
                                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-white text-center text-2xl font-bold tracking-[0.5em] placeholder:text-gray-600 outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all uppercase"
                                    placeholder="AB12CD"
                                    maxLength={6}
                                />

                                <div className="flex gap-2 w-full pt-1">
                                    <button
                                        onClick={() => {
                                            setIsEnteringCode(false)
                                            setRoomCode('')
                                        }}
                                        className="flex-1 py-2 rounded-lg bg-gray-700/50 hover:bg-gray-700 text-gray-300 font-bold transition-colors text-sm"
                                    >
                                        취소
                                    </button>
                                    <button
                                        onClick={handleJoinByCode}
                                        disabled={!roomCode || isJoining}
                                        className={`flex-1 py-2 rounded-lg font-bold transition-all text-sm
                                            ${roomCode && !isJoining
                                                ? 'bg-white text-black hover:bg-gray-100'
                                                : 'bg-gray-600 text-gray-400 cursor-not-allowed'}`}
                                    >
                                        {isJoining ? '입장 중...' : '입장하기'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center h-full space-y-8">
                    <div className="flex flex-col items-center text-center space-y-4">
                        <span className="text-6xl animate-bounce">👋</span>
                        <h1 className="text-white text-5xl font-black tracking-tight">웃지마 게임</h1>
                        <p className="text-gray-400 text-lg">친구들과 함께 즐기는 웃음 참기 챌린지</p>
                    </div>

                    <button
                        onClick={() => openModal('login')}
                        className="group px-10 py-5 bg-white text-black rounded-full font-bold text-xl hover:bg-gray-100 transition-all hover:scale-105 flex items-center justify-center gap-3 shadow-lg hover:shadow-xl"
                    >
                        <span>시작하기</span>
                        <span className="group-hover:translate-x-1 transition-transform">→</span>
                    </button>
                </div>
            )}
        </div>
    )
}

export default Room
