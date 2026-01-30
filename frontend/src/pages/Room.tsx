// Random.tsx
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
        totalWins,
        totalGames,
        totalDraws,
        totalLosses,
        currentWinStreak,
        maxWinStreak,
        recentResults,
    } = userStore()

    // UI용 파생 데이터 계산
    const winningRate = totalGames > 0 ? Math.round((totalWins / totalGames) * 100) : 0
    const winningStreak = currentWinStreak
    const maxWinningStreak = maxWinStreak
    const totalWin = totalWins
    const totalDraw = totalDraws
    const totalLose = totalLosses

    const fiveResult = recentResults.map(res => {
        if (res === 'WIN') return 0
        if (res === 'DRAW') return 1
        return 2 // LOSE
    })

    const { openModal } = useModalRouter()

    return (
        <div className='w-[46vw] aspect-[4/3] flex flex-col justify-between'>
            {accessToken !== null ? (
                <>
                    {/* 상단 영역 */}
                    <div className="space-y-3">
                        {/* 전체 전적 박스 */}
                        <div className="bg-[#2b2b2b] rounded-2xl p-5">
                            {/* 헤더 */}
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2">
                                    <span className="text-lg">🏆</span>
                                    <h2 className="text-white text-base font-bold">전체 전적</h2>
                                </div>
                                <span className="text-gray-400 text-xs">{(totalWin || 0) + (totalDraw || 0) + (totalLose || 0)}전</span>
                            </div>

                            {/* 승률 */}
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

                            {/* 전적 */}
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

                        {/* 연승 정보 */}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-[#2b2b2b] rounded-2xl p-3">
                                <div className="flex items-center gap-1 mb-1">
                                    <span className="text-sm">🔥</span>
                                    <p className="text-gray-400 text-xs">지금까지 최대연승</p>
                                </div>
                                <p className="text-white text-2xl font-bold">{maxWinningStreak}</p>
                            </div>
                            <div className="bg-[#2b2b2b] rounded-2xl p-3">
                                <div className="flex items-center gap-1 mb-1">
                                    <span className="text-sm">🔥</span>
                                    <p className="text-gray-400 text-xs">연속 승리</p>
                                </div>
                                <p className="text-white text-2xl font-bold">{winningStreak}</p>
                            </div>
                        </div>

                        <div className="border-t border-gray-600"></div>

                        {/* 최근 5경기 */}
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

                    {/* 하단 - 시작 버튼 */}
                    <div className="pb-6">
                        <button
                            disabled={!currentCameraId || !currentMicId}
                            className={`w-full py-3 rounded-full font-bold transition-all ${currentCameraId && currentMicId
<<<<<<< HEAD
                                ? 'bg-white text-black hover:bg-gray-100'
                                : 'bg-gray-700 text-gray-400 cursor-not-allowed text-sm'
=======
                                    ? 'bg-white text-black hover:bg-gray-100'
                                    : 'bg-gray-700 text-gray-400 cursor-not-allowed text-sm opacity-70'
>>>>>>> 7021871aadb61bea6689444f3a01e7ac19f9b580
                                }`}
                        >
                            {currentCameraId && currentMicId ? (
                                <span className="flex items-center justify-center gap-2">
                                    ▶ 랜덤배틀 시작하기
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
                    {/* 상단 - 로고 영역 */}
                    <div className="flex flex-col items-center pt-20">
                        <p className="text-gray-400 text-sm mb-4">친구들과 즐기는 웃음배틀</p>
                        <h1 className="text-white text-5xl font-black">웃지마</h1>
                    </div>

                    {/* 하단 - 버튼 */}
                    <div className="pb-6">
                        <button
                            onClick={() => openModal('login')}
                            className="w-full py-3 bg-white text-black rounded-full font-bold hover:bg-gray-100 transition-colors flex items-center justify-center gap-2"
                        >
                            ▶ 랜덤배틀 시작하기
                        </button>
                    </div>
                </>
            )}
        </div>
    )
}

export default Room
