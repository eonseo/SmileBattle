import { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { mediaDeviceStore } from '../stores/mediaDeviceStore'
import { userStore } from '../stores/userStore'
import { useModalRouter } from '../hooks/useModalRouter'

interface LocationState {
    reportSubmitted?: boolean;
    wasReported?: boolean;
}

function Random() {
    const navigate = useNavigate()
    const location = useLocation()
    const locationState = location.state as LocationState | null
    const [showReportNoticeModal, setShowReportNoticeModal] = useState(false)
    const [reportNoticeMessage, setReportNoticeMessage] = useState('')

    const {
        currentCameraId,
        currentMicId,
    } = mediaDeviceStore()

    const {
        accessToken,
        totalGames,
        totalWins,
        totalDraws,
        totalLosses,
        maxWinStreak,
        currentWinStreak,
        recentResults,
        fetchUserData,
    } = userStore()

    const { openModal } = useModalRouter()

    // 신고 관련 state 처리
    useEffect(() => {
        if (locationState?.reportSubmitted) {
            setReportNoticeMessage('신고가 정상적으로 접수되었습니다.')
            setShowReportNoticeModal(true)
            // state 초기화 (뒤로가기 시 다시 표시되지 않도록)
            navigate(location.pathname, { replace: true, state: {} })
        } else if (locationState?.wasReported) {
            setReportNoticeMessage('상대방에 의해 신고되었습니다.')
            setShowReportNoticeModal(true)
            navigate(location.pathname, { replace: true, state: {} })
        }
    }, [locationState, navigate, location.pathname])

    useEffect(() => {
        if (accessToken) {
            fetchUserData().catch((err) => {
                console.error('유저 정보 조회 실패:', err)
            })
        }
    }, [accessToken, fetchUserData])

    const winningRate = totalGames > 0 ? Math.round((totalWins / totalGames) * 100 * 10) / 10 : 0

    const handleStartBattle = () => {
        navigate('/match-load')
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
                                <span className="text-gray-400 text-xs">{totalGames}전</span>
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
                                    <p className="text-white text-xl font-bold">{totalWins}</p>
                                    <p className="text-gray-400 text-xs">승</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-white text-xl font-bold">{totalDraws}</p>
                                    <p className="text-gray-400 text-xs">무</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-white text-xl font-bold">{totalLosses}</p>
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
                                <p className="text-white text-2xl font-bold">{maxWinStreak}</p>
                            </div>
                            <div className="bg-[#2b2b2b] rounded-2xl p-3">
                                <div className="flex items-center gap-1 mb-1">
                                    <span className="text-sm">🔥</span>
                                    <p className="text-gray-400 text-xs">현재 연승</p>
                                </div>
                                <p className="text-white text-2xl font-bold">{currentWinStreak}</p>
                            </div>
                        </div>

                        <div className="border-t border-gray-600"></div>

                        <div className="rounded-2xl p-3">
                            <p className="text-white text-xs mb-2">최근 5경기</p>
                            {recentResults.length > 0 ? (
                                <div className="flex gap-2">
                                    {recentResults.slice(0, 5).map((res, index) => (
                                        <div
                                            key={index}
                                            className={`flex-1 text-center py-1.5 rounded-lg text-sm font-bold ${
                                                res === 'W' ? 'bg-gray-700 text-white' :
                                                res === 'D' ? 'bg-gray-800 text-white' :
                                                res === 'L' ? 'bg-gray-800 text-gray-500' : ''
                                            }`}
                                        >
                                            {res}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-4 text-gray-500 text-sm">
                                    최근 기록이 없습니다
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="pb-6">
                        <button
                            onClick={handleStartBattle}
                            disabled={!currentCameraId || !currentMicId}
                            className={`w-full py-[clamp(7.5px,1.2vw,18px)] rounded-full font-bold text-[clamp(12px,1.1vw,16px)] transition-all ${currentCameraId && currentMicId
                                    ? 'bg-white text-black hover:bg-gray-100'
                                    : 'bg-gray-700 text-gray-400 cursor-not-allowed opacity-70'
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
                    <div className="flex flex-col items-center pt-20">
                        <p className="text-gray-400 text-[clamp(12px,1.1vw,16px)] mb-4">랜덤으로 즐기는 웃음배틀</p>
                        <h1 className="text-white text-[clamp(28px,3.5vw,56px)] font-black">웃지마 게임</h1>
                    </div>

                    <div className="pb-6">
                        <button
                            onClick={() => openModal('login')}
                            className="w-full py-[clamp(7.5px,1.2vw,18px)] bg-white text-black rounded-full font-bold text-[clamp(12px,1.1vw,16px)] hover:bg-gray-100 transition-colors flex items-center justify-center gap-2"
                        >
                            ▶ 랜덤배틀 시작하기
                        </button>
                    </div>
                </>
            )}

            {/* 신고 알림 모달 */}
            {showReportNoticeModal && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[1000]">
                    <div className="bg-[#1a1a1a] p-8 rounded-3xl max-w-sm w-full mx-4 relative">
                        <button
                            onClick={() => setShowReportNoticeModal(false)}
                            className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
                        >
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M18 6L6 18M6 6l12 12"></path>
                            </svg>
                        </button>
                        <div className="text-center pt-4">
                            <div className="text-4xl mb-4">
                                {reportNoticeMessage.includes('접수') ? '✅' : '⚠️'}
                            </div>
                            <div className="text-xl font-bold text-white mb-2">
                                알림
                            </div>
                            <div className="text-gray-300">
                                {reportNoticeMessage}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Random
