import React, { useState, useEffect } from 'react';

type ResultType = 'victory' | 'defeat' | 'opponent-defeat' | 'draw';
type OvertimeState = 'none' | 'waiting' | 'confirmed' | 'starting';

export default function BattleResult() {
  const [result, setResult] = useState<ResultType>('victory');
  const [showVictoryMessage, setShowVictoryMessage] = useState(false);
  const [showDrawMessage, setShowDrawMessage] = useState(false);
  const [showGameEnd, setShowGameEnd] = useState(false);
  const [overtimeState, setOvertimeState] = useState<OvertimeState>('none');
  const [animationKey, setAnimationKey] = useState(0);

  useEffect(() => {
    // 결과가 변경되면 모든 메시지를 초기화하고 애니메이션 키를 업데이트
    setShowVictoryMessage(false);
    setShowDrawMessage(false);
    setShowGameEnd(false);
    setOvertimeState('none');
    setAnimationKey(prev => prev + 1);
    
    const timer = setTimeout(() => {
      if (result === 'draw') {
        setShowDrawMessage(true);
      } else {
        setShowVictoryMessage(true);
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [result]);

  useEffect(() => {
    // 연장전 확정 후 3초 뒤에 시작 화면으로 전환
    if (overtimeState === 'confirmed') {
      const timer = setTimeout(() => {
        setOvertimeState('starting');
      }, 3000);
      return () => clearTimeout(timer);
    }
    
    // 연장전 시작 화면 후 3초 뒤에 실제 게임으로 전환
    if (overtimeState === 'starting') {
      const timer = setTimeout(() => {
        // 실제로는 게임 화면으로 전환
        console.log('연장전 게임 시작');
        window.location.reload();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [overtimeState]);

  const handleGoBack = () => {
    // 새로고침하여 초기 상태로 돌아감
    window.location.reload();
  };

  const handleStartOvertime = () => {
    // 연장전 시작 로직 - 양쪽 플레이어가 동의했다고 가정
    setOvertimeState('confirmed');
  };

  const handleEndGame = () => {
    setShowGameEnd(true);
  };

  const getWinnerName = () => {
    if (result === 'victory') return '플레이어1';
    if (result === 'opponent-defeat') return '플레이어1';
    return '플레이어2';
  };

  const getWinnerBorder = () => {
    if (result === 'victory' || result === 'opponent-defeat') {
      return 'border-green-500';
    }
    return 'border-gray-500';
  };

  return (
    <div className="min-h-screen bg-black flex flex-col">
      <style>{`
        @keyframes prisonDrop {
          0% {
            transform: translateY(-100%);
            opacity: 0;
          }
          10% {
            opacity: 1;
          }
          50% {
            transform: translateY(0);
          }
          60% {
            transform: translateY(-5%);
          }
          70% {
            transform: translateY(0);
          }
          80% {
            transform: translateY(-2%);
          }
          100% {
            transform: translateY(0);
          }
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        .prison-bars-animate {
          animation: prisonDrop 1.2s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }

        .fade-in {
          animation: fadeIn 0.5s ease-in forwards;
        }
      `}</style>

      {/* Battle Area */}
      <div className="flex-1 flex items-center justify-center gap-8 px-8 relative">
        {/* Victory Message Overlay */}
        {showVictoryMessage && !showDrawMessage && overtimeState === 'none' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-10 fade-in">
            <div className="text-center mb-8">
              <h1 className="text-white text-5xl mb-4">
                <span className="font-bold">{`{${getWinnerName()}}`}</span>님께서{' '}
                <span className="text-green-400 font-bold">승리</span>하셨습니다.
              </h1>
              <p className="text-gray-400 text-xl">
                {`{닉네임2}`}님은 {`{닉네임1}`}님보다 재미없는 사람입니다¬
              </p>
            </div>
            <button
              onClick={handleGoBack}
              className="bg-white text-black px-8 py-3 rounded-lg flex items-center gap-2 hover:bg-gray-200 transition-colors"
            >
              <span>↻</span>
              <span className="font-medium">돌아가기</span>
            </button>
          </div>
        )}

        {/* Draw Message Overlay */}
        {showDrawMessage && !showGameEnd && overtimeState === 'none' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-10 fade-in">
            <div className="text-center mb-8 max-w-2xl">
              <h1 className="text-white text-6xl font-bold mb-8">무승부</h1>
              
              <div className="mb-6">
                <div className="flex items-center justify-center gap-2 mb-4">
                  <span className="text-red-500 text-2xl">🔥</span>
                  <h2 className="text-white text-2xl font-bold">연장전 : 서든데스</h2>
                </div>
                <p className="text-white text-lg mb-2">
                  연장전에서는 웃음 판정 기준이 훨씬 <span className="text-red-500 font-bold">엄격해집니다.</span>
                </p>
              </div>

              <div className="text-gray-300 text-base mb-8 space-y-2">
                <p>❄️ 플레이어 모두가 동의시 연장전이 진행됩니다.</p>
                <p>먼저 웃기는 사람이 승리하며, <span className="font-bold">입꼬리만 올라가도 패배</span>할 수 있습니다.</p>
              </div>

              <div className="flex gap-4 justify-center">
                <button
                  onClick={handleStartOvertime}
                  className="bg-red-500 text-white px-8 py-3 rounded-lg font-bold hover:bg-red-600 transition-colors"
                >
                  연장전 시작
                </button>
                <button
                  onClick={handleEndGame}
                  className="bg-gray-500 text-white px-8 py-3 rounded-lg font-bold hover:bg-gray-600 transition-colors"
                >
                  여기서 종료
                </button>
              </div>

              <p className="text-gray-500 text-sm mt-4">10초 후 재촉으로 종료됩니다.</p>
            </div>
          </div>
        )}

        {/* Overtime Confirmed Message */}
        {overtimeState === 'confirmed' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-10 fade-in">
            <div className="text-center max-w-3xl">
              <h1 className="text-white text-6xl font-bold mb-8">연장전 확정!</h1>
              
              <div className="mb-8">
                <div className="flex items-center justify-center gap-2 mb-6">
                  <span className="text-red-500 text-3xl">🔥</span>
                  <h2 className="text-white text-3xl font-bold">연장전 : 서든데스</h2>
                </div>
                <p className="text-white text-xl mb-4">
                  플레이어들이 모두 동의했으므로 연장전이 진행됩니다.
                </p>
              </div>

              <p className="text-red-500 text-2xl font-bold animate-pulse">
                잠시 후 게임이 재시작됩니다...
              </p>
            </div>
          </div>
        )}

        {/* Overtime Starting Message */}
        {overtimeState === 'starting' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-10 fade-in">
            <div className="text-center">
              <h1 className="text-white text-7xl font-bold">
                지금부터 연장전이 진행됩니다.
              </h1>
            </div>
          </div>
        )}

        {/* Game End Message */}
        {showGameEnd && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-10 fade-in">
            <div className="text-center mb-8">
              <div className="text-6xl mb-6">🤝</div>
              <h1 className="text-white text-5xl font-bold mb-6">경기 종료 (무승부)</h1>
              <p className="text-gray-300 text-xl mb-2">
                플레이어 동의가 이루어지지 않아 무승부로 종료합니다.
              </p>
              <p className="text-gray-400 text-lg">
                잠시 후 결과 화면으로 이동합니다.
              </p>
            </div>
            <button
              onClick={handleGoBack}
              className="bg-white text-black px-8 py-3 rounded-lg flex items-center gap-2 hover:bg-gray-200 transition-colors mt-6"
            >
              <span>↻</span>
              <span className="font-medium">로비로 이동</span>
            </button>
          </div>
        )}

        {/* Player 1 (Left) */}
        <div className={`relative w-full max-w-2xl ${
          result === 'victory' || result === 'opponent-defeat' 
            ? 'border-4 rounded-2xl ' + getWinnerBorder() 
            : result === 'draw' 
            ? 'border-4 rounded-2xl border-green-500' 
            : ''
        }`}>
          <div className="aspect-[4/3] bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl overflow-hidden relative">
            {/* Video would go here */}
            <div className="absolute inset-0 flex items-center justify-center text-gray-600">
              [Player 1 Video]
            </div>
            
            {/* Prison bars overlay for defeat */}
            {result === 'defeat' && overtimeState === 'none' && (
              <div key={`defeat-${animationKey}`} className="absolute inset-0 bg-black/20 prison-bars-animate">
                <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <linearGradient id="barGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" style={{stopColor: '#555', stopOpacity: 1}} />
                      <stop offset="50%" style={{stopColor: '#888', stopOpacity: 1}} />
                      <stop offset="100%" style={{stopColor: '#555', stopOpacity: 1}} />
                    </linearGradient>
                  </defs>
                  {[...Array(12)].map((_, i) => (
                    <g key={i}>
                      <rect
                        x={`${(i * 100) / 12}%`}
                        y="0"
                        width="4%"
                        height="100%"
                        fill="url(#barGradient)"
                        stroke="#333"
                        strokeWidth="2"
                      />
                      <rect
                        x={`${(i * 100) / 12 + 1}%`}
                        y="0"
                        width="0.5%"
                        height="100%"
                        fill="#aaa"
                        opacity="0.6"
                      />
                    </g>
                  ))}
                </svg>
              </div>
            )}
            
            {/* Signal indicator */}
            <div className="absolute top-4 right-4">
              <div className="flex gap-1">
                <div className="w-1 h-3 bg-white"></div>
                <div className="w-1 h-4 bg-white"></div>
                <div className="w-1 h-5 bg-white"></div>
              </div>
            </div>
          </div>
          
          {/* Result badge */}
          {result === 'defeat' && !showVictoryMessage && !showDrawMessage && overtimeState === 'none' && (
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2">
              <div className="bg-red-500 text-white px-8 py-3 rounded-full border-4 border-red-700 font-bold text-xl" style={{animation: 'fadeIn 0.5s ease-in 0.8s both'}}>
                패배
              </div>
            </div>
          )}
        </div>

        {/* VS Text */}
        <div className="text-white text-6xl font-bold">
          결과
        </div>

        {/* Player 2 (Right) */}
        <div className={`relative w-full max-w-2xl ${
          result === 'defeat' 
            ? 'border-4 rounded-2xl border-gray-500' 
            : result === 'draw' 
            ? 'border-4 rounded-2xl border-green-500' 
            : ''
        }`}>
          <div className="aspect-[4/3] bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl overflow-hidden relative">
            {/* Video would go here */}
            <div className="absolute inset-0 flex items-center justify-center text-gray-600">
              [Player 2 Video]
            </div>
            
            {/* Prison bars overlay for opponent defeat */}
            {result === 'opponent-defeat' && overtimeState === 'none' && (
              <div key={`opponent-defeat-${animationKey}`} className="absolute inset-0 bg-black/20 prison-bars-animate">
                <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <linearGradient id="barGradient2" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" style={{stopColor: '#555', stopOpacity: 1}} />
                      <stop offset="50%" style={{stopColor: '#888', stopOpacity: 1}} />
                      <stop offset="100%" style={{stopColor: '#555', stopOpacity: 1}} />
                    </linearGradient>
                  </defs>
                  {[...Array(12)].map((_, i) => (
                    <g key={i}>
                      <rect
                        x={`${(i * 100) / 12}%`}
                        y="0"
                        width="4%"
                        height="100%"
                        fill="url(#barGradient2)"
                        stroke="#333"
                        strokeWidth="2"
                      />
                      <rect
                        x={`${(i * 100) / 12 + 1}%`}
                        y="0"
                        width="0.5%"
                        height="100%"
                        fill="#aaa"
                        opacity="0.6"
                      />
                    </g>
                  ))}
                </svg>
              </div>
            )}
            
            {/* Signal indicator */}
            <div className="absolute top-4 right-4">
              <div className="flex gap-1">
                <div className="w-1 h-3 bg-white"></div>
                <div className="w-1 h-4 bg-white"></div>
                <div className="w-1 h-5 bg-white"></div>
              </div>
            </div>
          </div>
          
          {/* Result badge */}
          {result === 'victory' && !showVictoryMessage && !showDrawMessage && overtimeState === 'none' && (
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2">
              <div className="bg-green-500 text-white px-8 py-3 rounded-full border-4 border-green-700 font-bold text-xl" style={{animation: 'fadeIn 0.5s ease-in 0.3s both'}}>
                승리
              </div>
            </div>
          )}
          {result === 'opponent-defeat' && !showVictoryMessage && !showDrawMessage && overtimeState === 'none' && (
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2">
              <div className="bg-red-500 text-white px-8 py-3 rounded-full border-4 border-red-700 font-bold text-xl" style={{animation: 'fadeIn 0.5s ease-in 0.8s both'}}>
                패배
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Control buttons for demo */}
      <div className="p-8 flex justify-center gap-4">
        <button 
          onClick={() => setResult('victory')}
          className="bg-green-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-green-700"
        >
          내가 승리
        </button>
        <button 
          onClick={() => setResult('defeat')}
          className="bg-red-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-red-700"
        >
          내가 패배
        </button>
        <button 
          onClick={() => setResult('opponent-defeat')}
          className="bg-yellow-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-yellow-700"
        >
          상대 패배
        </button>
        <button 
          onClick={() => setResult('draw')}
          className="bg-blue-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-blue-700"
        >
          무승부
        </button>
      </div>
    </div>
  );
}