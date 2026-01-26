import { mediaDeviceStore } from '../stores/mediaDeviceStore'
import { userStore } from '../stores/userStore'
import { useModalRouter } from '../hooks/useModalRouter'

function Random() {

    const {
        currentCameraId,
        currentMicId,
    } = mediaDeviceStore()

    const {
        accessToken,
        winningRate,
        totalWin,
        totalDraw,
        totalLose,
        maxWinningStreak,
        winningStreak,
        fiveResult,
    } = userStore()

    const { modal, openModal, closeModal } = useModalRouter()

    return (
        <div className='bg-white w-[480px] h-[360px] rounded-lg p-4 flex flex-col justify-between'>
            {accessToken !== null ? (
                <>
                    {/* 승률 정보 */}
                    <div>
                        <div className='text-center mb-4'>
                            <p className='text-2xl font-bold'>{winningRate}%</p>
                            <p className='text-sm text-gray-600'>승률</p>
                        </div>

                        {/* 전적 */}
                        <div className='flex justify-around mb-4'>
                            <div className='text-center'>
                                <p className='text-lg font-semibold'>{totalWin}</p>
                                <p className='text-xs'>승</p>
                            </div>
                            <div className='text-center'>
                                <p className='text-lg font-semibold'>{totalDraw}</p>
                                <p className='text-xs'>무</p>
                            </div>
                            <div className='text-center'>
                                <p className='text-lg font-semibold'>{totalLose}</p>
                                <p className='text-xs'>패</p>
                            </div>
                        </div>
                    </div>

                    {/* 연승 정보 */}
                    <div className='flex justify-around mb-4'>
                        <div className='w-full text-center'>
                            <p className='text-sm text-gray-600'>최다 연승</p>
                            <p className='text-xl font-bold'>{maxWinningStreak}</p>
                        </div>
                        <div className='w-full text-center'>
                            <p className='text-sm text-gray-600'>연속 승리</p>
                            <p className='text-xl font-bold'>{winningStreak}</p>
                        </div>
                    </div>

                    {/* 최근 5경기 결과 */}
                    <div className='flex gap-2 mb-4'>
                        {fiveResult?.map((res, index) => (
                            <div
                                key={index}
                                className={`
                  w-full text-center py-2 rounded font-bold
                  ${res === 0 ? 'bg-green-500 text-white' : ''}
                  ${res === 1 ? 'bg-gray-400 text-white' : ''}
                  ${res === 2 ? 'bg-red-500 text-white' : ''}
                `}
                            >
                                {res === 0 && 'W'}
                                {res === 1 && 'D'}
                                {res === 2 && 'L'}
                            </div>
                        ))}
                    </div>

                    {/* 시작 버튼 */}
                    <div className='flex justify-center'>
                        {currentCameraId && currentMicId ? (
                            <button className='bg-emerald-400 hover:bg-emerald-500 rounded px-6 py-3 text-white font-semibold w-full'>
                                랜덤 배틀 시작하기
                            </button>
                        ) : (
                            <button
                                disabled
                                className='bg-gray-400 rounded px-6 py-3 text-white cursor-not-allowed w-full'
                            >
                                {!currentCameraId && !currentMicId && '카메라, 마이크 테스트가 필요합니다.'}
                                {currentCameraId && !currentMicId && '마이크 테스트가 필요합니다.'}
                                {!currentCameraId && currentMicId && '카메라 테스트가 필요합니다.'}
                            </button>
                        )}
                    </div>
                </>
            ) : (
                <div className='flex items-center justify-center h-full'>
                    <button
                        className='bg-emerald-400 hover:bg-emerald-500 rounded px-6 py-3 text-white font-semibold'
                        onClick={() => openModal('login')}
                    >
                        랜덤 배틀 시작하기
                    </button>
                </div>
            )}
        </div>
    )
}


export default Random