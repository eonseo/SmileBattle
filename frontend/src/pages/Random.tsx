import { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { mediaDeviceStore } from '../stores/mediaDeviceStore'
import { userStore } from '../stores/userStore'
import { useModalRouter } from '../hooks/useModalRouter'
import BannerCarousel from '../components/BannerCarousel'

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
        <div className="w-full h-full flex flex-col">
            {accessToken !== null ? (
                <>
                    <div className="flex-1 space-y-3">
                        {/* 프로모션 배너 캐러셀 */}
                        <BannerCarousel />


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
                                <div className="grid grid-cols-5 gap-2">
                                    {recentResults.slice(0, 5).map((res, index) => (
                                        <div
                                            key={index}
                                            className={`flex items-center justify-center py-3 rounded-lg text-sm font-bold ${res === 'W' ? 'bg-gray-700 text-white' :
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

                    {/* 버튼 - 하단에 고정, 큰 간격 */}
                    <div className="mt-auto pt-10">
                        <button
                            onClick={handleStartBattle}
                            disabled={!currentCameraId || !currentMicId}
                            className={`w-full py-4 md:py-[clamp(7.5px,1.2vw,18px)] rounded-full font-bold text-[clamp(12px,1.1vw,16px)] transition-all ${currentCameraId && currentMicId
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
                    <style>
                        {`
                        @keyframes float {
                            0% { transform: translateY(0px) rotate(0deg); opacity: 0.6; }
                            50% { transform: translateY(-20px) rotate(10deg); opacity: 0.8; }
                            100% { transform: translateY(0px) rotate(0deg); opacity: 0.6; }
                        }
                        .animate-float-slow { animation: float 6s ease-in-out infinite; }
                        .animate-float-medium { animation: float 5s ease-in-out infinite 1s; }
                        .animate-float-fast { animation: float 4s ease-in-out infinite 2s; }
                        `}
                    </style>
                    <div className="relative flex flex-col h-full bg-[#1a1a1a] rounded-3xl overflow-hidden p-8 shadow-2xl ring-1 ring-white/10">
                        {/* Background Deco */}
                        <div className="absolute top-10 left-10 text-6xl opacity-20 animate-float-slow pointer-events-none">😂</div>
                        <div className="absolute top-20 right-10 text-5xl opacity-20 animate-float-fast pointer-events-none">🤐</div>
                        <div className="absolute bottom-20 left-1/4 text-4xl opacity-20 animate-float-medium pointer-events-none">🤣</div>

                        {/* Main Content */}
                        <div className="relative z-10 flex flex-col items-center flex-grow pt-10 text-center">
                            <h1 className="mb-2 text-5xl font-black" style={{ color: '#00ff88' }}>
                                웃지마 게임
                            </h1>
                            <p className="text-gray-400 text-lg mb-12 font-medium">
                                랜덤으로 만난 상대와 펼치는 <br />
                                <span className="text-white">숨막히는 웃음 참기 배틀</span>
                            </p>

                            {/* Instruction Cards */}
                            <div className="grid grid-cols-3 gap-3 w-full mb-8">
                                <div className="bg-white/5 backdrop-blur-sm p-4 rounded-2xl border border-white/5 hover:bg-white/10 transition-colors">
                                    <div className="text-2xl mb-2">⚡</div>
                                    <div className="text-white font-bold text-sm mb-1">빠른 매칭</div>
                                    <div className="text-gray-500 text-xs break-keep">버튼 하나로<br />즉시 시작</div>
                                </div>
                                <div className="bg-white/5 backdrop-blur-sm p-4 rounded-2xl border border-white/5 hover:bg-white/10 transition-colors">
                                    <div className="text-2xl mb-2">😶</div>
                                    <div className="text-white font-bold text-sm mb-1">포커 페이스</div>
                                    <div className="text-gray-500 text-xs break-keep">웃음을 참아야<br />승리합니다</div>
                                </div>
                                <div className="bg-white/5 backdrop-blur-sm p-4 rounded-2xl border border-white/5 hover:bg-white/10 transition-colors">
                                    <div className="text-2xl mb-2">👑</div>
                                    <div className="text-white font-bold text-sm mb-1">랭킹 도전</div>
                                    <div className="text-gray-500 text-xs break-keep">연승을 쌓아<br />최강자 도전</div>
                                </div>
                            </div>
                        </div>

                        {/* CTA Button */}
                        <div className="relative z-10 pt-4">
                            <button
                                onClick={() => openModal('login')}
                                className="group w-full py-4 text-base font-bold text-black transition-all duration-300 transform rounded-2xl hover:scale-[1.02] hover:shadow-[0_0_20px_rgba(0,255,136,0.4)] flex items-center justify-center gap-2 active:scale-95"
                                style={{ background: 'linear-gradient(to right, #00ff88, #00cc6a)' }}
                            >
                                <span>▶ 랜덤배틀 시작하기</span>
                            </button>
                            <p className="mt-4 text-[11px] text-center text-gray-600">
                                ※ 카메라와 마이크 권한이 필요합니다
                            </p>
                        </div>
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
