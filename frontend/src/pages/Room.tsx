import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/axios'
import { mediaDeviceStore } from '../stores/mediaDeviceStore'
import { userStore } from '../stores/userStore'
import { useModalRouter } from '../hooks/useModalRouter'

function Room() {
    const {
        currentCameraId,
        currentMicId,
    } = mediaDeviceStore()

    const {
        accessToken,
        nickname,
        totalWins,
        totalGames,
        totalDraws,
        totalLosses,
        currentWinStreak,
        maxWinStreak,
        recentResults,
    } = userStore()

    const winningRate = totalGames > 0 ? Math.round((totalWins / totalGames) * 100) : 0
    const winningStreak = currentWinStreak
    const maxWinningStreak = maxWinStreak
    const totalWin = totalWins
    const totalDraw = totalDraws
    const totalLose = totalLosses

    const fiveResult = recentResults.map(res => {
        if (res === 'WIN') return 0
        if (res === 'DRAW') return 1
        return 2
    })

    const { openModal } = useModalRouter()
    const navigate = useNavigate()
    const [isCreating, setIsCreating] = useState(false)

    const handleCreateRoom = async () => {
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
            const roomCode = codeRes.data.data.roomCode as string

            navigate(`/room/matching/${joined.id}`, {
                state: {
                    token: joined.token,
                    roomName: joined.name || created.name,
                    participants: joined.participants,
                    roomCode,
                },
            })
        } catch (error) {
            console.error('방 생성 실패:', error)
            alert('방을 만들 수 없습니다.')
        } finally {
            setIsCreating(false)
        }
    }

    return (
        <div className="w-full min-h-[520px] h-full flex flex-col justify-between">
            {accessToken !== null ? (
                <>
                    <div className="space-y-3">
                        <div className="bg-[#2b2b2b] rounded-2xl p-5">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2">
                                    <span className="text-lg">🏆</span>
                                    <h2 className="text-white text-base font-bold">나의 전적</h2>
                                </div>
                                <span className="text-gray-400 text-xs">{(totalWin || 0) + (totalDraw || 0) + (totalLose || 0)}전</span>
                            </div>

                            <div className="mb-4">
                                <div className="flex items-end justify-between mb-1">
                                    <p className="text-gray-400 text-xs">승률</p>
                                    <p className="text-white text-3xl font-bold">{winningRate}%</p>
                                </div>
                                <div className="w-full bg-gray-700 rounded-full h-1.5">
                                    <div
                                        className="bg-white rounded-full h-1.5"
                                        style={{ width: `${winningRate}%` }}
                                    ></div>
                                </div>
                            </div>

                            <div className="flex justify-around">
                                <div className="text-center">
                                    <p className="text-white text-xl font-bold">{totalWin}</p>
                                    <p className="text-gray-400 text-xs">승</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-white text-xl font-bold">{totalDraw}</p>
                                    <p className="text-gray-400 text-xs">무</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-white text-xl font-bold">{totalLose}</p>
                                    <p className="text-gray-400 text-xs">패</p>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-[#2b2b2b] rounded-2xl p-3">
                                <div className="flex items-center gap-1 mb-1">
                                    <span className="text-sm">🔥</span>
                                    <p className="text-gray-400 text-xs">최고 연승</p>
                                </div>
                                <p className="text-white text-2xl font-bold">{maxWinningStreak}</p>
                            </div>
                            <div className="bg-[#2b2b2b] rounded-2xl p-3">
                                <div className="flex items-center gap-1 mb-1">
                                    <span className="text-sm">🔥</span>
                                    <p className="text-gray-400 text-xs">현재 연승</p>
                                </div>
                                <p className="text-white text-2xl font-bold">{winningStreak}</p>
                            </div>
                        </div>

                        <div className="border-t border-gray-600"></div>

                        <div className="rounded-2xl p-3">
                            <p className="text-white text-xs mb-2">최근 5경기</p>
                            <div className="flex gap-2">
                                {fiveResult?.map((res, index) => (
                                    <div
                                        key={index}
                                        className={`flex-1 text-center py-1.5 rounded-lg text-sm font-bold ${res === 0 ? 'bg-gray-700 text-white' :
                                            res === 1 ? 'bg-gray-800 text-white' :
                                                res === 2 ? 'bg-gray-800 text-gray-500' : ''
                                            }`}
                                    >
                                        {res === 0 && 'W'}
                                        {res === 1 && 'D'}
                                        {res === 2 && 'L'}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="pb-6">
                        <button
                            disabled={!currentCameraId || !currentMicId}
                            className={`w-full py-[clamp(7.5px,1.2vw,18px)] rounded-full font-bold text-[clamp(12px,1.1vw,16px)] transition-all ${currentCameraId && currentMicId
                                ? 'bg-white text-black hover:bg-gray-100'
                                : 'bg-gray-700 text-gray-400 cursor-not-allowed opacity-70'
                                }`}
                            onClick={handleCreateRoom}
                        >
                            {currentCameraId && currentMicId ? (
                                <span className="flex items-center justify-center gap-2">
                                    {isCreating ? '방 만드는 중...' : '방만들기'}
                                </span>
                            ) : (
                                `${!currentCameraId && !currentMicId ? '카메라, 마이크 테스트가 필요합니다' :
                                    !currentCameraId ? '카메라 테스트가 필요합니다' :
                                        '마이크 테스트가 필요합니다'}`
                            )}
                        </button>
                    </div>
                </>
            ) : (
                <>
                    <div className="flex flex-col items-center pt-20">
                        <p className="text-gray-400 text-[clamp(12px,1.1vw,16px)] mb-4">친구들과 즐기는 웃음배틀</p>
                        <h1 className="text-white text-[clamp(28px,3.5vw,56px)] font-black">웃지마 게임</h1>
                    </div>

                    <div className="pb-6">
                        <button
                            onClick={() => openModal('login')}
                            className="w-full py-[clamp(7.5px,1.2vw,18px)] bg-white text-black rounded-full font-bold text-[clamp(12px,1.1vw,16px)] hover:bg-gray-100 transition-colors flex items-center justify-center gap-2"
                        >
                            ▶ 방만들기
                        </button>
                    </div>
                </>
            )}
        </div>
    )
}

export default Room
